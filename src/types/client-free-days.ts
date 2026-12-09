export type ClientFreeDayGrant = {
  id: string;
  clientId: string;
  days: number;
  reason?: string | null;
  date: string;
  createdAt?: string;
};

export type ClientFreeDayRedemption = {
  id: string;
  clientId: string;
  days: number;
  rentalId?: string | null;
  date: string;
  createdAt?: string;
};

export type ClientFreeDaysSummary = {
  granted: number;
  used: number;
  available: number;
  grants: ClientFreeDayGrant[];
  redemptions: ClientFreeDayRedemption[];
};
