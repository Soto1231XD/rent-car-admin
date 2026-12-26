import Link from "next/link";
import { getRental } from "@/lib/api";
import { isWithinHours } from "@/lib/time";
import DeleteResourceButton from "@/components/ui/DeleteResourceButton";
import ConfirmReservationButton from "@/components/rentals/ConfirmReservationButton";
import { formatCarLabel } from "@/lib/car-label";
import { formatCurrency } from "@/lib/format-currency";
import { getLongStayDiscountRate } from "@/lib/long-stay-discount";

const NEW_CLIENT_BADGE_HOURS = 12;

type Props = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    success?: string;
  }>;
};

export default async function RentalDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  await searchParams;
  const rental = await getRental(id);

  if (!rental) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Renta no encontrada
        </h1>

        <Link
          href="/dashboard/rentals"
          className="mt-4 inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Volver a rentas
        </Link>
      </div>
    );
  }

  const clientName = rental.client?.fullName ?? "Cliente no disponible";
  const isCommissionerRental = rental.renterType === "COMISIONISTA";
  const carName = rental.car ? formatCarLabel(rental.car) : "Vehículo no disponible";
  // Renta larga: 10%/20%/30% de descuento según los días, excluyente con
  // membresía -- reconstruido aquí para mostrarlo, no se guarda aparte
  // (igual que el resto de la renta, el total ya lo trae incluido).
  const longStayDiscountRate =
    !rental.membershipRedeemedDays &&
    !rental.isForPlatformUse &&
    rental.daysCharged
      ? getLongStayDiscountRate(rental.daysCharged)
      : 0;
  const isLongStayDiscount = longStayDiscountRate > 0;
  const longStayDiscountAmount = isLongStayDiscount
    ? rental.dailyRateApplied *
      (rental.daysCharged! - (rental.freeDaysRedeemed ?? 0)) *
      longStayDiscountRate
    : 0;

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href="/dashboard/rentals"
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              ← Volver a rentas
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Renta #{rental.id.slice(-8).toUpperCase()}
            </h1>

            <p className="mt-1 text-sm text-slate-600">
              Información detallada de la renta.
            </p>

            {rental.source === "WEB" && (
              <div className="mt-2 flex flex-wrap gap-2">
                {(!rental.isNewClient ||
                  isWithinHours(rental.createdAt, NEW_CLIENT_BADGE_HOURS)) && (
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      rental.isNewClient
                        ? "bg-blue-100 text-blue-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {rental.isNewClient ? "Cliente nuevo · Web" : "Cliente recurrente · Web"}
                  </span>
                )}
                {!rental.confirmedAt && rental.status === "RESERVACION" && (
                  <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    Sin confirmar
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {rental.source === "WEB" && !rental.confirmedAt && (
              <ConfirmReservationButton id={rental.id} />
            )}

            <Link
              href={`/dashboard/rentals/${rental.id}/edit`}
              className="inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 sm:w-auto"
            >
              Editar renta
            </Link>

            <DeleteResourceButton
              id={rental.id}
              resourceType="rental"
              resourceName={`${clientName} - ${carName}`}
              redirectTo="/dashboard/rentals"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-4 shadow sm:p-6 lg:col-span-2">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Datos de la renta
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Info label="Cliente" value={clientName} />
            <Info
              label="Tipo de cliente"
              value={isCommissionerRental ? "Comisionista" : "Cliente normal"}
            />
            {rental.client?.referredByComisionista && (
              <Info
                label="Cliente del comisionista"
                value={rental.client.referredByComisionista.fullName}
              />
            )}
            <Info label="Vehículo" value={carName} />
            <Info
              label="Tipo de renta"
              value={
                rental.rentalType === "INDEFINIDA"
                  ? "Indefinida"
                  : "Normal"
              }
            />
            <Info label="Fecha de entrega" value={formatDate(rental.startDate)} />
            <Info
              label="Fecha de devolución"
              value={
                rental.rentalType === "INDEFINIDA" && !rental.endDate
                  ? "Sin fecha definida"
                  : formatDate(rental.endDate)
              }
            />
            <Info
              label={rental.rentalType === "INDEFINIDA" ? "Tarifa diaria" : "Total"}
              value={formatCurrency(rental.totalPrice)}
            />
            <Info label="Estado" value={formatStatus(rental.status)} />
            {rental.deliveryLocation && (
              <Info
                label="Punto de entrega"
                value={formatDeliveryPoint(rental.deliveryLocation, rental.deliveryFee)}
              />
            )}
            {rental.deliveryTime && (
              <Info label="Hora de entrega" value={rental.deliveryTime} />
            )}
            {rental.returnLocation && (
              <Info
                label="Punto de devolución"
                value={formatDeliveryPoint(rental.returnLocation, rental.returnFee)}
              />
            )}
            {rental.returnTime && (
              <Info label="Hora de devolución" value={rental.returnTime} />
            )}
            {!!rental.transferFee && (
              <Info
                label="Traslado"
                value={`${rental.transferLocation || "Acordado con el cliente"} (${formatCurrency(
                  rental.transferFee
                )})`}
              />
            )}
            {!!rental.extraFuelFee && (
              <Info
                label="Gasolina extra (incluida en el total)"
                value={formatCurrency(rental.extraFuelFee)}
              />
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">
            Documentos de renta
          </h2>

          <p className="mb-5 text-sm text-slate-600">
            Genera el documento completo de la renta.
          </p>

          <div className="space-y-3">
            <Link
              href={`/print/rentals/${rental.id}/document`}
              className="block w-full rounded-xl bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white hover:bg-slate-700"
            >
              Generar documento único
            </Link>

            <Link
              href={`/print/rentals/${rental.id}/ticket`}
              className="block w-full rounded-xl border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Generar cotizacion
            </Link>

            <Link
              href={`/print/rentals/${rental.id}/reservation`}
              className="block w-full rounded-xl border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Generar reservación
            </Link>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Resumen de pagos
          </h2>

          <div className="space-y-4">
            <Info
              label={
                rental.rentalType === "INDEFINIDA"
                  ? "Tarifa diaria"
                  : "Total de la renta"
              }
              value={formatCurrency(rental.totalPrice)}
            />
            <Info
              label="Anticipo recibido"
              value={formatCurrency(rental.advancePayment)}
            />
            <Info
              label="Saldo pendiente"
              value={formatCurrency(
                Math.max(rental.totalPrice - rental.advancePayment, 0)
              )}
            />
          </div>

          {!!rental.membershipRedeemedDays && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Membresía
              </h3>

              <Info
                label="Días de membresía aplicados"
                value={`${rental.membershipRedeemedDays} (tarifa de canje, incluida en el total)`}
              />
            </div>
          )}

          {!!rental.freeDaysRedeemed && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Días gratis
              </h3>

              <Info
                label="Días gratis aplicados"
                value={`${rental.freeDaysRedeemed} ($0 c/u, incluido en el total)`}
              />
            </div>
          )}

          {isLongStayDiscount && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Renta larga
              </h3>

              <Info
                label={`Descuento renta larga (${Math.round(longStayDiscountRate * 100)}%)`}
                value={`-${formatCurrency(longStayDiscountAmount)} (incluido en el total)`}
              />
            </div>
          )}

          {!!rental.depositAmount && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Depósito de seguridad
              </h3>

              <Info
                label="Monto a cobrar en persona"
                value={`$${rental.depositAmount.toLocaleString(
                  "es-MX"
                )} MXN`}
              />
            </div>
          )}

          {!!rental.dayRedemptions?.length && (
            <div className="mt-6 border-t border-slate-200 pt-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Membresía
              </h3>

              {rental.dayRedemptions.map((redemption) => (
                <p key={redemption.id} className="text-sm text-slate-700">
                  Pagada con {redemption.days} día
                  {redemption.days === 1 ? "" : "s"} de membresía (tarifa
                  preferencial).{" "}
                  <Link
                    href={`/dashboard/memberships/${redemption.membershipId}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    Ver membresía
                  </Link>
                </p>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Historial de documentos
          </h2>

          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <span>Documento único de renta</span>
              <span className="text-slate-400">Pendiente</span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
              <span>Cotizacion</span>
              <span className="text-slate-400">Pendiente</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function formatDeliveryPoint(location: string, fee?: number | null) {
  return fee && fee > 0
    ? `${location} (cargo adicional: ${formatCurrency(fee)})`
    : `${location} (sin costo adicional)`;
}

function formatDate(value: string | null) {
  return value ? value.slice(0, 10) : "-";
}

function formatStatus(status: string) {
  const labels: Record<string, string> = {
    RESERVACION: "Reservación",
    ACTIVO: "Activa",
    COMPLETADO: "Completada",
    CANCELADO: "Cancelada",
  };

  return labels[status] ?? status;
}
