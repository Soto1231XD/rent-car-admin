import { Car } from "@/types/car";
import { RentalPriceMode, RenterType } from "@/types/rental";

export type Quote = {
  id: string;
  folio: string;
  carId: string | null;
  startDate: string;
  endDate: string;
  daysCharged: number;
  priceMode: RentalPriceMode;
  renterType: RenterType;
  dailyRateApplied: number;
  totalPrice: number;
  deposit: number;
  deliveryFee: number;
  returnFee: number;
  transferLocation?: string | null;
  transferFee?: number | null;
  notes?: string | null;
  // Datos de contacto del posible cliente, opcionales -- solo para
  // imprimirlos en el documento de la cotización.
  clientFullName?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  // Si el carro se va a usar para trabajar en plataformas (Uber/Didi,
  // etc.) -- cuando es true, el descuento por renta larga nunca aplica.
  isForPlatformUse?: boolean;
  car?: Car | null;
  // Renta creada desde esta cotización (botón "Crear renta"), si aplica.
  rental?: { id: string } | null;
  createdAt?: string;
  updatedAt?: string;
};