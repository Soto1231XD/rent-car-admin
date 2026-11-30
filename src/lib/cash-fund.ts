import { CashFundMovement } from "@/types/cash-fund";

// Saldo del fondo: suma de ingresos menos suma de salidas. Centralizado para
// que la página de totales, el formulario y la tabla usen siempre la misma
// cuenta.
export function getCashFundBalance(movements: CashFundMovement[]) {
  return movements.reduce(
    (balance, movement) =>
      movement.type === "INGRESO"
        ? balance + movement.amount
        : balance - movement.amount,
    0
  );
}
