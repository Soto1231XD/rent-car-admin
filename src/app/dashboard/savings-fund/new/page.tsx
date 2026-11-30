import Link from "next/link";
import CashFundForm from "@/components/cash-fund/CashFundForm";

export default function NewCashFundMovementPage() {
  return (
    <div>
      <div className="mb-6">
        <Link
          href="/dashboard/savings-fund"
          className="text-sm text-slate-600 hover:text-slate-900"
        >
          ← Volver al fondo de ahorro
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Nuevo movimiento
        </h1>
      </div>

      <CashFundForm mode="create" />
    </div>
  );
}
