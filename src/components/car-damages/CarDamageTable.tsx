"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import StatusBadge from "@/components/ui/StatusBadge";
import { CarDamage } from "@/types/car-damage";
import DeleteResourceButton from "@/components/ui/DeleteResourceButton";
import DataTableShell from "@/components/ui/DataTableShell";
import Pagination, { paginate } from "@/components/ui/Pagination";
import { formatCarLabel } from "@/lib/car-label";

type Props = {
  damages: CarDamage[];
};

export default function CarDamageTable({ damages }: Props) {
  const [carSearch, setCarSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const hasFilters = carSearch !== "" || statusFilter !== "";

  const clearFilters = () => {
    setCarSearch("");
    setStatusFilter("");
    setPage(1);
  };

  const filteredDamages = useMemo(() => {
    return damages.filter((damage) => {
      const carName = getCarName(damage).toLowerCase();

      const matchesCar = !carSearch || carName.includes(carSearch.toLowerCase());
      const matchesStatus = !statusFilter || damage.status === statusFilter;

      return matchesCar && matchesStatus;
    });
  }, [damages, carSearch, statusFilter]);

  const { pageItems: pagedDamages, totalPages, safePage } = paginate(
    filteredDamages,
    page
  );

  return (
    <DataTableShell
      filters={
        <div className="grid gap-3 md:grid-cols-2">
          <input
            type="text"
            placeholder="Buscar por vehículo..."
            value={carSearch}
            onChange={(event) => setCarSearch(event.target.value)}
            className="input"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="input"
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_REPARACION">En reparación</option>
            <option value="COMPLETADO">Completado</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </div>
      }
      filteredCount={filteredDamages.length}
      totalCount={damages.length}
      itemLabel="registros de daños"
      hasFilters={hasFilters}
      onClearFilters={clearFilters}
      emptyTitle="No se encontraron registros de daños"
      emptyDescription="Intenta ajustar el vehículo o estado seleccionado."
      pagination={
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      }
    >
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-6 py-4">Vehículo</th>
            <th className="px-6 py-4">Parte dañada</th>
            <th className="px-6 py-4">Fecha</th>
            <th className="px-6 py-4">¿Bloquea renta?</th>
            <th className="px-6 py-4">Estado</th>
            <th className="px-6 py-4">Acciones</th>
          </tr>
        </thead>

        <tbody className="divide-y">
          {pagedDamages.map((damage) => (
            <tr key={damage.id} className="transition hover:bg-slate-50">
              <td className="px-6 py-4 text-slate-900">{getCarName(damage)}</td>
              <td className="px-6 py-4 text-slate-900">{damage.damagedPart}</td>
              <td className="px-6 py-4 text-slate-900">{formatDate(damage.date)}</td>
              <td className="px-6 py-4">
                {damage.blocksRental ? (
                  <span className="inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
                    Sí
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                    No
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-6 py-4">
                <StatusBadge status={damage.status} />
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/car-damages/${damage.id}/edit`}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Editar
                  </Link>

                  <DeleteResourceButton
                    id={damage.id}
                    resourceType="carDamage"
                    resourceName={`${damage.damagedPart} - ${getCarName(damage)}`}
                    redirectTo="/dashboard/car-damages"
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </DataTableShell>
  );
}

function getCarName(damage: CarDamage) {
  if (!damage.car) {
    return "Vehículo no disponible";
  }

  return formatCarLabel(damage.car);
}

function formatDate(value: string) {
  return value.slice(0, 10);
}
