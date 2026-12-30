"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car } from "@/types/car";
import { CarDamage } from "@/types/car-damage";
import { formatCarLabel } from "@/lib/car-label";
import { createCarDamageResult, updateCarDamageResult } from "@/lib/api-client";
import FormAlert from "@/components/ui/FormAlert";
import { showErrorToast } from "@/lib/toast";

const schema = z.object({
  carId: z.string().min(1, "Selecciona un vehículo"),
  date: z.string().min(1, "La fecha es obligatoria"),
  damagedPart: z.string().min(1, "La parte dañada es obligatoria"),
  description: z.string().optional(),
  blocksRental: z.enum(["true", "false"]).transform((value) => value === "true"),
  status: z.enum(["PENDIENTE", "EN_REPARACION", "COMPLETADO", "CANCELADO"]),
  notes: z.string().optional(),
});

type FormData = z.output<typeof schema>;
type FormInput = z.input<typeof schema>;

type Props = {
  mode: "create" | "edit";
  cars: Car[];
  initialData?: Partial<CarDamage>;
  damageId?: string;
  redirectBase: string;
};

export default function CarDamageForm({
  mode,
  cars,
  initialData,
  damageId,
  redirectBase,
}: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      carId: initialData?.carId ?? "",
      date: formatDateInput(initialData?.date),
      damagedPart: initialData?.damagedPart ?? "",
      description: initialData?.description ?? "",
      blocksRental: initialData?.blocksRental ? "true" : "false",
      status: initialData?.status ?? "PENDIENTE",
      notes: initialData?.notes ?? "",
    },
  });

  const onInvalid = () => {
    const message = "Revisa los campos marcados antes de guardar el registro.";
    setSubmitError(message);
    showErrorToast(message);
  };

  const onSubmit = async (data: FormData) => {
    setSubmitError("");
    setIsSaving(true);

    const result =
      mode === "create"
        ? await createCarDamageResult(data)
        : damageId
          ? await updateCarDamageResult(damageId, data)
          : { data: null, error: "No se encontró el registro a actualizar." };

    setIsSaving(false);

    if (!result.data) {
      const message =
        result.error ??
        "No se pudo guardar el registro. Revisa los datos e intenta de nuevo.";
      setSubmitError(message);
      showErrorToast(message);
      return;
    }

    router.refresh();
    router.push(
      `${redirectBase}?success=${mode === "create" ? "created" : "updated"}`
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <h2 className="mb-6 text-lg font-semibold text-slate-900">
          {mode === "create" ? "Registrar daño" : "Editar registro de daño"}
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Vehículo" error={errors.carId?.message}>
            <select {...register("carId")} className="input">
              <option value="">Selecciona un vehículo</option>
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {formatCarLabel(car)}
                  {car.plate ? ` - ${car.plate}` : ""}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Fecha del daño" error={errors.date?.message}>
            <input type="date" {...register("date")} className="input" />
          </Field>

          <Field label="Parte dañada" error={errors.damagedPart?.message}>
            <input
              {...register("damagedPart")}
              className="input"
              placeholder="Ej: Puerta trasera derecha"
            />
          </Field>

          <Field label="Estado" error={errors.status?.message}>
            <select {...register("status")} className="input">
              <option value="PENDIENTE">Pendiente</option>
              <option value="EN_REPARACION">En reparación</option>
              <option value="COMPLETADO">Completado</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </Field>

          <Field
            label="¿Bloquea la renta?"
            error={errors.blocksRental?.message}
          >
            <select {...register("blocksRental")} className="input">
              <option value="false">No</option>
              <option value="true">Sí</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Si se marca &quot;Sí&quot;, el auto se bloquea automáticamente
              (Mantenimiento) mientras este registro no esté Completado o
              Cancelado.
            </p>
          </Field>

          <div className="md:col-span-2">
            <Field
              label="Descripción del daño"
              error={errors.description?.message}
            >
              <textarea
                {...register("description")}
                className="input min-h-20 resize-none"
                placeholder="Ej: Golpe por accidente, abolladura en la puerta..."
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field
              label="Comentarios / Observaciones"
              error={errors.notes?.message}
            >
              <textarea
                {...register("notes")}
                className="input min-h-20 resize-none"
                placeholder="Notas adicionales, avances de la reparación..."
              />
            </Field>
          </div>
        </div>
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
              ? "Guardar registro"
              : "Actualizar registro"}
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
