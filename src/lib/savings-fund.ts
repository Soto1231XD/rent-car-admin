// El "ahorro" de un registro del fondo es siempre esta misma resta -- lo que
// se le cobró al cliente por el daño, menos lo que costó repararlo. Centralizado
// aquí para que la página de totales, el formulario y la tabla usen siempre
// la misma fórmula.
export function getSavingsFundDifference(entry: {
  incomeAmount: number;
  expenseAmount: number;
}) {
  return entry.incomeAmount - entry.expenseAmount;
}
