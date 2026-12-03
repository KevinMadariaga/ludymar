"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { closeCashRegister, type PosActionState } from "@/app/actions/pos";
import { PriceInput } from "@/components/ProductForm";
import { money } from "@/lib/format";

// "Cerrar caja": se cuenta el efectivo y se compara con lo esperado (base + efectivo del día)
export function CloseRegister({ day, cash, again, lastBase }: { day: string; cash: number; again: boolean; lastBase: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<PosActionState, FormData>(closeCashRegister, null);
  const [base, setBase] = useState(lastBase);
  const [counted, setCounted] = useState<number | null>(null);
  const expected = base + cash;
  const diff = counted == null ? null : counted - expected;

  useEffect(() => {
    if (state?.ok) dialog.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition-transform duration-150 ease-out hover:bg-stone-700 active:scale-[0.97]"
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
          <rect x="4" y="9" width="12" height="8" rx="1.5" />
          <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
        </svg>
        {again ? "Cerrar de nuevo" : "Cerrar caja"}
      </button>
      {state && !state.ok && <p className="text-sm text-red-700">{state.message}</p>}

      <dialog ref={dialog} className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl p-0 backdrop:bg-black/40">
        <form action={action} className="flex flex-col gap-4 p-5">
          <input type="hidden" name="day" value={day} />
          <div>
            <h2 className="text-lg font-bold">Cerrar caja</h2>
            <p className="text-sm text-stone-500">Cuenta el efectivo que hay en la caja. Nequi y transferencias no se cuentan aquí.</p>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Base con que abrió la caja
            <PriceInput name="base" defaultValue={lastBase} onValue={setBase} label="Base inicial" />
          </label>
          <dl className="flex flex-col gap-1 rounded-lg bg-stone-50 p-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Efectivo recibido hoy</dt>
              <dd className="tabular-nums">{money.format(cash)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Debe haber en caja</dt>
              <dd className="tabular-nums">{money.format(expected)}</dd>
            </div>
          </dl>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Efectivo contado
            <PriceInput name="counted" required onValue={setCounted} label="Efectivo contado" />
          </label>
          {diff != null && (
            <p
              className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${
                diff === 0 ? "bg-green-50 text-green-800" : diff < 0 ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"
              }`}
            >
              {diff === 0 ? "La caja cuadra" : diff < 0 ? `Faltan ${money.format(-diff)}` : `Sobran ${money.format(diff)}`}
            </p>
          )}
          <textarea name="notes" rows={2} maxLength={300} placeholder="Notas (opcional)" aria-label="Notas" className="rounded-lg border border-stone-300 px-3 py-2 text-base sm:text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 py-2.5 text-sm font-medium hover:border-stone-500">
              Cancelar
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:opacity-50">
              {pending ? "Guardando..." : "Confirmar cierre"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
