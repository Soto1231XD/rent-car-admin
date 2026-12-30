import Link from "next/link";
import { ReactNode } from "react";
import { FileText } from "lucide-react";
import { getClient } from "@/lib/api";
import { getAssetUrl } from "@/lib/assets";
import { isWithinHours } from "@/lib/time";
import DeleteResourceButton from "@/components/ui/DeleteResourceButton";
import { Rental, RentalStatus } from "@/types/rental";
import { CLIENT_DISCOVERY_CHANNEL_LABELS } from "@/types/client";
import { formatCarLabel } from "@/lib/car-label";
import { formatCurrency } from "@/lib/format-currency";
import { formatMembershipNumber } from "@/lib/membership-number";
import { getClientFreeDays } from "@/lib/api";
import GrantFreeDaysForm from "@/components/clients/GrantFreeDaysForm";

const NEW_CLIENT_BADGE_HOURS = 12;

const MEMBERSHIP_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  ACTIVA: "Activa",
  INACTIVA: "En gracia (por vencer)",
  CANCELADA: "Cancelada",
};

type Props = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    success?: string;
  }>;
};

export default async function ClientDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  await searchParams;
  const [client, freeDays] = await Promise.all([
    getClient(id),
    getClientFreeDays(id),
  ]);

  if (!client) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Cliente no encontrado
        </h1>

        <Link
          href="/dashboard/clients"
          className="mt-4 inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Volver a clientes
        </Link>
      </div>
    );
  }

  const rentals = client.rentals ?? [];
  const activeRental = rentals.find((rental) => rental.status === "ACTIVO");
  // El backend ya las trae ordenadas de más reciente a más antigua -- la
  // primera es la membresía vigente, o la más reciente si ya se canceló.
  const latestMembership = client.memberships?.[0];

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href="/dashboard/clients"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              ← Volver a clientes
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              {client.fullName}
            </h1>

            <p className="mt-1 text-sm text-slate-600">
              Información detallada del cliente.
            </p>

            {client.source === "WEB" &&
              isWithinHours(client.createdAt, NEW_CLIENT_BADGE_HOURS) && (
                <span className="mt-2 inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  Cliente nuevo · Web
                </span>
              )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href={`/dashboard/clients/${client.id}/edit`}
              className="inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 sm:w-auto"
            >
              Editar cliente
            </Link>

            <DeleteResourceButton
              id={client.id}
              resourceType="client"
              resourceName={client.fullName}
              redirectTo="/dashboard/clients"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-4 shadow sm:p-6 lg:col-span-2">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Datos personales
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Info label="Nombre completo" value={client.fullName} />
            <Info
              label="Tipo de cliente"
              value={client.type === "COMISIONISTA" ? "Comisionista" : "Cliente"}
            />
            <Info label="Correo" value={client.email || "No registrado"} />
            <Info label="Teléfono" value={client.phone} />
            <Info label="Identificación" value={client.idNumber || "No registrada"} />
            <Info
              label="Licencia"
              value={client.driverLicenseNumber || "No registrada"}
            />
            <Info
              label="Fecha de nacimiento"
              value={client.birthDate ? formatDate(client.birthDate) : "No registrada"}
            />
            {client.address && <Info label="Dirección" value={client.address} />}
            {client.referredByComisionista && (
              <Info
                label="Referido por"
                value={
                  <Link
                    href={`/dashboard/clients/${client.referredByComisionista.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    {client.referredByComisionista.fullName}
                  </Link>
                }
              />
            )}
            {client.discoveryChannel && (
              <Info
                label="Cómo se enteró"
                value={
                  client.discoveryChannel === "OTRO"
                    ? client.discoveryChannelOther || "Otro"
                    : CLIENT_DISCOVERY_CHANNEL_LABELS[client.discoveryChannel]
                }
              />
            )}
          </div>

          {client.documents && client.documents.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="mb-2 text-sm font-medium text-slate-500">
                Documentos
              </p>
              <div className="flex flex-wrap gap-4">
                {client.documents.map((document) => (
                  <a
                    key={document.id}
                    href={getAssetUrl(document.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-fit"
                  >
                    {document.url.toLowerCase().endsWith(".pdf") ? (
                      <div className="flex h-32 w-52 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 shadow-sm transition hover:opacity-90">
                        <FileText size={32} />
                        <span className="text-xs font-medium uppercase tracking-wide">
                          PDF
                        </span>
                      </div>
                    ) : (
                      <div
                        className="h-32 w-52 rounded-xl border border-slate-200 bg-slate-100 bg-cover bg-center shadow-sm transition hover:opacity-90"
                        style={{
                          backgroundImage: `url("${getAssetUrl(document.url)}")`,
                        }}
                      />
                    )}
                    <p className="mt-1.5 text-sm font-medium text-slate-700">
                      {document.label}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Renta actual
          </h2>

          {activeRental ? (
            <div className="space-y-4">
              <Info label="Vehículo" value={formatCarName(activeRental)} />
              <Info label="Periodo" value={formatPeriod(activeRental)} />
              <Info
                label="Estado"
                value={formatRentalStatus(activeRental.status)}
              />
              <Link
                href={`/dashboard/rentals/${activeRental.id}`}
                className="inline-flex text-sm font-medium text-slate-900 hover:underline"
              >
                Ver renta
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-600">Sin renta activa.</p>
          )}
        </section>
      </div>

      <div className="mt-6">
        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Membresía
          </h2>

          {latestMembership ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid gap-4 sm:grid-cols-3">
                <Info
                  label="Folio"
                  value={formatMembershipNumber(latestMembership.membershipNumber)}
                />
                <Info
                  label="Estado"
                  value={MEMBERSHIP_STATUS_LABELS[latestMembership.status]}
                />
                <Info
                  label="Renovación"
                  value={
                    latestMembership.renewalType === "AUTOMATICA"
                      ? "Automática"
                      : "Manual"
                  }
                />
              </div>

              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  href={`/dashboard/memberships/${latestMembership.id}`}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Ver membresía
                </Link>
                {latestMembership.contractPdfUrl && (
                  <a
                    href={getAssetUrl(latestMembership.contractPdfUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Ver contrato firmado
                  </a>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Este cliente no tiene ninguna membresía registrada.
            </p>
          )}
        </section>
      </div>

      {latestMembership?.status !== "ACTIVA" && (
        <div className="mt-6">
          <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
            <h2 className="mb-1 text-lg font-semibold text-slate-900">
              Días gratis
            </h2>
            <p className="mb-5 text-sm text-slate-500">
              Beneficio independiente de la membresía: días de renta que no
              se cobran. No aplica si el cliente tiene membresía activa.
            </p>

            <div className="mb-5 grid gap-4 sm:grid-cols-3">
              <Info
                label="Disponibles"
                value={freeDays?.available ?? 0}
              />
              <Info label="Otorgados en total" value={freeDays?.granted ?? 0} />
              <Info label="Usados en total" value={freeDays?.used ?? 0} />
            </div>

            <GrantFreeDaysForm clientId={client.id} />

            {freeDays && freeDays.grants.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="mb-2 text-sm font-medium text-slate-500">
                  Historial de otorgamientos
                </p>
                <ul className="space-y-1">
                  {freeDays.grants.map((grant) => (
                    <li key={grant.id} className="text-sm text-slate-700">
                      {formatDate(grant.date)} — {grant.days} día(s)
                      {grant.reason ? ` · ${grant.reason}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {freeDays && freeDays.redemptions.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="mb-2 text-sm font-medium text-slate-500">
                  Historial de uso
                </p>
                <ul className="space-y-1">
                  {freeDays.redemptions.map((redemption) => (
                    <li
                      key={redemption.id}
                      className="flex items-center justify-between text-sm text-slate-700"
                    >
                      <span>
                        {formatDate(redemption.date)} — {redemption.days} día(s)
                      </span>
                      {redemption.rentalId ? (
                        <Link
                          href={`/dashboard/rentals/${redemption.rentalId}`}
                          className="font-medium text-slate-900 hover:underline"
                        >
                          Ver renta
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Sin renta ligada
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {client.type === "COMISIONISTA" && (
        <div className="mt-6">
          <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
            <h2 className="mb-5 text-lg font-semibold text-slate-900">
              Clientes referidos
            </h2>

            {client.referredClients && client.referredClients.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {client.referredClients.map((referred) => (
                  <li
                    key={referred.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {referred.fullName}
                      </p>
                      <p className="text-xs text-slate-500">{referred.phone}</p>
                    </div>
                    <Link
                      href={`/dashboard/clients/${referred.id}`}
                      className="text-sm font-medium text-slate-900 hover:underline"
                    >
                      Ver cliente
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">
                Este comisionista no tiene clientes referidos asignados.
              </p>
            )}
          </section>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Contacto de emergencia
          </h2>

          <div className="space-y-4">
            <Info
              label="Nombre"
              value={client.emergencyContactName || "No registrado"}
            />
            <Info
              label="Teléfono"
              value={client.emergencyContactPhone || "No registrado"}
            />
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">Notas</h2>

          <p className="text-sm text-slate-700">
            {client.notes ?? "Sin notas registradas."}
          </p>
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-4 shadow sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Historial de rentas
        </h2>

        {rentals.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            Este cliente todavía no tiene rentas registradas.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Vehículo</th>
                  <th className="px-4 py-3 font-semibold">Periodo</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Acción</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rentals.map((rental) => (
                  <tr key={rental.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatCarName(rental)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatPeriod(rental)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatRentalStatus(rental.status)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCurrency(rental.totalPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/rentals/${rental.id}`}
                        className="font-medium text-slate-900 hover:underline"
                      >
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function formatCarName(rental: Rental) {
  if (!rental.car) {
    return "Vehículo no disponible";
  }

  return formatCarLabel(rental.car);
}

function formatDate(value: string | null) {
  if (!value) {
    return "-";
  }

  // Stored as UTC-midnight calendar dates; format in UTC so the displayed
  // day doesn't shift backward in timezones behind UTC.
  return new Intl.DateTimeFormat("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatPeriod(rental: { startDate: string; endDate: string | null; rentalType: string }) {
  if (rental.rentalType === "INDEFINIDA") {
    return `${formatDate(rental.startDate)} - Indefinida`;
  }

  return `${formatDate(rental.startDate)} - ${formatDate(rental.endDate)}`;
}

function formatRentalStatus(status: RentalStatus) {
  const labels: Record<RentalStatus, string> = {
    RESERVACION: "Reservación",
    ACTIVO: "Activa",
    COMPLETADO: "Completada",
    CANCELADO: "Cancelada",
  };

  return labels[status];
}
