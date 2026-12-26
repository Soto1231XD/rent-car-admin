"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Car, CarClassification } from "@/types/car";
import { formatCarLabel } from "@/lib/car-label";
import { Client } from "@/types/client";
import { Rental } from "@/types/rental";
import { Membership } from "@/types/membership";
import { ClientFreeDaysSummary } from "@/types/client-free-days";
import {
  createRentalResult,
  updateRentalResult,
  getMembershipResult,
  getClientFreeDaysResult,
} from "@/lib/api-client";
import FormAlert from "@/components/ui/FormAlert";
import { showErrorToast } from "@/lib/toast";
import { getDeliveryFee } from "@/lib/delivery-locations";
import { formatCurrencyInputValue, toMoneyNumber } from "@/lib/format-currency";
import { getLongStayDiscountRate } from "@/lib/long-stay-discount";
import {
  rentalFormSchema,
  RentalFormData,
  RentalFormInput,
} from "@/components/rentals/rental-form.schema";
import {
  formatDateInput,
  getDailyRate,
  getRentalDays,
  hasMoneyValue,
  inferInitialPriceMode,
  isHighSeasonRange,
} from "@/components/rentals/rental-form.utils";
import { Field } from "@/components/rentals/RentalFormControls";
import RentalCoreFields from "@/components/rentals/RentalCoreFields";
import RentalMembershipSection from "@/components/rentals/RentalMembershipSection";
import RentalFreeDaysSection from "@/components/rentals/RentalFreeDaysSection";
import RentalDeliverySection from "@/components/rentals/RentalDeliverySection";
import RentalPricingSummary from "@/components/rentals/RentalPricingSummary";

const MINIMUM_MEMBERSHIP_REDEMPTION_DAYS = 2;
// Mensualidad de la membresía -- se resta del precio con membresía del auto
// para el preview del precio de los días canjeados. Solo es para mostrarle
// al staff el total antes de guardar; el backend (rental-pricing.util.ts)
// recalcula esto mismo de forma independiente y es quien manda de verdad.
const MEMBERSHIP_MONTHLY_FEE = 500;

type Props = {
  mode: "create" | "edit";
  cars: Car[];
  clients: Client[];
  initialData?: Partial<Rental>;
  rentalId?: string;
};

export default function RentalForm({
  mode,
  cars,
  clients,
  initialData,
  rentalId,
}: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deliveryLocationId, setDeliveryLocationId] = useState(
    initialData?.deliveryLocationId ?? ""
  );
  const [deliveryPlazaId, setDeliveryPlazaId] = useState(
    initialData?.deliveryPlazaId ?? ""
  );
  const [deliveryAddress, setDeliveryAddress] = useState(
    initialData?.deliveryAddress ?? ""
  );
  const [returnLocationId, setReturnLocationId] = useState(
    initialData?.returnLocationId ?? ""
  );
  const [returnPlazaId, setReturnPlazaId] = useState(
    initialData?.returnPlazaId ?? ""
  );
  const [returnAddress, setReturnAddress] = useState(
    initialData?.returnAddress ?? ""
  );
  const [deliveryTime, setDeliveryTime] = useState(
    initialData?.deliveryTime ?? ""
  );
  const [returnTime, setReturnTime] = useState(
    initialData?.returnTime ?? ""
  );
  const deliveryFeePreview =
    getDeliveryFee(deliveryLocationId, deliveryPlazaId) +
    getDeliveryFee(returnLocationId, returnPlazaId);
  const initialPriceMode = useMemo(
    () => inferInitialPriceMode(cars, initialData),
    [cars, initialData]
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<RentalFormInput, unknown, RentalFormData>({
    resolver: zodResolver(rentalFormSchema),
    defaultValues: {
      clientId: initialData?.clientId ?? "",
      carId: initialData?.carId ?? "",
      startDate: formatDateInput(initialData?.startDate),
      endDate: formatDateInput(initialData?.endDate ?? undefined),
      rentalType: initialData?.rentalType ?? "NORMAL",
      dailyRateApplied: formatCurrencyInputValue(
        initialData?.dailyRateApplied ?? undefined
      ),
      depositAmount: formatCurrencyInputValue(
        initialData?.depositAmount ?? undefined
      ),
      advancePayment: formatCurrencyInputValue(initialData?.advancePayment ?? 0),
      extraFuelFee: formatCurrencyInputValue(
        initialData?.extraFuelFee ?? undefined
      ),
      transferLocation: initialData?.transferLocation ?? "",
      transferFee: formatCurrencyInputValue(
        initialData?.transferFee ?? undefined
      ),
      renterType: initialData?.renterType ?? "CLIENTE",
      isForPlatformUse: initialData?.isForPlatformUse ? "si" : "no",
      status: initialData?.status ?? "RESERVACION",
      notes: initialData?.notes ?? "",
      returnMileage: "",
    },
  });

  const selectedClientId = useWatch({ control, name: "clientId" });
  const selectedClient = useMemo(
    () => clients.find((client) => client.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );
  // La lista de clientes (getClients) solo trae, por cliente, la membresía
  // más reciente con id/status/renewalType -- nada más. Si está activa, se
  // pide aparte el resumen completo de días (daysSummary) ya nada más para
  // esta membresía, no para todas las de la lista.
  const activeMembership = selectedClient?.memberships?.find(
    (membership) => membership.status === "ACTIVA"
  );
  const [membershipDetails, setMembershipDetails] = useState<Membership | null>(
    null
  );
  const [wantsToRedeemDays, setWantsToRedeemDays] = useState(false);
  const [redeemDaysAmount, setRedeemDaysAmount] = useState(
    MINIMUM_MEMBERSHIP_REDEMPTION_DAYS
  );
  // La clasificación solo agrupa/filtra autos participantes en la membresía
  // -- cada auto tiene su propio precio de membresía (membershipDailyPrice/
  // membershipHighSeasonPrice). El combo de "Vehículo" se filtra a la
  // clasificación elegida aquí; ver rentals.service.ts /
  // rental-pricing.util.ts para el cálculo real (el backend nunca confía en
  // este preview del frontend).
  const [selectedClassification, setSelectedClassification] =
    useState<CarClassification>(() => {
      const initialCar = cars.find((car) => car.id === initialData?.carId);
      return initialCar?.classification ?? "A";
    });

  // Patrón de React para "resetear estado cuando cambia algo": se ajusta
  // durante el render (no en un efecto), así no hay setState síncrono
  // dentro de un useEffect. En cuanto cambia la membresía activa detectada
  // (o deja de haber una), se limpian los datos y la intención de canje de
  // la membresía anterior.
  const [syncedMembershipId, setSyncedMembershipId] = useState<
    string | undefined
  >(undefined);
  if (activeMembership?.id !== syncedMembershipId) {
    setSyncedMembershipId(activeMembership?.id);
    setMembershipDetails(null);
    setWantsToRedeemDays(false);
    setSelectedClassification("A");
  }

  useEffect(() => {
    if (!activeMembership) {
      return;
    }

    let cancelled = false;

    getMembershipResult(activeMembership.id).then((result) => {
      if (cancelled || !result.data) return;
      setMembershipDetails(result.data);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMembership?.id]);

  const isLoadingMembership = Boolean(activeMembership) && !membershipDetails;
  const membershipAvailableDays = membershipDetails?.daysSummary?.availableDays ?? 0;
  const canRedeemMembershipDays =
    membershipAvailableDays >= MINIMUM_MEMBERSHIP_REDEMPTION_DAYS &&
    (!membershipDetails?.daysSummary?.nextRegularRedemptionEligibleDate ||
      new Date(
        membershipDetails.daysSummary.nextRegularRedemptionEligibleDate
      ) <= new Date());

  // Beneficio de días gratis -- independiente de membresía, nunca coexisten
  // para un mismo cliente, por eso solo se consulta/usa cuando el cliente
  // NO tiene membresía activa. Bloque nuevo y aparte del de arriba; no se
  // toca nada del estado de membresía.
  const [freeDaysSummary, setFreeDaysSummary] =
    useState<ClientFreeDaysSummary | null>(null);
  const [wantsToRedeemFreeDays, setWantsToRedeemFreeDays] = useState(false);
  const [redeemFreeDaysAmount, setRedeemFreeDaysAmount] = useState(1);

  const [syncedFreeDaysClientId, setSyncedFreeDaysClientId] = useState<
    string | undefined
  >(undefined);
  if (selectedClientId !== syncedFreeDaysClientId) {
    setSyncedFreeDaysClientId(selectedClientId);
    setFreeDaysSummary(null);
    setWantsToRedeemFreeDays(false);
    setRedeemFreeDaysAmount(1);
  }

  useEffect(() => {
    if (!selectedClientId || activeMembership) {
      return;
    }

    let cancelled = false;

    getClientFreeDaysResult(selectedClientId).then((result) => {
      if (cancelled || !result.data) return;
      setFreeDaysSummary(result.data);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClientId, activeMembership?.id]);

  const freeDaysAvailable = freeDaysSummary?.available ?? 0;

  const availableCars = activeMembership
    ? cars.filter(
        (car) =>
          car.classification === selectedClassification &&
          car.membershipDailyPrice != null &&
          car.membershipHighSeasonPrice != null
      )
    : cars;

  const selectedCarId = useWatch({ control, name: "carId" });

  // Si el cliente tiene membresía y cambia la clasificación elegida, el auto
  // que tenía seleccionado puede dejar de pertenecer a esa clasificación --
  // se limpia para que el staff elija uno de la lista filtrada.
  useEffect(() => {
    if (!activeMembership) {
      return;
    }

    if (
      selectedCarId &&
      !availableCars.some((car) => car.id === selectedCarId)
    ) {
      setValue("carId", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassification, activeMembership?.id]);

  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });
  const rentalType = useWatch({ control, name: "rentalType" });
  const status = useWatch({ control, name: "status" });
  const renterType = useWatch({ control, name: "renterType" });
  // El cliente sigue siendo "Normal" (renterType se guarda tal cual se
  // eligió), pero si lo trajo un comisionista se le cobra la tarifa de
  // comisionista -- mismo criterio que calculatePriceBreakdown() en el
  // backend (ver rentals.service.ts), que es quien manda de verdad.
  const pricingRenterType: "CLIENTE" | "COMISIONISTA" =
    selectedClient?.referredByComisionistaId ? "COMISIONISTA" : renterType;
  const isForPlatformUseInput = useWatch({
    control,
    name: "isForPlatformUse",
  });
  const isForPlatformUse = isForPlatformUseInput === "si";
  const advancePaymentInput = useWatch({ control, name: "advancePayment" });
  const advancePaymentValue = toMoneyNumber(
    advancePaymentInput as string | number | null | undefined
  );
  const dailyRateInput = useWatch({ control, name: "dailyRateApplied" });
  const depositInput = useWatch({ control, name: "depositAmount" });
  const depositValue = toMoneyNumber(
    depositInput as string | number | null | undefined
  );
  const extraFuelFeeInput = useWatch({ control, name: "extraFuelFee" });
  const extraFuelFeeValue = toMoneyNumber(
    extraFuelFeeInput as string | number | null | undefined
  );
  const isIndefinida = rentalType === "INDEFINIDA";
  const isCompletingIndefinida = isIndefinida && status === "COMPLETADO";
  const isCompleting = status === "COMPLETADO";
  const selectedCar = useMemo(
    () => cars.find((car) => car.id === selectedCarId) ?? null,
    [cars, selectedCarId]
  );
  // El depósito, a diferencia de la tarifa diaria, no depende de las
  // fechas -- se sugiere en cuanto se elige un carro, sin esperar a que la
  // renta tenga un rango de fechas válido (relevante sobre todo para
  // INDEFINIDA, donde `quote` nunca se calcula).
  const suggestedDeposit = useMemo(
    () => (selectedCar ? toMoneyNumber(selectedCar.deposit) : null),
    [selectedCar]
  );
  const priceMode = useMemo(() => {
    if (isIndefinida || !startDate || !endDate || endDate < startDate) {
      return initialPriceMode;
    }

    return isHighSeasonRange(startDate, endDate) ? "highSeason" : "daily";
  }, [endDate, initialPriceMode, isIndefinida, startDate]);

  // Precio con membresía de este auto (null si no participa en el programa
  // o le falta algún precio configurado -- se trata igual que "no
  // participa", mismo criterio que calculatePriceBreakdown() en el
  // backend, que es quien manda de verdad).
  const membershipRate = useMemo(
    () =>
      activeMembership &&
      selectedCar &&
      selectedCar.classification &&
      selectedCar.membershipDailyPrice != null &&
      selectedCar.membershipHighSeasonPrice != null
        ? {
            dailyPrice: toMoneyNumber(selectedCar.membershipDailyPrice),
            highSeasonPrice: toMoneyNumber(
              selectedCar.membershipHighSeasonPrice
            ),
          }
        : null,
    [activeMembership, selectedCar]
  );

  const quote = useMemo(() => {
    if (isIndefinida || !selectedCar || !startDate || !endDate || endDate < startDate) {
      return null;
    }

    const days = getRentalDays(startDate, endDate);
    const deposit = toMoneyNumber(selectedCar.deposit);

    if (membershipRate) {
      // Mismo cálculo que calculateRentalPriceBreakdown() en el backend:
      // Clasificación A tiene días canjeados gratis; el resto de
      // clasificaciones los cobra a (precio de membresía - mensualidad).
      // Los días no canjeados siempre se cobran al precio de membresía
      // completo.
      const memberRate =
        priceMode === "highSeason"
          ? membershipRate.highSeasonPrice
          : membershipRate.dailyPrice;
      const redeemedDayRate =
        selectedCar.classification === "A"
          ? 0
          : Math.max(0, memberRate - MEMBERSHIP_MONTHLY_FEE);
      const redeemedDays = wantsToRedeemDays
        ? Math.min(redeemDaysAmount, days)
        : 0;
      const nonRedeemedDays = days - redeemedDays;

      return {
        days,
        dailyRate: memberRate,
        total: redeemedDays * redeemedDayRate + nonRedeemedDays * memberRate,
        isLongStayDiscount: false,
        longStayDiscountRate: 0,
        longStayDiscountAmount: 0,
        deposit,
        redeemedDays,
        freeDaysApplied: 0,
        isUsingFallbackRate: false,
        isUsingCommissionFallback: false,
      };
    }

    const dailyRate = getDailyRate(selectedCar, priceMode, pricingRenterType);
    // Beneficio de días gratis -- excluyente con membresía (ver más arriba
    // "if (membershipRate)"), por eso solo aplica en esta rama. $0 exacto
    // por día, sin tarifa reducida ni mínimo.
    const freeDaysApplied =
      !activeMembership && wantsToRedeemFreeDays
        ? Math.min(redeemFreeDaysAmount, days, freeDaysAvailable)
        : 0;
    const chargeableDays = days - freeDaysApplied;
    const subtotal = chargeableDays * dailyRate;
    // Renta larga: 10%/20%/30% de descuento según los días -- mismo
    // criterio que calculateRentalPriceBreakdown() en el backend. No
    // aplica si el carro se va a usar para plataforma (Uber/Didi, etc.).
    const longStayDiscountRate = isForPlatformUse
      ? 0
      : getLongStayDiscountRate(days);
    const isLongStayDiscount = longStayDiscountRate > 0;
    const longStayDiscountAmount = isLongStayDiscount
      ? subtotal * longStayDiscountRate
      : 0;

    return {
      days,
      dailyRate,
      total: subtotal - longStayDiscountAmount,
      isLongStayDiscount,
      longStayDiscountRate,
      longStayDiscountAmount,
      deposit,
      redeemedDays: 0,
      freeDaysApplied,
      isUsingFallbackRate:
        priceMode === "highSeason" &&
        pricingRenterType === "CLIENTE" &&
        !hasMoneyValue(selectedCar.highSeasonPrice),
      isUsingCommissionFallback:
        pricingRenterType === "COMISIONISTA" &&
        !hasMoneyValue(selectedCar.commissionDailyPrice) &&
        !hasMoneyValue(selectedCar.commissionHighSeasonPrice),
    };
  }, [
    activeMembership,
    endDate,
    freeDaysAvailable,
    isForPlatformUse,
    isIndefinida,
    membershipRate,
    priceMode,
    pricingRenterType,
    redeemDaysAmount,
    redeemFreeDaysAmount,
    selectedCar,
    startDate,
    wantsToRedeemDays,
    wantsToRedeemFreeDays,
  ]);

  const completionQuote = useMemo(() => {
    if (
      !isCompletingIndefinida ||
      !startDate ||
      !endDate ||
      endDate < startDate
    ) {
      return null;
    }

    const days = getRentalDays(startDate, endDate);
    const dailyRate = toMoneyNumber(
      dailyRateInput as string | number | null | undefined
    );

    return { days, dailyRate, total: days * dailyRate };
  }, [dailyRateInput, endDate, isCompletingIndefinida, startDate]);

  const dailyRateValue = toMoneyNumber(
    dailyRateInput as string | number | null | undefined
  );
  const effectiveDailyRate = dailyRateValue;
  // Si hay precio de membresía, dailyRateApplied (editable) representa la
  // tarifa de los días NO canjeados -- los canjeados siguen la misma regla
  // que el backend (gratis en A, tarifa - mensualidad en el resto).
  const effectiveRedeemedDays = quote?.redeemedDays ?? 0;
  const effectiveRedeemedDayRate =
    membershipRate && selectedCar
      ? selectedCar.classification === "A"
        ? 0
        : Math.max(0, dailyRateValue - MEMBERSHIP_MONTHLY_FEE)
      : dailyRateValue;
  // Beneficio de días gratis -- independiente del de membresía de arriba.
  const effectiveFreeDaysApplied = quote?.freeDaysApplied ?? 0;
  // Renta larga -- excluyente con membresía, igual que el backend.
  const effectiveNonMemberSubtotal = quote
    ? (quote.days - effectiveFreeDaysApplied) * dailyRateValue
    : 0;
  const effectiveLongStayDiscountAmount =
    !membershipRate && quote && !isForPlatformUse
      ? effectiveNonMemberSubtotal * getLongStayDiscountRate(quote.days)
      : 0;
  const effectiveTotal =
    (isCompletingIndefinida
      ? (completionQuote?.total ?? effectiveDailyRate)
      : isIndefinida
        ? effectiveDailyRate
        : quote
          ? membershipRate
            ? effectiveRedeemedDays * effectiveRedeemedDayRate +
              (quote.days - effectiveRedeemedDays - effectiveFreeDaysApplied) *
                dailyRateValue
            : effectiveNonMemberSubtotal - effectiveLongStayDiscountAmount
          : 0) + extraFuelFeeValue;

  // Pre-fill the daily rate with the car/date-suggested value whenever the
  // underlying selection actually changes, but skip the very first run so we
  // don't clobber a rate already loaded from initialData (edit mode) or a
  // value the user is actively typing.
  const hasSyncedInitialRate = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialRate.current) {
      hasSyncedInitialRate.current = true;
      return;
    }

    if (!isIndefinida && quote) {
      setValue("dailyRateApplied", formatCurrencyInputValue(quote.dailyRate), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [isIndefinida, quote, setValue]);

  // Mismo criterio que la tarifa diaria, pero depende solo del carro (no de
  // las fechas), así que corre en un efecto aparte -- aplica también para
  // INDEFINIDA, donde `quote` nunca se calcula.
  const hasSyncedInitialDeposit = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialDeposit.current) {
      hasSyncedInitialDeposit.current = true;
      return;
    }

    if (suggestedDeposit !== null) {
      setValue("depositAmount", formatCurrencyInputValue(suggestedDeposit), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }, [suggestedDeposit, setValue]);

  const onInvalid = () => {
    const message = "Revisa los campos marcados antes de guardar la renta.";
    setSubmitError(message);
    showErrorToast(message);
  };

  const onSubmit = async (data: RentalFormData) => {
    setSubmitError("");
    setIsSaving(true);

    const rateForSubmit = data.dailyRateApplied ?? 0;
    const redeemedDaysForSubmit =
      wantsToRedeemDays && activeMembership ? redeemDaysAmount : 0;
    const redeemedDayRateForSubmit =
      membershipRate && selectedCar
        ? selectedCar.classification === "A"
          ? 0
          : Math.max(0, rateForSubmit - MEMBERSHIP_MONTHLY_FEE)
        : rateForSubmit;
    // Beneficio de días gratis -- independiente del de membresía de arriba.
    const freeDaysForSubmit =
      wantsToRedeemFreeDays && !activeMembership
        ? Math.min(redeemFreeDaysAmount, freeDaysAvailable, quote?.days ?? 0)
        : 0;
    // Renta larga -- excluyente con membresía, igual que el backend.
    const nonMemberSubtotalForSubmit = quote
      ? (quote.days - freeDaysForSubmit) * rateForSubmit
      : 0;
    const longStayDiscountForSubmit =
      !membershipRate && quote && !isForPlatformUse
        ? nonMemberSubtotalForSubmit * getLongStayDiscountRate(quote.days)
        : 0;

    const payload = {
      ...data,
      renterType,
      rentalType,
      priceMode: isIndefinida
        ? "NORMAL"
        : priceMode === "highSeason"
          ? "TEMPORADA_ALTA"
          : "NORMAL",
      endDate:
        isIndefinida && !isCompletingIndefinida ? undefined : data.endDate,
      totalPrice:
        (isCompletingIndefinida
          ? (completionQuote?.total ?? rateForSubmit)
          : isIndefinida
            ? rateForSubmit
            : quote
              ? membershipRate
                ? Math.min(redeemedDaysForSubmit, quote.days) *
                    redeemedDayRateForSubmit +
                  (quote.days - Math.min(redeemedDaysForSubmit, quote.days)) *
                    rateForSubmit
                : nonMemberSubtotalForSubmit - longStayDiscountForSubmit
              : 0) + (data.extraFuelFee ?? 0),
      dailyRateApplied: rateForSubmit,
      advancePayment: data.advancePayment ?? 0,
      returnMileage: isCompleting ? data.returnMileage : undefined,
      membershipDaysToRedeem: redeemedDaysForSubmit,
      freeDaysToRedeem: freeDaysForSubmit,
      deliveryLocationId,
      deliveryPlazaId,
      deliveryAddress,
      deliveryTime: deliveryTime || undefined,
      returnLocationId,
      returnPlazaId,
      returnAddress,
      returnTime: returnTime || undefined,
    };

    const result =
      mode === "create"
        ? await createRentalResult(payload)
        : rentalId
          ? await updateRentalResult(rentalId, payload)
          : { data: null, error: "No se encontró la renta a actualizar." };

    setIsSaving(false);

    if (!result.data) {
      const message =
        result.error ??
        "No se pudo guardar la renta. Revisa los datos e intenta de nuevo.";
      setSubmitError(message);
      showErrorToast(message);
      return;
    }

    if (result.data.mileageControlMissing) {
      const carLabel = result.data.car
        ? formatCarLabel(result.data.car)
        : "Este carro";
      showErrorToast(
        `${carLabel} no tiene Control de kilometraje. Agrégalo en el módulo de Control de kilometraje.`
      );
    }

    router.refresh();
    router.push(
      `/dashboard/rentals/${result.data.id}?success=${
        mode === "create" ? "created" : "updated"
      }`
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
      <RentalCoreFields
        register={register}
        errors={errors}
        clients={clients}
        availableCars={availableCars}
        selectedCar={selectedCar}
        selectedClient={selectedClient}
        activeMembership={activeMembership}
        selectedClassification={selectedClassification}
        onSelectedClassificationChange={setSelectedClassification}
        membershipRate={membershipRate}
        quote={quote}
        priceMode={priceMode}
        isIndefinida={isIndefinida}
        isCompletingIndefinida={isCompletingIndefinida}
        isCompleting={isCompleting}
      />

      {activeMembership && (
        <RentalMembershipSection
          isLoadingMembership={isLoadingMembership}
          membershipDetails={membershipDetails}
          canRedeemMembershipDays={canRedeemMembershipDays}
          wantsToRedeemDays={wantsToRedeemDays}
          onWantsToRedeemDaysChange={setWantsToRedeemDays}
          redeemDaysAmount={redeemDaysAmount}
          onRedeemDaysAmountChange={setRedeemDaysAmount}
        />
      )}

      {!activeMembership && freeDaysAvailable > 0 && (
        <RentalFreeDaysSection
          available={freeDaysSummary?.available ?? 0}
          granted={freeDaysSummary?.granted ?? 0}
          used={freeDaysSummary?.used ?? 0}
          wantsToRedeem={wantsToRedeemFreeDays}
          onWantsToRedeemChange={setWantsToRedeemFreeDays}
          redeemAmount={redeemFreeDaysAmount}
          onRedeemAmountChange={setRedeemFreeDaysAmount}
          maxRedeemable={Math.min(freeDaysAvailable, quote?.days ?? freeDaysAvailable)}
        />
      )}

      <RentalDeliverySection
        deliveryLocationId={deliveryLocationId}
        deliveryPlazaId={deliveryPlazaId}
        deliveryAddress={deliveryAddress}
        deliveryTime={deliveryTime}
        onDeliveryLocationChange={setDeliveryLocationId}
        onDeliveryPlazaChange={setDeliveryPlazaId}
        onDeliveryAddressChange={setDeliveryAddress}
        onDeliveryTimeChange={setDeliveryTime}
        returnLocationId={returnLocationId}
        returnPlazaId={returnPlazaId}
        returnAddress={returnAddress}
        returnTime={returnTime}
        onReturnLocationChange={setReturnLocationId}
        onReturnPlazaChange={setReturnPlazaId}
        onReturnAddressChange={setReturnAddress}
        onReturnTimeChange={setReturnTime}
      />

      <RentalPricingSummary
        register={register}
        errors={errors}
        renterType={renterType}
        isIndefinida={isIndefinida}
        isCompletingIndefinida={isCompletingIndefinida}
        quote={quote}
        completionQuote={completionQuote}
        effectiveDailyRate={effectiveDailyRate}
        depositValue={depositValue}
        effectiveTotal={effectiveTotal}
        deliveryFeePreview={deliveryFeePreview}
        advancePaymentValue={advancePaymentValue}
      />

      <section className="rounded-2xl bg-white p-4 shadow sm:p-6">
        <Field label="Notas" error={errors.notes?.message}>
          <textarea
            {...register("notes")}
            className="input min-h-28 resize-none"
            placeholder="Observaciones de la renta..."
          />
        </Field>
      </section>

      {submitError && <FormAlert message={submitError} />}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSaving
            ? "Guardando..."
            : mode === "create"
              ? "Guardar renta"
              : "Actualizar renta"}
        </button>
      </div>
    </form>
  );
}
