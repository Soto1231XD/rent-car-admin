import Link from "next/link";
import { notFound } from "next/navigation";
import CashFundForm from "@/components/cash-fund/CashFundForm";
import { getCashFundMovement } from "@/lib/api";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditCashFundMovementPage({ params }: Props) {
  const { id } = await params;
  const movement = await getCashFundMovement(id);

  if (!movement) {
    notFound();
  }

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
          Editar movimiento
        </h1>
      </div>

      <CashFundForm mode="edit" initialData={movement} movementId={movement.id} />
    </div>
  );
}
