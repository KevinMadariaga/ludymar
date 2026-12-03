"use client";

import { useActionState, useRef, useState } from "react";
import { returnLoan, sellLoan } from "@/app/actions/pos";
import { PriceInput } from "@/components/ProductForm";
import { money } from "@/lib/format";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/posConfig";

// Préstamo activo: "Devuelto" (vuelve al stock) o "Vendido" (cobrar y registrar la venta)
export function LoanActions({ number, total }: { number: string; total: number }) {
  const [state, action, pending] = useActionState(sellLoan, null);
  const sell = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLDialogElement>(null);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [received, setReceived] = useState(0);

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={() => back.current?.showModal()} className="rounded-lg border border-stone-300 py-2 text-sm font-medium hover:border-stone-500">
        Devuelto
      </button>
      <button type="button" onClick={() => sell.current?.showModal()} className="rounded-lg bg-stone-900 py-2 text-sm font-medium text-white hover:bg-stone-700">
        Vendido
      </button>

      <dialog ref={back} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl p-5 backdrop:bg-black/40">
        <form action={returnLoan} className="flex flex-col gap-4">
          <input type="hidden" name="number" value={number} />
          <p className="font-semibold">¿Marcar {number} como devuelto?</p>
          <p className="text-sm text-stone-600">Las prendas vuelven al stock.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => back.current?.close()} className="rounded-lg border border-stone-300 py-2 text-sm font-medium">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-stone-900 py-2 text-sm font-medium text-white">
              Sí, devuelto
            </button>
          </div>
        </form>
      </dialog>

      <dialog ref={sell} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl p-5 backdrop:bg-black/40">
        <form action={action} className="flex flex-col gap-4 text-sm">
          <input type="hidden" name="number" value={number} />
          <p className="text-base font-semibold">Vender préstamo {number}</p>
          <p className="flex items-baseline justify-between">
            <span className="text-stone-600">Total</span>
            <span className="text-xl font-bold tabular-nums">{money.format(total)}</span>
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(Object.entries(PAYMENT_METHODS) as [PaymentMethod, string][]).map(([m, label]) => (
              <label key={m} className={`cursor-pointer rounded-lg border py-2 text-center ${method === m ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300"}`}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {method === "cash" && (
            <div className="grid grid-cols-2 items-center gap-2">
              <PriceInput name="received" onValue={setReceived} label="Efectivo recibido" />
              <span className="text-right tabular-nums text-stone-600">
                {received ? (received >= total ? `Vuelto ${money.format(received - total)}` : "Falta dinero") : "Recibido (opcional)"}
              </span>
            </div>
          )}
          {state && !state.ok && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
              {state.message}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => sell.current?.close()} className="rounded-lg border border-stone-300 py-2 font-medium">
              Cancelar
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 py-2 font-medium text-white disabled:opacity-50">
              {pending ? "Guardando..." : "Registrar venta"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
