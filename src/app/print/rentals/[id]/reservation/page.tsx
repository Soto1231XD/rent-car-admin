import Link from "next/link";
import QRCode from "qrcode";
import RentalReservationDocument from "@/components/documents/RentalReservationDocument";
import PrintButton from "@/components/documents/PrintButton";
import { getRental } from "@/lib/api";
import { formatCarLabel } from "@/lib/car-label";

const WHATSAPP_PHONE = "529983998112";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function PrintRentalReservationPage({ params }: Props) {
  const { id } = await params;
  const rental = await getRental(id);

  if (!rental) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="rounded-2xl bg-white p-8 shadow">
          <h1 className="text-xl font-bold text-slate-900">
            Renta no encontrada
          </h1>
          <Link
            href="/dashboard/rentals"
            className="mt-4 inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            ← Volver a rentas
          </Link>
        </div>
      </main>
    );
  }

  const carName = rental.car ? formatCarLabel(rental.car) : "un vehículo";
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(
    `Hola, tengo una reservación del ${carName}`
  )}`;
  const qrDataUrl = await QRCode.toDataURL(whatsappUrl, {
    margin: 1,
    width: 240,
  }).catch(() => null);

  return (
    <main className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[860px] justify-between print:hidden">
        <Link
          href={`/dashboard/rentals/${rental.id}`}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          ← Volver
        </Link>
        <PrintButton label="Imprimir reservación" />
      </div>

      <RentalReservationDocument rental={rental} qrDataUrl={qrDataUrl} />
    </main>
  );
}
