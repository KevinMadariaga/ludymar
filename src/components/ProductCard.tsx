import Link from "next/link";
import { TAGS } from "@/lib/categories";
import { money } from "@/lib/format";
import type { ProductColor, PublicProduct } from "@/lib/products";

// Tarjeta del catálogo: foto (la 2ª aparece al pasar el mouse), nombre, color y precio.
// Con `color`: la tarjeta es de ese color (sus fotos, su nombre y el enlace lo abre elegido).
export function ProductCard({ product: p, color }: { product: PublicProduct; color?: ProductColor }) {
  const [cover, second] = color?.images.length ? color.images : p.images;
  // Solo el color de la foto que se ve: el elegido o, si no, el que coincide con la portada (o el primero)
  const shown = color ?? p.colors.find((c) => c.images[0] && c.images[0] === p.images[0]) ?? p.colors[0];
  const colorText = shown?.name ?? "";
  const href = color ? `/producto/${p.id}?color=${encodeURIComponent(color.name)}` : `/producto/${p.id}`;

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-xl bg-white focus-visible:outline-2 focus-visible:outline-stone-900"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-stone-100">
        {cover ? (
          <>
            {/* ponytail: <img> plano para aceptar URLs de cualquier dominio; next/image al definir el alojamiento */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={color ? `${p.name} en ${color.name}` : p.name} loading="lazy" className="h-full w-full object-cover" />
            {second && (
              // Solo con mouse (hover de Tailwind v4 no aplica en pantallas táctiles)
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={second}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-stone-400">Sin imagen</div>
        )}
        {p.finalPrice < p.salePrice && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] sm:left-2 sm:top-2 sm:px-2 sm:py-1 sm:text-xs font-semibold text-white">
            -{p.discountPercentage}%
          </span>
        )}
        {p.tag && (
          <span className="absolute right-1.5 top-1.5 bg-white px-1.5 py-0.5 text-[10px] sm:right-2 sm:top-2 sm:px-2 sm:py-1 sm:text-[11px] font-semibold uppercase tracking-wider text-stone-900 shadow-sm">
            {TAGS[p.tag]}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center gap-0.5 px-1 py-2 text-center sm:gap-1 sm:px-2 sm:py-3">
        <h2 className="line-clamp-2 text-sm font-medium leading-snug sm:text-base">{p.name}</h2>
        {colorText && <p className="text-xs text-stone-500 sm:text-sm">{colorText}</p>}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-sm font-semibold tabular-nums sm:text-base">{money.format(p.finalPrice)}</span>
          {p.finalPrice < p.salePrice && (
            <span className="text-xs text-stone-400 line-through tabular-nums sm:text-sm">{money.format(p.salePrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
