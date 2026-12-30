import { Rental, RentalSource, RenterType } from "@/types/rental";
import { Membership } from "@/types/membership";

export type ClientDiscoveryChannel =
  | "FACEBOOK"
  | "INSTAGRAM"
  | "TIKTOK"
  | "PLATAFORMA"
  | "REFERIDO"
  | "OTRO";

// No confundir con `referredByComisionistaId` (tarifa de comisionista) --
// esto es solo para reportar de dónde viene el cliente.
export const CLIENT_DISCOVERY_CHANNEL_LABELS: Record<
  ClientDiscoveryChannel,
  string
> = {
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  PLATAFORMA: "Plataforma (Uber, Didi, Booking, Airbnb, etc.)",
  REFERIDO: "Referido por otro cliente",
  OTRO: "Otro",
};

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
  memberships?: Membership[];
  referredByComisionistaId?: string | null;
  referredByComisionista?: { id: string; fullName: string } | null;
  discoveryChannel?: ClientDiscoveryChannel | null;
  discoveryChannelOther?: string | null;
  referredClients?: { id: string; fullName: string; phone: string }[];
  createdAt?: string;
  updatedAt?: string;
};
