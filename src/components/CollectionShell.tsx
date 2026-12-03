"use client";

import { useState, type ReactNode } from "react";

// Parte interactiva de la colección: mostrar/ocultar filtros y número de columnas.
// Los filtros en sí son enlaces (funcionan sin JavaScript).
export function CollectionShell({ count, filters, children }: { count: number; filters: ReactNode; children: ReactNode }) {
  // null = lo de cada pantalla: abiertos en computador, cerrados en el celular
  const [open, setOpen] = useState<boolean | null>(null);
  const [dense, setDense] = useState(true);
  const panel = open === null ? "hidden lg:block" : open ? "block" : "hidden";
  const isOpenLabel = open === null ? "hidden lg:inline" : open ? "inline" : "hidden";
  const isClosedLabel = open === null ? "lg:hidden" : open ? "hidden" : "inline";

  const colButton = (value: boolean, label: string, bars: number) => (
    <button
      type="button"
      onClick={() => setDense(value)}
      aria-pressed={dense === value}
      aria-label={label}
      title={label}
      className={`flex h-6 items-stretch gap-0.5 p-0.5 ${dense === value ? "text-stone-900" : "text-stone-300 hover:text-stone-500"}`}
    >
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className="w-1.5 bg-current" />
      ))}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !(o ?? window.matchMedia("(min-width: 1024px)").matches))}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em]"
        >
          <span aria-hidden="true">☰</span>
          <span className={isOpenLabel}>Ocultar filtros</span>
          <span className={isClosedLabel}>Filtros</span>
        </button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-stone-500">
            {count} {count === 1 ? "producto" : "productos"}
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Columnas">
            {colButton(false, "Fotos más grandes", 2)}
            {colButton(true, "Más productos por fila", 4)}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className={`${panel} lg:w-60 lg:shrink-0`}>{filters}</aside>
        <div
          className={`grid flex-1 content-start gap-3 sm:gap-5 ${
            dense ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
