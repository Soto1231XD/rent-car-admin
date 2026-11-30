"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CashFundMovement } from "@/types/cash-fund";
import {
  createCashFundMovementResult,
  updateCashFundMovementResult,
} from "@/lib/api-client";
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

const schema = z.object({
  date: z.string().min(1, "La fecha es obligatoria"),
  type: z.enum(["INGRESO", "SALIDA"]),
  amount: optionalCurrencyNumber,
  concept: z.string().min(1, "El concepto es obligatorio"),
  notes: z.string().optional(),
});

type FormData = z.output<typeof schema>;
type FormInput = z.input<typeof schema>;

type Props = {
  mode: "create" | "edit";
  initialData?: Partial<CashFundMovement>;
  movementId?: string;
};

export default function CashFundForm({ mode, initialData, movementId }: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: formatDateInput(initialData?.date),
      type: initialData?.type ?? "INGRESO",
      amount: formatCurrencyInputValue(initialData?.amount),
      concept: initialData?.concept ?? "",
      notes: initialData?.notes ?? "",
    },
  });

  const type = useWatch({ control, name: "type" });
  const amountInput = useWatch({ control, name: "amount" });
  const amountValue = toMoneyNumber(
    amountInput as string | number | null | undefined
  );
  const isIngreso = type === "INGRESO";

  const onInvalid = () => {
    const message = "Revisa los campos marcados antes de guardar el movimiento.";
    setSubmitError(message);
    showErrorToast(message);
  };

  const onSubmit = async (data: FormData) => {
    setSubmitError("");
    setIsSaving(true);

    const payload = {
      ...data,
      amount: data.amount ?? 0,
    };

    const result =
      mode === "create"
        ? await createCashFundMovementResult(payload)
        : movementId
          ? await updateCashFundMovementResult(movementId, payload)
          : { data: null, error: "No se encontró el movimiento a actualizar." };

    setIsSaving(false);

    if (!result.data) {
      const message =
        result.error ??
        "No se pudo guardar el movimiento. Revisa los datos e intenta de nuevo.";
      setSubmitError(message);
      showErrorToast(message);
      return;
    }

    router.refresh();
    router.push(
      `/dashboard/savings-fund?success=${mode === "create" ? "created" : "updated"}`
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <h2 className="mb-6 text-lg font-semibold text-slate-900">
          {mode === "create" ? "Registrar movimiento" : "Editar movimiento"}
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Fecha" error={errors.date?.message}>
            <input type="date" {...register("date")} className="input" />
          </Field>

          <Field label="Tipo" error={errors.type?.message}>
            <select {...register("type")} className="input">
              <option value="INGRESO">Ingreso</option>
              <option value="SALIDA">Salida</option>
            </select>
          </Field>

          <Field label="Monto" error={errors.amount?.message}>
            <input
              type="text"
              inputMode="decimal"
              {...register("amount")}
              onInput={formatCurrencyInput}
              className="input"
              placeholder="0"
            />
          </Field>

          <Field
            label={isIngreso ? "¿De dónde vino el dinero?" : "¿En qué se gastó?"}
            error={errors.concept?.message}
          >
            <input
              type="text"
              {...register("concept")}
              className="input"
              placeholder={
                isIngreso ? "Ej: Aporte de utilidades" : "Ej: Mantenimiento de oficina"
              }
            />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <Field label="Notas (opcional)" error={errors.notes?.message}>
          <textarea
            {...register("notes")}
            className="input min-h-24 resize-none"
            placeholder="Comentarios adicionales sobre este movimiento"
          />
        </Field>

        <p className="mt-4 text-sm text-slate-500">
          {isIngreso ? "Ingreso" : "Salida"} de{" "}
          <span className="font-semibold text-slate-900">
            {formatCurrency(amountValue)}
          </span>
        </p>
      </section>

      {submitError && <FormAlert message={submitError} />}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSaving
            ? "Guardando..."
            : mode === "create"
              ? "Guardar movimiento"
              : "Actualizar movimiento"}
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

function formatDateInput(value?: string) {
  if (!value) {
    return "";
  }

  return value.slice(0, 10);
}
