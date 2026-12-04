"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Client } from "@/types/client";
import { RenterType } from "@/types/rental";
import DataTableShell from "@/components/ui/DataTableShell";
import Pagination, { paginate } from "@/components/ui/Pagination";
import { isWithinHours } from "@/lib/time";

const NEW_CLIENT_BADGE_HOURS = 12;

type Props = {
  clients: Client[];
};

type ClientTypeFilter = RenterType | "MEMBRESIA" | "";

// No es un RenterType real (ese sigue siendo solo Cliente/Comisionista y
// define la tarifa de renta) -- es una categoría aparte, calculada, que se
// muestra en vez del tipo real cuando el cliente tiene una membresía con
// estado ACTIVA. No requiere marcarse a mano: basta con que exista esa
// membresía (creada desde el alta pública o manualmente en el CRM).
function hasActiveMembership(client: Client) {
  return client.memberships?.some((membership) => membership.status === "ACTIVA") ?? false;
}

export default function ClientsTable({ clients }: Props) {
  const [clientSearch, setClientSearch] = useState("");
  const [clientType, setClientType] = useState<ClientTypeFilter>("");
  const [page, setPage] = useState(1);
  const hasFilters = clientSearch !== "" || clientType !== "";

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const clientValue = clientSearch.toLowerCase().trim();

      const matchesSearch =
        !clientValue ||
        client.fullName.toLowerCase().includes(clientValue) ||
        (client.email ?? "").toLowerCase().includes(clientValue) ||
        client.phone.toLowerCase().includes(clientValue);

      const matchesType =
        !clientType ||
        (clientType === "MEMBRESIA"
          ? hasActiveMembership(client)
          : (client.type ?? "CLIENTE") === clientType);

      return matchesSearch && matchesType;
    });
  }, [clients, clientSearch, clientType]);

  const { pageItems: pagedClients, totalPages, safePage } = paginate(filteredClients, page);

  return (
    <DataTableShell
      filters={
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="sm:min-w-0 sm:flex-1">
            <input
              type="text"
              placeholder="Buscar por nombre, correo o teléfono..."
              value={clientSearch}
              onChange={(event) => setClientSearch(event.target.value)}
              className="input w-full"
            />
          </div>

          <div className="sm:w-52 sm:shrink-0">
            <select
              value={clientType}
              onChange={(event) =>
                setClientType(event.target.value as ClientTypeFilter)
              }
              className="input w-full"
            >
              <option value="">Todos los tipos</option>
              <option value="CLIENTE">Clientes</option>
              <option value="COMISIONISTA">Comisionistas</option>
              <option value="MEMBRESIA">Con membresía activa</option>
            </select>
          </div>
        </div>
      }
      filteredCount={filteredClients.length}
      totalCount={clients.length}
      itemLabel="clientes"
      hasFilters={hasFilters}
      onClearFilters={() => {
        setClientSearch("");
        setClientType("");
        setPage(1);
      }}
      emptyTitle="No se encontraron clientes"
      emptyDescription="Intenta buscar por otro nombre, correo, teléfono o tipo de cliente."
      pagination={
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      }
    >
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-6 py-4 font-semibold">Cliente</th>
            <th className="px-6 py-4 font-semibold">Tipo</th>
            <th className="px-6 py-4 font-semibold">Teléfono</th>
            <th className="px-6 py-4 font-semibold">Correo</th>
            <th className="px-6 py-4 font-semibold">Licencia</th>
            <th className="px-6 py-4 font-semibold">Acciones</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {pagedClients.map((client) => (
            <tr key={client.id} className="transition hover:bg-slate-50">
              <td className="px-6 py-4 font-medium text-slate-900">
                {client.fullName}
                {client.source === "WEB" &&
                  isWithinHours(client.createdAt, NEW_CLIENT_BADGE_HOURS) && (
                    <span className="mt-1 flex w-fit rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                      Cliente nuevo · Web
                    </span>
                  )}
                {client.referredByComisionista && (
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    Referido: {client.referredByComisionista.fullName}
                  </span>
                )}
              </td>
              <td className="px-6 py-4">
                <ClientTypeBadge
                  type={client.type ?? "CLIENTE"}
                  hasActiveMembership={hasActiveMembership(client)}
                />
              </td>
              <td className="px-6 py-4 text-slate-900">{client.phone}</td>
              <td className="px-6 py-4 text-slate-900">
                {client.email || "No registrado"}
              </td>
              <td className="px-6 py-4 text-slate-900">
                {client.driverLicenseNumber || "No registrada"}
              </td>
              <td className="px-6 py-4">
                <Link
                  href={`/dashboard/clients/${client.id}`}
                  className="text-sm font-medium text-slate-900 hover:underline"
                >
                  Ver detalle
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </DataTableShell>
  );
}

function ClientTypeBadge({
  type,
  hasActiveMembership,
}: {
  type: RenterType;
  hasActiveMembership: boolean;
}) {
  if (hasActiveMembership) {
    return (
      <span className="inline-flex whitespace-nowrap rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 ring-1 ring-teal-200">
        Membresía
      </span>
    );
  }

  const isCommissioner = type === "COMISIONISTA";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
        isCommissioner
          ? "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
          : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
      }`}
    >
      {isCommissioner ? "Comisionista" : "Cliente"}
    </span>
  );
}