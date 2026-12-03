"use client";

import { useActionState } from "react";
import { updateOrder } from "@/app/actions/orders";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orderStatus";

// Cambia el estado y la entrega estimada. Al pasar a Empacado (o más) se descuenta el stock.
export function OrderStatusForm({ number, status, estimated }: { number: string; status: OrderStatus; estimated: string }) {
  const [state, action, pending] = useActionState(updateOrder, null);
  const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";

  return (
    <form action={action} className="flex flex-col gap-3 text-sm">
      <input type="hidden" name="number" value={number} />
      <label className="flex flex-col gap-1">
        Estado
        <select name="status" defaultValue={status} className={field}>
          {Object.entries(ORDER_STATUSES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Entrega estimada
        <input type="date" name="estimatedAt" defaultValue={estimated} className={field} />
      </label>
      <p className="text-xs text-stone-500">El stock se descuenta al pasar a Empacado y se devuelve si se cancela.</p>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-4 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
        {pending ? "Guardando..." : "Guardar estado"}
      </button>
    </form>
  );
}
