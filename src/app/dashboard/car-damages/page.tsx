import Link from "next/link";
import { AlertTriangle, ShieldAlert, Wrench } from "lucide-react";
import CarDamageTable from "@/components/car-damages/CarDamageTable";
import SummaryCard from "@/components/ui/SummaryCard";
import { getCarDamages } from "@/lib/api";

type Props = {
  searchParams: Promise<{
    success?: string;
  }>;
};

export default async function CarDamagesPage({ searchParams }: Props) {
  await searchParams;
  const damages = await getCarDamages();

  const openStatuses = ["PENDIENTE", "EN_REPARACION"];
  const openDamages = damages.filter((damage) => openStatuses.includes(damage.status));
  const blockingCount = openDamages.filter((damage) => damage.blocksRental).length;
  const inRepairCount = damages.filter((damage) => damage.status === "EN_REPARACION").length;

  return (
    <div>
      <div className="mb-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Bitácora de daños
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Control de daños/accidentes de los autos.
            </p>
          </div>

          <Link
            href="/dashboard/car-damages/new"
            className="inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 sm:w-auto"
          >
            Registrar daño
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Daños abiertos"
            value={openDamages.length}
            detail="Pendientes o en reparación"
            icon={<AlertTriangle />}
            valueClassName="text-3xl"
          />
          <SummaryCard
            title="Bloqueando renta"
            value={blockingCount}
            detail="Autos marcados como no rentables"
            icon={<ShieldAlert />}
            valueClassName="text-3xl"
          />
          <SummaryCard
            title="En reparación"
            value={inRepairCount}
            detail="Daños en proceso de arreglo"
            icon={<Wrench />}
            valueClassName="text-3xl"
          />
        </div>
      </div>

      <CarDamageTable damages={damages} />
    </div>
  );
}
