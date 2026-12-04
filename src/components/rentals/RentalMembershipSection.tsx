import { Membership } from "@/types/membership";

const MINIMUM_MEMBERSHIP_REDEMPTION_DAYS = 2;

type Props = {
  isLoadingMembership: boolean;
  membershipDetails: Membership | null;
  canRedeemMembershipDays: boolean;
  wantsToRedeemDays: boolean;
  onWantsToRedeemDaysChange: (value: boolean) => void;
  redeemDaysAmount: number;
  onRedeemDaysAmountChange: (value: number) => void;
};

export default function RentalMembershipSection({
  isLoadingMembership,
  membershipDetails,
  canRedeemMembershipDays,
  wantsToRedeemDays,
  onWantsToRedeemDaysChange,
  redeemDaysAmount,
  onRedeemDaysAmountChange,
}: Props) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
      <h2 className="mb-5 text-lg font-semibold text-slate-900">
        Días de renta
      </h2>

      {isLoadingMembership ? (
        <p className="text-xs text-slate-500">
          Cargando días disponibles...
        </p>
      ) : membershipDetails?.daysSummary ? (
        <>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
              <p className="text-2xl font-bold text-teal-700">
                {membershipDetails.daysSummary.availableDays}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Disponibles ahora
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-2xl font-bold text-slate-900">
                {membershipDetails.daysSummary.lifetimeRedeemedDays}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Usados en total
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Los días no son acumulables sin límite: cada canje reinicia el
            avance de la tabla, conservando lo que haya quedado sin usar.
          </p>

          {canRedeemMembershipDays ? (
            <div className="mt-3">
              <label className="flex items-center gap-2 text-sm text-slate-900">
                <input
                  type="checkbox"
                  checked={wantsToRedeemDays}
                  onChange={(event) =>
                    onWantsToRedeemDaysChange(event.target.checked)
                  }
                />
                Usar días de membresía en esta renta
              </label>

              {wantsToRedeemDays && (
                <div className="mt-3 grid gap-3 sm:max-w-xs">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Días a canjear
                    </span>
                    <input
                      type="number"
                      min={MINIMUM_MEMBERSHIP_REDEMPTION_DAYS}
                      max={Math.min(
                        10,
                        membershipDetails.daysSummary.availableDays
                      )}
                      value={redeemDaysAmount}
                      onChange={(event) =>
                        onRedeemDaysAmountChange(Number(event.target.value))
                      }
                      className="input"
                    />
                  </label>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-xs text-amber-700">
              {membershipDetails.daysSummary.availableDays > 0
                ? `Tiene ${membershipDetails.daysSummary.availableDays} día disponible, pero el canje mínimo es de ${MINIMUM_MEMBERSHIP_REDEMPTION_DAYS} días.`
                : "No tiene días disponibles para canjear por ahora."}
            </p>
          )}
        </>
      ) : null}
    </section>
  );
}
