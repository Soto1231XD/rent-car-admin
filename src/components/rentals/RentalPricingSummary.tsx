import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Field, SummaryItem } from "@/components/rentals/RentalFormControls";
import { formatCurrency, formatCurrencyInput } from "@/lib/format-currency";
import { RentalFormInput } from "@/components/rentals/rental-form.schema";

type Quote = {
  days: number;
  dailyRate: number;
  total: number;
  deposit: number;
  redeemedDays: number;
  freeDaysApplied: number;
  isLongStayDiscount: boolean;
  longStayDiscountRate: number;
  longStayDiscountAmount: number;
  isUsingFallbackRate: boolean;
  isUsingCommissionFallback: boolean;
} | null;

type CompletionQuote = {
  days: number;
  dailyRate: number;
  total: number;
} | null;

type Props = {
  register: UseFormRegister<RentalFormInput>;
  errors: FieldErrors<RentalFormInput>;
  renterType: "CLIENTE" | "COMISIONISTA";
  isIndefinida: boolean;
  isCompletingIndefinida: boolean;
  quote: Quote;
  completionQuote: CompletionQuote;
  effectiveDailyRate: number;
  depositValue: number;
  effectiveTotal: number;
  deliveryFeePreview: number;
  advancePaymentValue: number;
};

export default function RentalPricingSummary({
  register,
  errors,
  renterType,
  isIndefinida,
  isCompletingIndefinida,
  quote,
  completionQuote,
  effectiveDailyRate,
  depositValue,
  effectiveTotal,
  deliveryFeePreview,
  advancePaymentValue,
}: Props) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
      <h2 className="mb-5 text-lg font-semibold text-slate-900">
        Cálculo de renta
      </h2>

      <div className="grid gap-4 md:grid-cols-5">
        <SummaryItem
          label="Cliente"
          value={renterType === "COMISIONISTA" ? "Comisionista" : "Normal"}
        />
        <SummaryItem
          label="Días"
          value={
            isCompletingIndefinida
              ? (completionQuote?.days ?? "-")
              : isIndefinida
                ? "Indefinido"
                : quote
                  ? quote.days
                  : "-"
          }
        />
        <SummaryItem
          label="Precio por día"
          value={
            effectiveDailyRate > 0 ? formatCurrency(effectiveDailyRate) : "-"
          }
        />
        <SummaryItem
          label="Depósito en garantía"
          value={depositValue > 0 ? formatCurrency(depositValue) : "-"}
        />
        {quote && quote.redeemedDays > 0 && (
          <SummaryItem
            label="Días de membresía aplicados"
            value={`${quote.redeemedDays} (tarifa de canje)`}
          />
        )}
        {quote && quote.freeDaysApplied > 0 && (
          <SummaryItem
            label="Días gratis aplicados"
            value={`${quote.freeDaysApplied} ($0 c/u)`}
          />
        )}
        {quote?.isLongStayDiscount && (
          <SummaryItem
            label={`Descuento renta larga (${Math.round(
              quote.longStayDiscountRate * 100
            )}%)`}
            value={`-${formatCurrency(quote.longStayDiscountAmount)}`}
          />
        )}
        {(!isIndefinida || isCompletingIndefinida) && (
          <SummaryItem
            label="Total"
            value={effectiveTotal > 0 ? formatCurrency(effectiveTotal) : "-"}
            strong
          />
        )}
      </div>

      {deliveryFeePreview > 0 && (
        <p className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800 ring-1 ring-blue-200">
          Cargo adicional por entrega/devolución:{" "}
          <strong>{formatCurrency(deliveryFeePreview)}</strong> (no incluido
          en el total de arriba; se cobra aparte).
        </p>
      )}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Anticipo recibido" error={errors.advancePayment?.message}>
          <input
            type="text"
            inputMode="decimal"
            {...register("advancePayment")}
            onInput={formatCurrencyInput}
            className="input"
            placeholder="0"
          />
        </Field>

        <SummaryItem
          label="Saldo pendiente"
          value={
            effectiveTotal > 0
              ? formatCurrency(Math.max(effectiveTotal - advancePaymentValue, 0))
              : "-"
          }
          strong
        />
      </div>

      <div className="mt-4">
        <Field label="Gasolina extra" error={errors.extraFuelFee?.message}>
          <input
            type="text"
            inputMode="decimal"
            {...register("extraFuelFee")}
            onInput={formatCurrencyInput}
            className="input"
            placeholder="0"
          />
          <p className="mt-1 text-xs text-slate-500">
            Opcional. Solo si se le cobra gasolina extra a este cliente;
            déjalo vacío o en 0 si no aplica. Si tiene un monto mayor a 0,
            se suma al total de la renta y aparece en el contrato.
          </p>
        </Field>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Traslado - ubicación" error={errors.transferLocation?.message}>
          <input
            type="text"
            {...register("transferLocation")}
            className="input"
            placeholder="Ej. Aeropuerto de Cancún"
          />
        </Field>

        <Field label="Traslado - costo" error={errors.transferFee?.message}>
          <input
            type="text"
            inputMode="decimal"
            {...register("transferFee")}
            onInput={formatCurrencyInput}
            className="input"
            placeholder="0"
          />
          <p className="mt-1 text-xs text-slate-500">
            Opcional, libre. Si tiene costo, aparece en el contrato de la
            renta.
          </p>
        </Field>
      </div>

      {quote?.isUsingFallbackRate && (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          Este carro no tiene precio de temporada alta configurado. Se usó el
          precio normal.
        </p>
      )}

      {quote?.isUsingCommissionFallback && (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          Este carro no tiene precio de comisionista configurado. Se usó el
          precio normal.
        </p>
      )}
    </section>
  );
}
