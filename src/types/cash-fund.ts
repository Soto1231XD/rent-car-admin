export type CashFundMovementType = "INGRESO" | "SALIDA";

export type CashFundMovement = {
  id: string;
  date: string;
  type: CashFundMovementType;
  amount: number;
  concept: string;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};
