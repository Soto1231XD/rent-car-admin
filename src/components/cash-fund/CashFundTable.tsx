"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import DeleteResourceButton from "@/components/ui/DeleteResourceButton";
import DataTableShell from "@/components/ui/DataTableShell";
import Pagination, { paginate } from "@/components/ui/Pagination";
import { CashFundMovement } from "@/types/cash-fund";
import { formatCurrency } from "@/lib/format-currency";

type Props = {
  movements: CashFundMovement[];
};

export default function CashFundTable({ movements }: Props) {
  const [conceptSearch, setConceptSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);

  const hasFilters = conceptSearch !== "" || typeFilter !== "";

  const clearFilters = () => {
    setConceptSearch("");
    setTypeFilter("");
    setPage(1);
  };

  const filteredMovements = useMemo(() => {
    return movements.filter((movement) => {
      const matchesConcept =
        !conceptSearch ||
        movement.concept.toLowerCase().includes(conceptSearch.toLowerCase());

      const matchesType = !typeFilter || movement.type === typeFilter;

      return matchesConcept && matchesType;
    });
  }, [movements, conceptSearch, typeFilter]);

  const { pageItems: pagedMovements, totalPages, safePage } = paginate(
    filteredMovements,
    page
  );

  return (
    <DataTableShell
      filters={
        <div className="grid gap-3 md:grid-cols-2">
          <input
            type="text"
            placeholder="Buscar por concepto..."
            value={conceptSearch}
            onChange={(event) => setConceptSearch(event.target.value)}
            className="input"
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="input"
          >
            <option value="">Todos los tipos</option>
            <option value="INGRESO">Ingreso</option>
            <option value="SALIDA">Salida</option>
          </select>
        </div>
      }
      filteredCount={filteredMovements.length}
      totalCount={movements.length}
      itemLabel="movimientos"
      hasFilters={hasFilters}
      onClearFilters={clearFilters}
      emptyTitle="No se encontraron movimientos"
      emptyDescription="Intenta ajustar el concepto o el tipo seleccionado."
      pagination={
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      }
    >
      <table className="w-full min-w-[800px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-6 py-4">Fecha</th>
            <th className="px-6 py-4">Tipo</th>
            <th className="px-6 py-4">Concepto</th>
            <th className="px-6 py-4">Monto</th>
            <th className="px-6 py-4">Acciones</th>
          </tr>
        </thead>

        <tbody className="divide-y">
          {pagedMovements.map((movement) => (
            <tr key={movement.id} className="transition hover:bg-slate-50">
              <td className="px-6 py-4 text-slate-900">
                {formatDate(movement.date)}
              </td>
              <td className="whitespace-nowrap px-6 py-4">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${
                    movement.type === "INGRESO"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                  }`}
                >
                  {movement.type === "INGRESO" ? "Ingreso" : "Salida"}
                </span>
              </td>
              <td className="px-6 py-4 text-slate-900">{movement.concept}</td>
              <td className="px-6 py-4 text-slate-900">
                {formatCurrency(movement.amount)}
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/savings-fund/${movement.id}/edit`}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    Editar
                  </Link>

                  <DeleteResourceButton
                    id={movement.id}
                    resourceType="cashFundMovement"
                    resourceName={`el movimiento de ${formatDate(movement.date)}`}
                    redirectTo="/dashboard/savings-fund"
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

function formatDate(value: string) {
  return value.slice(0, 10);
}
