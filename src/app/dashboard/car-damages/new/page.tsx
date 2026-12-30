import Link from "next/link";
import CarDamageForm from "@/components/car-damages/CarDamageForm";
import { getCars } from "@/lib/api";

type Props = {
  searchParams: Promise<{
    carId?: string;
  }>;
};

export default async function NewCarDamagePage({ searchParams }: Props) {
  const { carId } = await searchParams;
  const cars = await getCars();

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/dashboard/car-damages"
          className="text-sm text-slate-600 hover:text-slate-900"
        >
          ← Volver a bitácora de daños
        </Link>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Registrar daño
        </h1>
      </div>

      <CarDamageForm
        mode="create"
        cars={cars}
        initialData={carId ? { carId } : undefined}
        redirectBase="/dashboard/car-damages"
      />
    </div>
  );
}
