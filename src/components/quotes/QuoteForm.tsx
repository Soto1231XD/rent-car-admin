"use client";

import { FormEvent, ReactNode, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car } from "@/types/car";
import { Quote } from "@/types/quote";
import { createQuoteResult, updateQuoteResult } from "@/lib/api-client";
import { formatCarLabel } from "@/lib/car-label";
import { getLongStayDiscountRate } from "@/lib/long-stay-discount";
import FormAlert from "@/components/ui/FormAlert";
import { showErrorToast } from "@/lib/toast";
import {
  formatCurrency,
  formatCurrencyInput,
  formatCurrencyInputValue,
  normalizeCurrencyValue,
  toMoneyNumber,
} from "@/lib/format-currency";

const optionalCurrencyNumber = z.preprocess((value) => {
  const normalizedValue = normalizeCurrencyValue(value);

  return normalizedValue === "" ? undefined : normalizedValue;
}, z.coerce.number().min(0).optional());

const schema = z
  .object({
    carId: z.string().min(1, "Selecciona un vehículo"),
    startDate: z.string().min(1, "La fecha de entrega es obligatoria"),
    endDate: z.string().min(1, "La fecha de devolución es obligatoria"),
    renterType: z.enum(["CLIENTE", "COMISIONISTA"]),
    isForPlatformUse: z
      .enum(["si", "no"])
      .optional()
      .transform((value) => value === "si"),
    deliveryFee: optionalCurrencyNumber,
    returnFee: optionalCurrencyNumber,
    transferLocation: z.string().optional(),
    transferFee: optionalCurrencyNumber,
    notes: z.string().optional(),
    clientFullName: z.string().optional(),
    clientPhone: z.string().optional(),
    clientEmail: z.string().optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "La fecha de devolución no puede ser anterior a la entrega",
    path: ["endDate"],
  });

type FormData = z.output<typeof schema>;
type FormInput = z.input<typeof schema>;

type Props = {
  cars: Car[];
  mode?: "create" | "edit";
  initialData?: Quote;
  quoteId?: string;
};

export default function QuoteForm({
  cars,
  mode = "create",
  initialData,
  quoteId,
}: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      carId: initialData?.carId ?? "",
      startDate: initialData?.startDate.slice(0, 10) ?? "",
      endDate: initialData?.endDate.slice(0, 10) ?? "",
      renterType: initialData?.renterType ?? "CLIENTE",
      isForPlatformUse: initialData?.isForPlatformUse ? "si" : "no",
      deliveryFee: formatCurrencyInputValue(initialData?.deliveryFee),
      returnFee: formatCurrencyInputValue(initialData?.returnFee),
      transferLocation: initialData?.transferLocation ?? "",
      transferFee: formatCurrencyInputValue(initialData?.transferFee),
      notes: initialData?.notes ?? "",
      clientFullName: initialData?.clientFullName ?? "",
      clientPhone: initialData?.clientPhone ?? "",
      clientEmail: initialData?.clientEmail ?? "",
    },
  });

  const selectedCarId = useWatch({ control, name: "carId" });
  const renterType = useWatch({ control, name: "renterType" });
  const isForPlatformUseInput = useWatch({
    control,
    name: "isForPlatformUse",
  });
  const isForPlatformUse = isForPlatformUseInput === "si";
  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });
  const deliveryFeeInput = useWatch({ control, name: "deliveryFee" });
  const returnFeeInput = useWatch({ control, name: "returnFee" });
  const transferFeeInput = useWatch({ control, name: "transferFee" });
  const deliveryFeeValue = toMoneyNumber(
    deliveryFeeInput as string | number | null | undefined
  );
  const returnFeeValue = toMoneyNumber(
    returnFeeInput as string | number | null | undefined
  );
  const transferFeeValue = toMoneyNumber(
    transferFeeInput as string | number | null | undefined
  );
  const selectedCar = useMemo(
    () => cars.find((car) => car.id === selectedCarId) ?? null,
    [cars, selectedCarId]
  );

  const quote = useMemo(() => {
    if (!selectedCar || !startDate || !endDate || endDate < startDate) {
      return null;
    }

    const days = getRentalDays(startDate, endDate);
    const isHighSeason = isHighSeasonRange(startDate, endDate);
    const priceMode = isHighSeason ? "highSeason" : "daily";
    const dailyRate = getDailyRate(selectedCar, priceMode, renterType);
    const deposit = toMoneyNumber(selectedCar.deposit);
    const subtotal = days * dailyRate;
    // Renta larga: 10%/20%/30% de descuento según los días -- mismo
    // criterio que calculateRentalPriceBreakdown() en el backend. No
    // aplica si el carro se va a usar para plataforma (Uber/Didi, etc.).
    const longStayDiscountRate = isForPlatformUse
      ? 0
      : getLongStayDiscountRate(days);
    const isLongStayDiscount = longStayDiscountRate > 0;
    const longStayDiscountAmount = isLongStayDiscount
      ? subtotal * longStayDiscountRate
      : 0;

    return {
      days,
      dailyRate,
      subtotal,
      total: subtotal - longStayDiscountAmount,
      isLongStayDiscount,
      longStayDiscountRate,
      longStayDiscountAmount,
      deposit,
      isUsingFallbackRate:
        isHighSeason &&
        renterType === "CLIENTE" &&
        !hasMoneyValue(selectedCar.highSeasonPrice),
      isUsingCommissionFallback:
        renterType === "COMISIONISTA" &&
        !hasMoneyValue(selectedCar.commissionDailyPrice) &&
        !hasMoneyValue(selectedCar.commissionHighSeasonPrice),
    };
  }, [endDate, isForPlatformUse, renterType, selectedCar, startDate]);

  const onInvalid = () => {
    const message =
      mode === "edit"
        ? "Revisa los campos marcados antes de guardar la cotización."
        : "Revisa los campos marcados antes de generar la cotización.";
    setSubmitError(message);
    showErrorToast(message);
  };

  const onSubmit = async (data: FormData) => {
    setSubmitError("");
    setIsSaving(true);

    const result =
      mode === "edit" && quoteId
        ? await updateQuoteResult(quoteId, data)
        : await createQuoteResult(data);

    setIsSaving(false);

    if (!result.data) {
      const message =
        result.error ??
        (mode === "edit"
          ? "No se pudo guardar la cotización. Revisa los datos e intenta de nuevo."
          : "No se pudo generar la cotización. Revisa los datos e intenta de nuevo.");
      setSubmitError(message);
      showErrorToast(message);
      return;
    }

    router.refresh();
    router.push(
      `/dashboard/quotes/${result.data.id}?success=${mode === "edit" ? "updated" : "created"}`
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <div className="mb-6 space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Datos de la cotización
          </h2>
          <p className="text-sm text-slate-500">
            Esta cotización es para un posible cliente. No crea ningún cliente
            ni renta en el sistema.
          </p>
        </div>

        <div className="mb-5 grid gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
          <Field label="Nombre del cliente" error={errors.clientFullName?.message}>
            <input
              type="text"
              {...register("clientFullName")}
              className="input"
              placeholder="Opcional"
            />
          </Field>

          <Field label="Teléfono" error={errors.clientPhone?.message}>
            <input
              type="text"
              {...register("clientPhone")}
              className="input"
              placeholder="Opcional"
            />
          </Field>

          <Field label="Correo" error={errors.clientEmail?.message}>
            <input
              type="email"
              {...register("clientEmail")}
              className="input"
              placeholder="Opcional"
            />
          </Field>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Vehículo" error={errors.carId?.message}>
            <select {...register("carId")} className="input">
              <option value="">Selecciona un vehículo</option>
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {formatCarLabel(car)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Tipo de cliente" error={errors.renterType?.message}>
            <select {...register("renterType")} className="input">
              <option value="CLIENTE">Cliente normal</option>
              <option value="COMISIONISTA">Comisionista</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Comisionista usa la tarifa especial configurada en el carro.
            </p>
          </Field>

          <Field
            label="¿Se usará para plataforma?"
            error={errors.isForPlatformUse?.message}
          >
            <select {...register("isForPlatformUse")} className="input">
              <option value="no">No</option>
              <option value="si">Sí</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Si es para trabajar en Uber/Didi, etc. no se aplica el
              descuento por renta larga.
            </p>
          </Field>

          <Field label="Fecha de entrega" error={errors.startDate?.message}>
            <input type="date" {...register("startDate")} className="input" />
          </Field>

          <Field label="Fecha de devolución" error={errors.endDate?.message}>
            <input type="date" {...register("endDate")} className="input" />
          </Field>

          <Field label="Cuota de entrega" error={errors.deliveryFee?.message}>
            <input
              type="text"
              inputMode="decimal"
              {...register("deliveryFee")}
              onInput={formatCurrencyInput}
              className="input"
              placeholder="0"
            />
          </Field>

          <Field label="Cuota de devolución" error={errors.returnFee?.message}>
            <input
              type="text"
              inputMode="decimal"
              {...register("returnFee")}
              onInput={formatCurrencyInput}
              className="input"
              placeholder="0"
            />
          </Field>

          <Field label="Traslado - ubicación" error={errors.transferLocation?.message}>
            <input
              type="text"
              {...register("transferLocation")}
              className="input"
              placeholder="Ej. Aeropuerto de Cancún"
            />
            <p className="mt-1 text-xs text-slate-500">
              Opcional. Nombre libre del lugar del traslado.
            </p>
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
          </Field>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">
          Cálculo de la cotización
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          <SummaryItem label="Días" value={quote ? quote.days : "-"} />
          <SummaryItem
            label="Precio por día"
            value={quote ? formatCurrency(quote.dailyRate) : "-"}
          />
          <SummaryItem
            label="Total renta"
            value={quote ? formatCurrency(quote.total) : "-"}
          />
        </div>

        {quote?.isLongStayDiscount && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
            Descuento por renta larga ({quote.days} días): -
            {formatCurrency(quote.longStayDiscountAmount)} (
            {Math.round(quote.longStayDiscountRate * 100)}% sobre{" "}
            {formatCurrency(quote.subtotal)}).
          </p>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-5">
          <SummaryItem
            label="Depósito sugerido"
            value={quote?.deposit ? formatCurrency(quote.deposit) : "No definido"}
          />
          <SummaryItem
            label="Cuota de entrega"
            value={deliveryFeeValue > 0 ? formatCurrency(deliveryFeeValue) : "-"}
          />
          <SummaryItem
            label="Cuota de devolución"
            value={returnFeeValue > 0 ? formatCurrency(returnFeeValue) : "-"}
          />
          <SummaryItem
            label="Traslado"
            value={transferFeeValue > 0 ? formatCurrency(transferFeeValue) : "-"}
          />
          <SummaryItem
            label="Total a cubrir"
            value={
              quote
                ? formatCurrency(
                    quote.total +
                      quote.deposit +
                      deliveryFeeValue +
                      returnFeeValue +
                      transferFeeValue
                  )
                : "-"
            }
            strong
          />
        </div>

        {quote?.isUsingFallbackRate && (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Este carro no tiene precio de temporada alta configurado. Se usó el
            precio normal.
          </p>
        )}

        {quote?.isUsingCommissionFallback && (
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
            Este carro no tiene tarifa de comisionista configurada. Se usó el
            precio normal.
          </p>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <Field label="Notas internas" error={errors.notes?.message}>
          <textarea
            {...register("notes")}
            className="input min-h-24 resize-none"
            placeholder="Ej: prospecto contactado por WhatsApp, pregunta por el Aveo..."
          />
        </Field>
      </section>

      {submitError && <FormAlert message={submitError} />}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {mode === "edit"
            ? isSaving
              ? "Guardando..."
              : "Guardar cambios"
            : isSaving
              ? "Generando..."
              : "Generar cotización"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </label>
  );
}

function SummaryItem({
  label,
  value,
  strong,
}: {
  label: string;
  value: string | number;
  strong?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p
        className={`mt-1 text-sm ${
          strong ? "font-bold text-slate-950" : "font-semibold text-slate-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function getRentalDays(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  const difference = Math.round(
    (end.getTime() - start.getTime()) / millisecondsPerDay
  );

  return Math.max(1, difference);
}

function isHighSeasonRange(startDate: string, endDate: string) {
  const days = getRentalDays(startDate, endDate);
  const start = new Date(`${startDate}T00:00:00`);

  return Array.from({ length: days }).some((_, index) => {
    const currentDate = new Date(start);
    currentDate.setDate(start.getDate() + index);

    return isHighSeasonDate(currentDate);
  });
}

function isHighSeasonDate(date: Date) {
  const monthDay = (date.getMonth() + 1) * 100 + date.getDate();

  return (
    (monthDay >= 701 && monthDay <= 831) ||
    monthDay >= 1201 ||
    monthDay <= 115 ||
    (monthDay >= 320 && monthDay <= 415)
  );
}

function hasMoneyValue(value?: number | string | null) {
  return toMoneyNumber(value) > 0;
}

function getDailyRate(
  car: Car,
  priceMode: "daily" | "highSeason",
  renterType: "CLIENTE" | "COMISIONISTA"
) {
  if (renterType === "COMISIONISTA") {
    if (priceMode === "highSeason" && hasMoneyValue(car.commissionHighSeasonPrice)) {
      return toMoneyNumber(car.commissionHighSeasonPrice);
    }

    if (hasMoneyValue(car.commissionDailyPrice)) {
      return toMoneyNumber(car.commissionDailyPrice);
    }
  }

  if (priceMode === "highSeason") {
    return hasMoneyValue(car.highSeasonPrice)
      ? toMoneyNumber(car.highSeasonPrice)
      : toMoneyNumber(car.dailyPrice);
  }

  return toMoneyNumber(car.dailyPrice);
}