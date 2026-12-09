type Props = {
  available: number;
  granted: number;
  used: number;
  wantsToRedeem: boolean;
  onWantsToRedeemChange: (value: boolean) => void;
  redeemAmount: number;
  onRedeemAmountChange: (value: number) => void;
  maxRedeemable: number;
};

// Beneficio independiente de Membresía (nunca coexisten para un mismo
// cliente) -- por eso solo se muestra cuando el cliente no tiene membresía
// activa, y no hay mínimo de días ni tarifa reducida: cada día usado es $0
// exacto, hasta el total de días de la renta o el saldo disponible.
export default function RentalFreeDaysSection({
  available,
  granted,
  used,
  wantsToRedeem,
  onWantsToRedeemChange,
  redeemAmount,
  onRedeemAmountChange,
  maxRedeemable,
}: Props) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
      <h2 className="mb-5 text-lg font-semibold text-slate-900">
        Días gratis
      </h2>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
          <p className="text-2xl font-bold text-teal-700">{available}</p>
          <p className="mt-0.5 text-xs text-slate-500">Disponibles</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-2xl font-bold text-slate-900">{used}</p>
          <p className="mt-0.5 text-xs text-slate-500">Usados en total</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Otorgados en total: {granted}.
      </p>

      <div className="mt-3">
        <label className="flex items-center gap-2 text-sm text-slate-900">
          <input
            type="checkbox"
            checked={wantsToRedeem}
            onChange={(event) => onWantsToRedeemChange(event.target.checked)}
          />
          Usar días gratis en esta renta
        </label>

        {wantsToRedeem && (
          <div className="mt-3 grid gap-3 sm:max-w-xs">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Días a usar (gratis)
              </span>
              <input
                type="number"
                min={1}
                max={maxRedeemable}
                value={redeemAmount}
                onChange={(event) =>
                  onRedeemAmountChange(Number(event.target.value))
                }
                className="input"
              />
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
