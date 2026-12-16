import { z } from "zod";
import { normalizeCurrencyValue } from "@/lib/format-currency";

export const optionalCurrencyNumber = z.preprocess((value) => {
  const normalizedValue = normalizeCurrencyValue(value);

  return normalizedValue === "" ? undefined : normalizedValue;
}, z.coerce.number().min(0).optional());

export const rentalFormSchema = z
  .object({
    clientId: z.string().min(1, "Selecciona un cliente"),
    carId: z.string().min(1, "Selecciona un vehículo"),
    startDate: z.string().min(1, "La fecha de entrega es obligatoria"),
    endDate: z.string().optional(),
    rentalType: z.enum(["NORMAL", "INDEFINIDA"]),
    dailyRateApplied: optionalCurrencyNumber,
    depositAmount: optionalCurrencyNumber,
    advancePayment: optionalCurrencyNumber,
    extraFuelFee: optionalCurrencyNumber,
    transferLocation: z.string().optional(),
    transferFee: optionalCurrencyNumber,
    renterType: z.enum(["CLIENTE", "COMISIONISTA"]),
    isForPlatformUse: z
      .enum(["si", "no"])
      .optional()
      .transform((value) => value === "si"),
    status: z.enum(["RESERVACION", "ACTIVO", "COMPLETADO", "CANCELADO"]),
    notes: z.string().optional(),
    returnMileage: optionalCurrencyNumber,
  })
  .superRefine((data, ctx) => {
    if (data.rentalType === "NORMAL") {
      if (!data.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La fecha de devolución es obligatoria",
          path: ["endDate"],
        });
      } else if (data.endDate < data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "La fecha de devolución no puede ser anterior a la entrega",
          path: ["endDate"],
        });
      }

      if (data.dailyRateApplied === undefined || data.dailyRateApplied <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "El precio por día es obligatorio",
          path: ["dailyRateApplied"],
        });
      }
    } else {
      if (data.dailyRateApplied === undefined || data.dailyRateApplied <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresa la tarifa diaria para la renta indefinida",
          path: ["dailyRateApplied"],
        });
      }

      if (data.status === "COMPLETADO") {
        if (!data.endDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Ingresa la fecha real de devolución para completar la renta",
            path: ["endDate"],
          });
        } else if (data.endDate < data.startDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "La fecha de devolución no puede ser anterior a la entrega",
            path: ["endDate"],
          });
        }
      }
    }
  });

export type RentalFormData = z.output<typeof rentalFormSchema>;
export type RentalFormInput = z.input<typeof rentalFormSchema>;
