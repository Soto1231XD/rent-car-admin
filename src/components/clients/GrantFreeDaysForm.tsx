"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { grantClientFreeDaysResult } from "@/lib/api-client";
import { showErrorToast, showSuccessToast } from "@/lib/toast";

type Props = {
  clientId: string;
};

export default function GrantFreeDaysForm({ clientId }: Props) {
  const router = useRouter();
  const [days, setDays] = useState("");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    const parsedDays = Number(days);
    if (!parsedDays || parsedDays <= 0) {
      setError("Ingresa una cantidad de días válida.");
      return;
    }

    setIsSaving(true);
    const result = await grantClientFreeDaysResult({
      clientId,
      days: parsedDays,
      reason: reason.trim() || undefined,
    });
    setIsSaving(false);

    if (!result.data) {
      const message =
        result.error ?? "No se pudieron otorgar los días. Intenta de nuevo.";
      setError(message);
      showErrorToast(message);
      return;
    }

    showSuccessToast(`Se otorgaron ${parsedDays} día(s) gratis.`);
    setDays("");
    setReason("");
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">
          Días a otorgar
        </span>
        <input
          type="number"
          min={1}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          className="input w-28"
          placeholder="0"
        />
      </label>

      <label className="block flex-1">
        <span className="mb-1 block text-xs font-medium text-slate-600">
          Motivo (opcional)
        </span>
        <input
          type="text"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="input"
          placeholder="Ej. promoción diciembre"
        />
      </label>

      <button
        type="submit"
        disabled={isSaving}
        className="h-[42px] rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSaving ? "Otorgando..." : "Otorgar días"}
      </button>

      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}
