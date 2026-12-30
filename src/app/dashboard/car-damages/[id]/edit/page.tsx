import Link from "next/link";
import { notFound } from "next/navigation";
import CarDamageForm from "@/components/car-damages/CarDamageForm";
import { getCars, getCarDamage } from "@/lib/api";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditCarDamagePage({ params }: Props) {
  const { id } = await params;
  const [damage, cars] = await Promise.all([getCarDamage(id), getCars()]);

  if (!damage) {
    notFound();
  }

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
          Editar registro de daño
        </h1>
      </div>

      <CarDamageForm
        mode="edit"
        cars={cars}
        initialData={damage}
        damageId={damage.id}
        redirectBase="/dashboard/car-damages"
      />
    </div>
  );
}
