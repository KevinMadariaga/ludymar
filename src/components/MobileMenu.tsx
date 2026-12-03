"use client";

import Link from "next/link";
import { useRef } from "react";
import { CATEGORIES, PRODUCT_TYPES, catalogHref, type Category } from "@/lib/categories";
import { PALETTE } from "@/lib/colors";
import type { MenuFacets } from "@/lib/products";

const sub = "block py-1.5 text-sm text-stone-600";

// Menú de categorías para el celular (sin mouse no hay "pasar por encima")
export function MobileMenu({ facets }: { facets: MenuFacets }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Abrir menú"
        className="-ml-2 rounded-full p-2 hover:bg-stone-100 lg:hidden"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
        </svg>
      </button>

      <dialog
        ref={dialog}
        aria-label="Menú"
        // Cerrar al tocar fuera o al elegir un enlace (el header no se recarga al navegar)
        onClick={(e) => (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) && close()}
        className="m-0 h-dvh max-h-none w-[85%] max-w-sm overflow-y-auto overscroll-contain bg-white p-0 backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <span className="text-lg font-black uppercase tracking-[0.25em]">LudyMar</span>
          <button type="button" onClick={close} aria-label="Cerrar menú" className="rounded-full p-2 text-xl leading-none hover:bg-stone-100">
            ×
          </button>
        </div>
        <nav aria-label="Categorías" className="divide-y divide-stone-200 px-4">
          {(Object.entries(CATEGORIES) as [Category, string][]).map(([key, label]) => (
            <details key={key} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm font-medium uppercase tracking-widest">
                {label}
                <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="flex flex-col gap-4 pb-4">
                <div>
                  <Link href={catalogHref(key, { new: "1" })} className={sub}>Lo nuevo</Link>
                  <Link href={catalogHref(key)} className={sub}>Todos los productos</Link>
                </div>
                {facets[key].types.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest">Por categoría</p>
                  {facets[key].types.map((type) => (
                    <Link key={type} href={catalogHref(key, { type })} className={sub}>{PRODUCT_TYPES[type]}</Link>
                  ))}
                </div>
                )}
                {facets[key].colors.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest">Color</p>
                  <div className="grid grid-cols-2">
                    {PALETTE.filter((c) => facets[key].colors.includes(c.name)).map((c) => (
                      <Link key={c.name} href={catalogHref(key, { color: c.name })} className={`${sub} flex items-center gap-2`}>
                        <span className="size-3 rounded-full border border-stone-300" style={{ backgroundColor: c.hex }} />
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
                )}
              </div>
            </details>
          ))}
        </nav>
      </dialog>
    </>
  );
}
