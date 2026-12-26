import DeliveryPointFields from "@/components/rentals/DeliveryPointFields";

type Props = {
  deliveryLocationId: string;
  deliveryPlazaId: string;
  deliveryAddress: string;
  deliveryTime: string;
  onDeliveryLocationChange: (value: string) => void;
  onDeliveryPlazaChange: (value: string) => void;
  onDeliveryAddressChange: (value: string) => void;
  onDeliveryTimeChange: (value: string) => void;
  returnLocationId: string;
  returnPlazaId: string;
  returnAddress: string;
  returnTime: string;
  onReturnLocationChange: (value: string) => void;
  onReturnPlazaChange: (value: string) => void;
  onReturnAddressChange: (value: string) => void;
  onReturnTimeChange: (value: string) => void;
};

export default function RentalDeliverySection({
  deliveryLocationId,
  deliveryPlazaId,
  deliveryAddress,
  deliveryTime,
  onDeliveryLocationChange,
  onDeliveryPlazaChange,
  onDeliveryAddressChange,
  onDeliveryTimeChange,
  returnLocationId,
  returnPlazaId,
  returnAddress,
  returnTime,
  onReturnLocationChange,
  onReturnPlazaChange,
  onReturnAddressChange,
  onReturnTimeChange,
}: Props) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
      <h2 className="mb-1 text-lg font-semibold text-slate-900">
        Punto de entrega y devolución
      </h2>
      <p className="mb-5 text-sm text-slate-500">
        Opcional: déjalo en &quot;No especificado&quot; si no se solicitó
        entrega en un punto en particular.
      </p>

      <div className="grid gap-5 md:grid-cols-2">
        <DeliveryPointFields
          label="Punto de entrega"
          timeLabel="Hora de entrega"
          locationId={deliveryLocationId}
          plazaId={deliveryPlazaId}
          address={deliveryAddress}
          time={deliveryTime}
          onLocationChange={onDeliveryLocationChange}
          onPlazaChange={onDeliveryPlazaChange}
          onAddressChange={onDeliveryAddressChange}
          onTimeChange={onDeliveryTimeChange}
        />

        <DeliveryPointFields
          label="Punto de devolución"
          timeLabel="Hora de devolución"
          locationId={returnLocationId}
          plazaId={returnPlazaId}
          address={returnAddress}
          time={returnTime}
          onLocationChange={onReturnLocationChange}
          onPlazaChange={onReturnPlazaChange}
          onAddressChange={onReturnAddressChange}
          onTimeChange={onReturnTimeChange}
        />
      </div>
    </section>
  );
}
