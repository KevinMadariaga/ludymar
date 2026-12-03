"use client";

import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { PublicProduct } from "@/lib/products";

// Fila deslizable de tarjetas: con el dedo (scroll-snap nativo) y, en escritorio,
// flechas que avanzan una tarjeta. La usan las ofertas relámpago y los carruseles de la portada.
export function ProductScroller({ products }: { products: PublicProduct[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  function updateEdges() {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, []);

  function move(direction: 1 | -1) {
    const el = track.current!;
    const card = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: direction * (card ? card.offsetWidth + 16 : el.clientWidth) });
  }

  const arrow =
    "absolute top-1/3 z-10 hidden size-10 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-lg shadow-md hover:bg-white disabled:opacity-0 md:flex";

  return (
    <div className="relative">
      <button type="button" aria-label="Anteriores" onClick={() => move(-1)} disabled={edges.start} className={`${arrow} -left-4`}>
        ‹
      </button>
      <div
        ref={track}
        onScroll={updateEdges}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto scroll-smooth px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0"
      >
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      <button type="button" aria-label="Siguientes" onClick={() => move(1)} disabled={edges.end} className={`${arrow} -right-4`}>
        ›
      </button>
    </div>
  );
}
