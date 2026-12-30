import { Car } from "@/types/car";

export type CarDamageStatus =
  | "PENDIENTE"
  | "EN_REPARACION"
  | "COMPLETADO"
  | "CANCELADO";

export type CarDamage = {
  id: string;
  carId: string;
  date: string;
  damagedPart: string;
  description?: string | null;
  blocksRental: boolean;
  status: CarDamageStatus;
  notes?: string | null;
  car?: Car;
  createdAt?: string;
  updatedAt?: string;
};
