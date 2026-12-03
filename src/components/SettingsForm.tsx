"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/actions/orders";

export function SettingsForm({ whatsapp, deliveryDays }: { whatsapp: string; deliveryDays: number }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";

  return (
    <form action={action} className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 text-sm sm:p-6">
      <label className="flex flex-col gap-1">
        WhatsApp de la tienda
        <input name="whatsapp" type="tel" defaultValue={whatsapp} placeholder="+57 300 123 4567" className={field} />
        <span className="text-xs text-stone-500">Con indicativo del país. Vacío = se oculta el botón de WhatsApp de la tienda.</span>
      </label>
      <label className="flex flex-col gap-1">
        Días hábiles de entrega (por defecto)
        <input name="deliveryDays" type="number" min={1} max={60} required defaultValue={deliveryDays} className={field} />
        <span className="text-xs text-stone-500">Para calcular la entrega estimada de cada pedido nuevo. Puedes cambiarla en cada pedido.</span>
      </label>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="self-start rounded-lg bg-stone-900 px-6 py-2.5 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
        {pending ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
