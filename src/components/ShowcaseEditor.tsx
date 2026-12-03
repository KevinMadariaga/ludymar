"use client";

import { startTransition, useActionState, useMemo, useRef, useState, type FormEvent } from "react";
import { deleteShowcase, saveShowcase } from "@/app/actions/showcases";
import { money } from "@/lib/format";

export type PickProduct = { id: string; name: string; price: number; stock: number; image: string; colors: { name: string; image: string }[] };
type Item = { key: number; product: string; color: string };

const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-stone-900 focus:outline-none sm:text-sm";
const normalize = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Segmented<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-stone-100 p-1 text-sm" role="radiogroup">
      {options.map(([v, label]) => (
        <label key={v} className={`cursor-pointer rounded-md py-1.5 text-center font-medium ${value === v ? "bg-white shadow-sm" : "text-stone-600"}`}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  );
}

// Copia el link del catálogo para abrirlo en el televisor
export function CopyLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(`${location.origin}/catalogo/${slug}`).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium transition-transform duration-150 ease-out hover:border-stone-500 active:scale-[0.97]"
    >
      {copied ? "¡Link copiado!" : "Copiar link"}
    </button>
  );
}

// Eliminar con confirmación
export function DeleteShowcase({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
        Eliminar
      </button>
      <dialog ref={dialog} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl p-5 backdrop:bg-black/40">
        <form action={deleteShowcase} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={id} />
          <p className="font-semibold">¿Eliminar este catálogo?</p>
          <p className="text-sm text-stone-600">El link deja de funcionar. Las prendas no se tocan.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 py-2 text-sm font-medium">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-red-700 py-2 text-sm font-medium text-white hover:bg-red-800">
              Sí, eliminar
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

// Editor: ajustes, prendas en orden (color, ↑ ↓, quitar) y buscador para agregar
export function ShowcaseEditor({
  showcase,
  products,
}: {
  showcase: { id: string; title: string; seconds: number; transition: "zoom" | "fade"; orientation: "horizontal" | "vertical"; showPrice: boolean; items: { product: string; color: string }[] };
  products: PickProduct[];
}) {
  const [state, action, pending] = useActionState(saveShowcase, null);
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const nextKey = useRef(showcase.items.length);
  const [items, setItems] = useState<Item[]>(showcase.items.filter((i) => byId.has(i.product)).map((i, key) => ({ key, ...i })));
  const [transition, setTransition] = useState(showcase.transition);
  const [orientation, setOrientation] = useState(showcase.orientation);
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return products.filter((p) => !q || normalize(p.name).includes(q)).slice(0, 60);
  }, [products, query]);

  const move = (i: number, d: -1 | 1) =>
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const copy = [...list];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <input type="hidden" name="id" value={showcase.id} />
      <input type="hidden" name="items" value={JSON.stringify(items.map(({ product, color }) => ({ product, color })))} />

      <div className="flex min-w-0 flex-col gap-6">
        {/* Prendas del catálogo */}
        <section className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Prendas en el catálogo</h2>
            <span className="text-sm text-stone-500">{items.length} · en este orden</span>
          </div>
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-300 py-10 text-center text-sm text-stone-500">Agrega prendas con el buscador.</p>
          ) : (
            <ol className="flex flex-col divide-y divide-stone-100">
              {items.map((item, i) => {
                const p = byId.get(item.product)!;
                const color = p.colors.find((c) => c.name === item.color);
                return (
                  <li key={item.key} className="flex items-center gap-3 py-2">
                    <span className="w-6 shrink-0 text-center text-xs tabular-nums text-stone-400">{i + 1}</span>
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-stone-100">
                      {(color?.image || p.image) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={color?.image || p.image} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {p.colors.length > 1 && (
                          <select
                            value={item.color}
                            onChange={(e) => setItems((list) => list.map((x) => (x.key === item.key ? { ...x, color: e.target.value } : x)))}
                            aria-label={`Color de ${p.name}`}
                            className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs"
                          >
                            {p.colors.map((c) => (
                              <option key={c.name}>{c.name}</option>
                            ))}
                          </select>
                        )}
                        {p.colors.length === 1 && <span className="text-xs text-stone-500">{p.colors[0].name}</span>}
                        {p.stock <= 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] text-red-700">Agotada: no se muestra</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir" className="size-8 rounded-md border border-stone-200 disabled:opacity-30">
                        ↑
                      </button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Bajar" className="size-8 rounded-md border border-stone-200 disabled:opacity-30">
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => setItems((list) => list.filter((x) => x.key !== item.key))}
                        aria-label={`Quitar ${p.name}`}
                        className="size-8 rounded-md text-stone-400 hover:bg-red-50 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Buscador */}
        <section className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
          <h2 className="font-semibold">Agregar prendas</h2>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar prenda por nombre" aria-label="Buscar prenda" className={field} />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {results.map((p) => {
              const count = items.filter((x) => x.product === p.id).length;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setItems((list) => [...list, { key: nextKey.current++, product: p.id, color: p.colors[0]?.name ?? "" }])}
                    className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-stone-200 text-left transition-transform duration-150 ease-out hover:border-stone-500 active:scale-[0.98]"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
                      {p.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                      )}
                      {count > 0 && <span className="absolute right-1.5 top-1.5 rounded-full bg-stone-900 px-2 py-0.5 text-[11px] font-semibold text-white">✓ {count}</span>}
                      {p.stock <= 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">Agotado</span>}
                    </div>
                    <span className="line-clamp-2 h-[2.5rem] px-2 pt-1.5 text-xs font-medium leading-tight">{p.name}</span>
                    <span className="px-2 pb-2 text-xs tabular-nums text-stone-500">{money.format(p.price)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Ajustes y guardar */}
      <aside className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-6 lg:sticky lg:top-6">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Título
          <input name="title" required maxLength={80} defaultValue={showcase.title} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Segundos por foto
          <select name="seconds" defaultValue={showcase.seconds} className={field}>
            {Array.from({ length: 13 }, (_, i) => i + 3).map((n) => (
              <option key={n} value={n}>
                {n} segundos
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1 text-sm font-medium">
          Animación
          <Segmented name="transition" value={transition} onChange={setTransition} options={[["zoom", "Zoom lento"], ["fade", "Solo fundido"]]} />
        </div>
        <div className="flex flex-col gap-1 text-sm font-medium">
          Pantalla
          <Segmented name="orientation" value={orientation} onChange={setOrientation} options={[["horizontal", "Horizontal"], ["vertical", "Vertical"]]} />
          <span className="text-xs font-normal text-stone-500">En el televisor también se puede girar con el botón ⟳.</span>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="showPrice" defaultChecked={showcase.showPrice} className="size-4" />
          Mostrar precio
        </label>
        {state && (
          <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
            {state.message}
          </p>
        )}
        <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 py-3 font-semibold text-white hover:bg-stone-700 disabled:opacity-50">
          {pending ? "Guardando..." : "Guardar catálogo"}
        </button>
      </aside>
    </form>
  );
}
