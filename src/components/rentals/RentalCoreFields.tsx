import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Car, CarClassification } from "@/types/car";
import { Client } from "@/types/client";
import { Membership } from "@/types/membership";
import { formatCarLabel } from "@/lib/car-label";
import { formatCurrency, formatCurrencyInput } from "@/lib/format-currency";
import { formatIntegerInput } from "@/lib/format-number";
import { Field } from "@/components/rentals/RentalFormControls";
import { PriceMode } from "@/components/rentals/rental-form.utils";
import { RentalFormInput } from "@/components/rentals/rental-form.schema";

const MEMBERSHIP_MONTHLY_FEE = 500;

type Quote = {
  dailyRate: number;
  redeemedDays: number;
} | null;

type Props = {
  register: UseFormRegister<RentalFormInput>;
  errors: FieldErrors<RentalFormInput>;
  clients: Client[];
  availableCars: Car[];
  selectedCar: Car | null;
  selectedClient: Client | null;
  activeMembership: Membership | undefined;
  selectedClassification: CarClassification;
  onSelectedClassificationChange: (value: CarClassification) => void;
  membershipRate: { dailyPrice: number; highSeasonPrice: number } | null;
  quote: Quote;
  priceMode: PriceMode;
  isIndefinida: boolean;
  isCompletingIndefinida: boolean;
  isCompleting: boolean;
};

export default function RentalCoreFields({
  register,
  errors,
  clients,
  availableCars,
  selectedCar,
  selectedClient,
  activeMembership,
  selectedClassification,
  onSelectedClassificationChange,
  membershipRate,
  quote,
  priceMode,
  isIndefinida,
  isCompletingIndefinida,
  isCompleting,
}: Props) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
      <h2 className="mb-6 text-lg font-semibold text-slate-900">
        Información de la renta
      </h2>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Cliente" error={errors.clientId?.message}>
          <select {...register("clientId")} className="input">
            <option value="">Selecciona un cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.fullName}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <Field label="Vehículo" error={errors.carId?.message}>
            <select {...register("carId")} className="input">
              <option value="">Selecciona un vehículo</option>
              {availableCars.map((car) => (
                <option key={car.id} value={car.id}>
                  {formatCarLabel(car)}
                  {car.plate ? ` - ${car.plate}` : ""}
                </option>
              ))}
            </select>
            {membershipRate && quote && quote.redeemedDays > 0 && (
              <p className="mt-1 text-xs text-teal-700">
                Se aplicarán <strong>{quote.redeemedDays}</strong>{" "}
                {quote.redeemedDays === 1 ? "día" : "días"} de membresía a
                la tarifa de canje
                {selectedCar?.classification === "A"
                  ? " (gratis)"
                  : ` (${formatCurrency(
                      quote.dailyRate - MEMBERSHIP_MONTHLY_FEE
                    )} c/u)`}
                .
              </p>
            )}
          </Field>

          {activeMembership && (
            <label className="mt-4 block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Clasificación de auto
              </span>
              <select
                value={selectedClassification}
                onChange={(event) =>
                  onSelectedClassificationChange(
                    event.target.value as CarClassification
                  )
                }
                className="input"
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
                <option value="E">E</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Solo se muestran autos de esta clasificación con precio de
                membresía configurado.
              </p>
            </label>
          )}
        </div>

        <Field label="Tipo de cliente" error={errors.renterType?.message}>
          <select {...register("renterType")} className="input">
            <option value="CLIENTE">Cliente normal</option>
            <option value="COMISIONISTA">Comisionista</option>
          </select>
          {selectedClient?.referredByComisionistaId ? (
            <p className="mt-1 text-xs text-amber-600">
              Este cliente está asignado a un comisionista: se le cobrará
              la tarifa de comisionista aunque el tipo quede en Normal.
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              Comisionista usa la tarifa especial configurada en el carro.
            </p>
          )}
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
            Si es para trabajar en Uber/Didi, etc. no se aplica el descuento
            por renta larga.
          </p>
        </Field>

        <Field label="Tipo de renta" error={errors.rentalType?.message}>
          <select {...register("rentalType")} className="input">
            <option value="NORMAL">Renta normal</option>
            <option value="INDEFINIDA">Renta indefinida</option>
          </select>
          <p className="mt-1 text-xs text-slate-500">
            La renta indefinida no tiene fecha de devolución fija y permite
            definir el precio manualmente.
          </p>
        </Field>

        <Field label="Fecha de entrega" error={errors.startDate?.message}>
          <input type="date" {...register("startDate")} className="input" />
        </Field>

        {isIndefinida && !isCompletingIndefinida ? (
          <Field label="Fecha de devolución">
            <input
              type="text"
              value="Sin fecha definida (indefinida)"
              disabled
              className="input text-slate-400"
            />
          </Field>
        ) : (
          <Field label="Fecha de devolución" error={errors.endDate?.message}>
            <input type="date" {...register("endDate")} className="input" />
            {isCompletingIndefinida && (
              <p className="mt-1 text-xs text-slate-500">
                Ingresa la fecha real en que se devolvió el vehículo para
                calcular el precio final según los días usados.
              </p>
            )}
          </Field>
        )}

        {!isIndefinida && (
          <Field label="Tipo de tarifa">
            <select value={priceMode} disabled className="input">
              <option value="daily">Precio normal</option>
              <option value="highSeason">Temporada alta</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Se calcula automáticamente según las fechas seleccionadas.
            </p>
          </Field>
        )}

        <Field
          label={isIndefinida ? "Tarifa diaria" : "Precio por día"}
          error={errors.dailyRateApplied?.message}
        >
          <input
            type="text"
            inputMode="decimal"
            {...register("dailyRateApplied")}
            onInput={formatCurrencyInput}
            className="input"
            placeholder="0"
          />
          <p className="mt-1 text-xs text-slate-500">
            {isIndefinida
              ? "Precio por día definido manualmente para esta renta."
              : "Se sugiere según el vehículo y las fechas; puedes ajustarlo solo para esta renta, sin cambiar el precio general del carro."}
          </p>
        </Field>

        <Field label="Depósito en garantía" error={errors.depositAmount?.message}>
          <input
            type="text"
            inputMode="decimal"
            {...register("depositAmount")}
            onInput={formatCurrencyInput}
            className="input"
            placeholder="0"
          />
          <p className="mt-1 text-xs text-slate-500">
            Se sugiere según el vehículo; puedes ajustarlo solo para esta renta, sin cambiar el depósito general del carro.
          </p>
        </Field>

        <Field label="Estado de la renta" error={errors.status?.message}>
          <select {...register("status")} className="input">
            <option value="RESERVACION">Reservación</option>
            <option value="ACTIVO">Activa</option>
            <option value="COMPLETADO">Completada</option>
            <option value="CANCELADO">Cancelada</option>
          </select>
        </Field>

        {isCompleting && (
          <Field
            label="Kilometraje de entrega"
            error={errors.returnMileage?.message}
          >
            <input
              type="text"
              inputMode="numeric"
              {...register("returnMileage")}
              onInput={formatIntegerInput}
              className="input"
              placeholder="45,000"
            />
            <p className="mt-1 text-xs text-slate-500">
              Kilometraje con el que se devolvió el vehículo. Actualiza el
              kilometraje actual del carro.
            </p>
          </Field>
        )}
      </div>
    </section>
  );
}
