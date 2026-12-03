"use client";

import Form from "next/form";
import Link from "next/link";
import { useRef } from "react";
import { PRODUCT_TYPES, type ProductType } from "@/lib/categories";

// Buscador (celular y computador): la lupa despliega un panel con el cuadro de búsqueda,
// búsquedas populares y fotos de cada tipo de prenda (de todas las categorías)
export function SearchOverlay({ terms, types }: { terms: string[]; types: { type: ProductType; term: string; image?: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Buscar" className="rounded-full p-2 hover:bg-stone-100">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      </button>

      <dialog
        ref={dialog}
        aria-label="Buscar"
        // Cerrar al tocar fuera, al elegir un enlace o al buscar (el header no se recarga al navegar)
        onClick={(e) => (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) && close()}
        className="m-0 max-h-dvh w-full max-w-none overflow-y-auto overscroll-contain bg-white p-0 shadow-xl backdrop:bg-black/40 sm:max-h-[85dvh]"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:px-6 sm:py-6">
          <div className="flex items-center gap-2 sm:justify-between">
            <Form action="/" role="search" onSubmit={close} className="relative flex-1 sm:max-w-2xl">
              <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-500" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                name="q"
                autoFocus
                placeholder="Busca tu estilo"
                aria-label="Buscar prendas por nombre"
                className="w-full rounded-full bg-stone-100 py-2.5 pl-9 pr-4 text-base focus:bg-white focus:outline-2 focus:outline-stone-900"
              />
            </Form>
            <button type="button" onClick={close} className="px-2 text-sm font-medium text-stone-600">
              Cancelar
            </button>
          </div>

          {terms.length > 0 && (
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.15em]">Búsquedas populares</h2>
              <div className="flex flex-wrap gap-2">
                {terms.map((t) => (
                  <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="rounded-full border border-stone-300 px-3 py-1.5 text-sm">
                    {t}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {types.length > 0 && (
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.15em]">Tipos de prenda</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {types.map(({ type, term, image }) => (
                  <Link key={type} href={`/?q=${encodeURIComponent(term)}`} className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-200 sm:aspect-square">
                    {image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 text-sm font-semibold uppercase tracking-[0.12em] text-white">
                      {PRODUCT_TYPES[type]}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </dialog>
    </>
  );
}
