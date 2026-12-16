// Renta larga: según los días totales de la renta se descuenta un % del
// subtotal. Mismo criterio que getLongStayDiscountRate() en
// rent-car-api/src/pricing/rental-pricing.util.ts, que es quien manda --
// se evalúa de mayor a menor umbral, solo un % aplica (no se suman).
const LONG_STAY_DISCOUNT_TIERS = [
  { thresholdDays: 30, rate: 0.3 },
  { thresholdDays: 20, rate: 0.2 },
  { thresholdDays: 10, rate: 0.1 },
] as const;

export function getLongStayDiscountRate(daysCharged: number) {
  const tier = LONG_STAY_DISCOUNT_TIERS.find(
    ({ thresholdDays }) => daysCharged > thresholdDays
  );

  return tier ? tier.rate : 0;
}
