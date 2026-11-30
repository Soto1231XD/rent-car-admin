import Link from "next/link";
import { PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import CashFundTable from "@/components/cash-fund/CashFundTable";
import SummaryCard from "@/components/ui/SummaryCard";
import { getCashFundMovements } from "@/lib/api";
import { formatCurrency } from "@/lib/format-currency";
import { getCashFundBalance } from "@/lib/cash-fund";

type Props = {
  searchParams: Promise<{
    success?: string;
  }>;
};

export default async function SavingsFundPage({ searchParams }: Props) {
  await searchParams;
  const movements = await getCashFundMovements();

  const totalIncome = movements
    .filter((movement) => movement.type === "INGRESO")
    .reduce((sum, movement) => sum + movement.amount, 0);
  const totalExpense = movements
    .filter((movement) => movement.type === "SALIDA")
    .reduce((sum, movement) => sum + movement.amount, 0);
  const balance = getCashFundBalance(movements);

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Fondo de ahorro
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Entradas y salidas de dinero de la empresa, con el concepto de
              cada movimiento y el saldo acumulado.
            </p>
          </div>

          <Link
            href="/dashboard/savings-fund/new"
            className="inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm text-white sm:w-auto"
          >
            Agregar movimiento
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Total ingresos"
            value={formatCurrency(totalIncome)}
            detail="Acumulado histórico"
            icon={<TrendingUp />}
          />
          <SummaryCard
            title="Total salidas"
            value={formatCurrency(totalExpense)}
            detail="Acumulado histórico"
            icon={<TrendingDown />}
          />
          <SummaryCard
            title="Saldo actual"
            value={formatCurrency(balance)}
            detail="Ingresos - salidas"
            icon={<PiggyBank />}
            highlight={balance >= 0 ? "positive" : "negative"}
          />
        </div>
      </div>

      <CashFundTable movements={movements} />
    </div>
  );
}
