"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { setFlashSale } from "@/app/actions/products";
import { CATEGORIES, type Category } from "@/lib/categories";
import { addDays, endOfWeek, formatStoreDate, storeDay } from "@/lib/dates";

export type FlashRowData = {
  id: string;
  name: string;
  category: Category;
  image?: string;
  stock: number;
  discountPercentage: number;
  flashStartsAt: number | null;
  flashEndsAt: number | null;
};

const input = "w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2 py-2 text-base focus:border-stone-900 focus:outline-none";
const chip = "rounded-lg border border-stone-300 px-3 py-2 text-sm hover:border-stone-500";

function Photo({ p, className = "" }: { p: FlashRowData; className?: string }) {
  return p.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image} alt="" loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`flex items-center justify-center bg-stone-100 text-xs text-stone-400 ${className}`}>Sin foto</div>
  );
}

function statusOf(p: FlashRowData, now: number) {
  if (p.flashStartsAt === null || p.flashEndsAt === null) return null;
  if (now >= p.flashEndsAt) return { text: `Terminó el ${formatStoreDate(new Date(p.flashEndsAt - 1))}`, tone: "bg-stone-200 text-stone-700" };
  if (now < p.flashStartsAt) return { text: `Programada desde el ${formatStoreDate(new Date(p.flashStartsAt))}`, tone: "bg-amber-100 text-amber-900" };
  return { text: `Vigente hasta el ${formatStoreDate(new Date(p.flashEndsAt - 1))}`, tone: "bg-green-100 text-green-800" };
}

// Fechas + descuento + Guardar/Quitar de un producto
function FlashForm({ p, now, onSaved }: { p: FlashRowData; now: number; onSaved?: () => void }) {
  const [state, formAction, pending] = useActionState(setFlashSale, null);
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const today = storeDay(new Date(now));
  const hasOffer = p.flashStartsAt !== null;
  // flashEndsAt es exclusivo (00:00 del día siguiente): el último día es el anterior
  const from = p.flashStartsAt ? storeDay(new Date(p.flashStartsAt)) : "";
  const to = p.flashEndsAt ? addDays(storeDay(new Date(p.flashEndsAt)), -1) : "";

  useEffect(() => {
    if (state?.ok) onSaved?.();
  }, [state, onSaved]);

  function fill(start: string, end: string) {
    fromRef.current!.value = start;
    toRef.current!.value = end;
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={p.id} />
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs font-medium">
          Desde
          <input ref={fromRef} name="from" type="date" required defaultValue={from} className={input} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Hasta
          <input ref={toRef} name="to" type="date" required defaultValue={to} className={input} />
        </label>
        <label className="flex w-28 flex-col gap-1 text-xs font-medium">
          Descuento %
          <input name="discountPercentage" type="number" min="1" max="100" required defaultValue={p.discountPercentage || ""} className={input} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => fill(today, today)} className={chip}>
          Hoy
        </button>
        <button type="button" onClick={() => fill(today, endOfWeek(today))} className={chip}>
          Esta semana
        </button>
        <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50">
          {pending ? "Guardando..." : "Guardar"}
        </button>
        {hasOffer && (
          <button type="submit" name="intent" value="clear" formNoValidate disabled={pending} className="rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">
            Quitar
          </button>
        )}
      </div>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}

// Tarjeta de una oferta: foto arriba, opciones debajo
function OfferCard({ p, now }: { p: FlashRowData; now: number }) {
  const status = statusOf(p, now);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="relative">
        <Photo p={p} className="aspect-[16/9] w-full sm:aspect-[4/3]" />
        <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-1 text-xs font-semibold text-white">-{p.discountPercentage}%</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-3">
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-stone-500">{CATEGORIES[p.category]}</p>
          {status && <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${status.tone}`}>{status.text}</p>}
          {p.stock <= 0 && <p className="text-xs text-red-600">Agotado: no sale en el carrusel</p>}
        </div>
        <FlashForm p={p} now={now} />
      </div>
    </li>
  );
}

// Cuadro "+": abre un buscador de productos sin oferta; al elegir uno se programan fecha y descuento
function AddOfferCard({ candidates, now }: { candidates: FlashRowData[]; now: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [selected, setSelected] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const list = candidates.filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
  const close = () => {
    dialog.current?.close();
    setSelected(null);
  };

  return (
    <li>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex h-full min-h-64 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-white text-stone-500 hover:border-stone-500 hover:text-stone-900"
      >
        <span className="text-5xl font-light leading-none">+</span>
        <span className="text-sm font-medium">Agregar producto a ofertas</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Agregar producto a ofertas"
        onClose={() => setSelected(null)}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 backdrop:bg-black/50 sm:m-auto sm:h-[85dvh] sm:max-w-2xl sm:rounded-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex flex-col gap-3 border-b border-stone-200 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Agregar a ofertas</h2>
              <button type="button" onClick={close} aria-label="Cerrar" className="rounded-full p-2 text-xl leading-none hover:bg-stone-100">
                ×
              </button>
            </div>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar producto por nombre"
              aria-label="Buscar producto"
              className={input}
            />
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
              {([["", "Todos"], ...Object.entries(CATEGORIES)] as [Category | "", string][]).map(([key, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCategory(key)}
                  aria-pressed={category === key}
                  className={`shrink-0 rounded-full border px-3 py-1 text-sm ${
                    category === key ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 hover:border-stone-500"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className="flex-1 divide-y divide-stone-100 overflow-y-auto">
            {list.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelected((id) => (id === p.id ? null : p.id))}
                  aria-expanded={selected === p.id}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-stone-50"
                >
                  <Photo p={p} className="size-14 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="text-xs text-stone-500">
                      {CATEGORIES[p.category]}
                      {p.stock <= 0 && <span className="text-red-600"> · Agotado (no saldrá en el carrusel)</span>}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-stone-400">
                    {selected === p.id ? "−" : "+"}
                  </span>
                </button>
                {selected === p.id && (
                  <div className="bg-stone-50 px-4 pb-4 pt-1">
                    <FlashForm p={{ ...p, flashStartsAt: null, flashEndsAt: null }} now={now} onSaved={close} />
                  </div>
                )}
              </li>
            ))}
            {list.length === 0 && <li className="px-4 py-12 text-center text-stone-500">Ningún producto coincide.</li>}
          </ul>
        </div>
      </dialog>
    </li>
  );
}

const grid = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";
// key incluye fechas y descuento: tras guardar, la tarjeta se vuelve a montar con los datos nuevos
const cardKey = (p: FlashRowData) => `${p.id}-${p.flashStartsAt}-${p.flashEndsAt}-${p.discountPercentage}`;

export function FlashSaleAdmin({
  active,
  ended,
  candidates,
  now,
}: {
  active: FlashRowData[];
  ended: FlashRowData[];
  candidates: FlashRowData[];
  now: number;
}) {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Activas y programadas ({active.length})</h2>
        {active.length === 0 && <p className="text-sm text-stone-500">No hay ofertas relámpago activas.</p>}
        <ul className={grid}>
          {active.map((p) => (
            <OfferCard key={cardKey(p)} p={p} now={now} />
          ))}
          <AddOfferCard candidates={candidates} now={now} />
        </ul>
      </section>

      {ended.length > 0 && (
        <details className="group flex flex-col gap-3">
          <summary className="cursor-pointer list-none font-semibold">
            <span className="inline-block transition-transform group-open:rotate-90">›</span> Terminadas ({ended.length})
          </summary>
          <p className="mt-2 text-sm text-stone-500">Pon nuevas fechas para relanzarlas, o Quitar para limpiarlas.</p>
          <ul className={`${grid} mt-3`}>
            {ended.map((p) => (
              <OfferCard key={cardKey(p)} p={p} now={now} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
