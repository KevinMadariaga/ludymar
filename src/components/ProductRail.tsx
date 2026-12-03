"use client";

import { useId, useState } from "react";
import { ProductScroller } from "@/components/ProductScroller";
import { CATEGORIES, type Category } from "@/lib/categories";
import type { PublicProduct } from "@/lib/products";

// Carrusel de la portada: texto pequeño + título, pestañas por categoría y fila deslizable.
// Recibe solo pestañas con productos; cambiar de pestaña no recarga la página.
export function ProductRail({
  eyebrow,
  title,
  tabs,
}: {
  eyebrow: string;
  title: string;
  tabs: { category: Category; products: PublicProduct[] }[];
}) {
  const id = useId();
  const [current, setCurrent] = useState(0);
  const tab = tabs[Math.min(current, tabs.length - 1)];
  if (!tab) return null;

  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <div>
        {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-stone-700 sm:text-xs">{eyebrow}</p>}
        <h2 id={`${id}-title`} className="text-base font-semibold uppercase tracking-[0.12em] sm:text-lg sm:tracking-[0.15em]">
          {title || "Lo nuevo"}
        </h2>
        {tabs.length > 1 && (
          <div role="tablist" aria-label="Categoría" className="mt-2 flex gap-2">
            {tabs.map((t, i) => (
              <button
                key={t.category}
                type="button"
                role="tab"
                aria-selected={t === tab}
                onClick={() => setCurrent(i)}
                className={`border-b-2 px-3 py-2 text-xs uppercase tracking-[0.12em] sm:px-4 sm:text-sm sm:tracking-[0.15em] ${
                  t === tab ? "border-stone-900 font-semibold" : "border-transparent text-stone-500 hover:text-stone-900"
                }`}
              >
                {CATEGORIES[t.category]}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* key: al cambiar de pestaña el carrusel vuelve al inicio */}
      <ProductScroller key={tab.category} products={tab.products} />
    </section>
  );
}
