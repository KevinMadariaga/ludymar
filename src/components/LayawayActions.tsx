"use client";

import { useActionState, useRef } from "react";
import { addLayawayPayment, deliverLayaway, layawayToCredit } from "@/app/actions/pos";
import { PriceInput } from "@/components/ProductForm";
import { money } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/posConfig";

// Acciones de un apartado activo: abonar, entregar (saldo en cero) o pasar a saldo a favor
export function LayawayActions({ number, balance, paid }: { number: string; balance: number; paid: number }) {
  const [state, action, pending] = useActionState(addLayawayPayment, null);
  const confirm = useRef<HTMLDialogElement>(null);

  return (
    <div className="flex flex-col gap-4">
      {balance > 0 ? (
        <form action={action} className="flex flex-col gap-3 text-sm">
          <input type="hidden" name="number" value={number} />
          <span className="font-semibold">Registrar abono</span>
          <PriceInput key={balance} name="amount" required label="Valor del abono" />
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(PAYMENT_METHODS).map(([m, label], i) => (
              <label key={m} className="flex min-w-0 cursor-pointer items-center justify-center rounded-lg border border-stone-300 px-1 py-2 text-center text-[13px] font-medium transition-transform duration-150 ease-out active:scale-[0.97] has-[:checked]:border-stone-900 has-[:checked]:bg-stone-900 has-[:checked]:text-white">
                <input type="radio" name="method" value={m} defaultChecked={i === 0} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          {state && (
            <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
              {state.message}
            </p>
          )}
          <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 py-2.5 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
            {pending ? "Guardando..." : `Abonar (saldo ${money.format(balance)})`}
          </button>
        </form>
      ) : (
        <form action={deliverLayaway} className="flex flex-col gap-2">
          <input type="hidden" name="number" value={number} />
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">Pagado por completo.</p>
          <button type="submit" className="rounded-lg bg-green-700 py-3 font-medium text-white hover:bg-green-800">
            Entregar al cliente
          </button>
        </form>
      )}

      <button type="button" onClick={() => confirm.current?.showModal()} className="rounded-lg border border-stone-300 px-3 py-2.5 text-sm text-stone-700 hover:border-stone-500">
        Venció o canceló → saldo a favor
      </button>
      <dialog ref={confirm} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl p-5 backdrop:bg-black/40">
        <form action={layawayToCredit} className="flex flex-col gap-4">
          <input type="hidden" name="number" value={number} />
          <p className="font-semibold">¿Pasar {number} a saldo a favor?</p>
          <p className="text-sm text-stone-600">
            Las prendas vuelven al stock y el cliente queda con {money.format(paid)} de saldo a favor para otra compra. No se puede deshacer.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => confirm.current?.close()} className="rounded-lg border border-stone-300 py-2 text-sm font-medium">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-violet-700 py-2 text-sm font-medium text-white hover:bg-violet-800">
              Sí, pasar a saldo
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
