import { Rental, RentalSource, RenterType } from "@/types/rental";
import { Membership } from "@/types/membership";

export type ClientDocument = {
  id: string;
  clientId: string;
  label: string;
  url: string;
  createdAt?: string;
};

export type Client = {
  id: string;
  fullName: string;
  email?: string | null;
  phone: string;
  idNumber?: string | null;
  address?: string | null;
  driverLicenseNumber?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  notes?: string | null;
  documents?: ClientDocument[];
  birthDate?: string | null;
  type?: RenterType;
  source: RentalSource;
  rentals?: Rental[];
  // En getClients() (lista completa) solo viene la más reciente, y solo
  // con id/status/renewalType -- el resumen de días (daysSummary) hay que
  // pedirlo aparte con getMembershipResult(id) una vez elegida. En
  // getClient(id) (ficha de un solo cliente) sí vienen completas.
  memberships?: Membership[];
  // Si lo trajo un comisionista (y el cliente sigue siendo tipo CLIENTE),
  // se le cobra la tarifa de comisionista en sus rentas -- ver
  // rentals.service.ts / rental-pricing.util.ts en el backend.
  referredByComisionistaId?: string | null;
  referredByComisionista?: { id: string; fullName: string } | null;
  // Solo viene presente en la ficha de un cliente que SÍ es comisionista
  // (getClient(id)): los clientes que tiene asignados.
  referredClients?: { id: string; fullName: string; phone: string }[];
  createdAt?: string;
  updatedAt?: string;
};
