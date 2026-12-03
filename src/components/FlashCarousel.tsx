import { ProductScroller } from "@/components/ProductScroller";
import type { PublicProduct } from "@/lib/products";

// Carrusel de "Ofertas relámpago" de la portada
export function FlashCarousel({ products }: { products: PublicProduct[] }) {
  return (
    <section aria-labelledby="flash-title" className="flex flex-col gap-4">
      {/* Mismo estilo de título que las secciones de la portada (ProductRail) */}
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-stone-700 sm:text-xs">Por tiempo limitado</p>
        <h2 id="flash-title" className="text-base font-semibold uppercase tracking-[0.12em] sm:text-lg sm:tracking-[0.15em]">
          Ofertas relámpago
        </h2>
      </div>
      <ProductScroller products={products} />
    </section>
  );
}
