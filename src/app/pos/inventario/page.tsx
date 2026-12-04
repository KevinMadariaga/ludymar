import Form from "next/form";
import Link from "next/link";
import { requirePos } from "@/lib/auth";
import { CATEGORIES, PRODUCT_TYPES, isCategory } from "@/lib/categories";
import { money } from "@/lib/format";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

const LOW = 3; // "poco stock" = 3 unidades o menos

// Inventario (solo consulta): stock por talla, filtros por categoría, nombre y poco stock
export default async function PosInventory({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; poco?: string }> }) {
  await requirePos();
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : undefined;
  const q = sp.q?.trim().slice(0, 60) || undefined;
  let products = await getProducts({ category, q, withSoldOut: true });
  if (sp.poco) products = products.filter((p) => p.stock <= LOW);
  const units = products.reduce((n, p) => n + p.stock, 0);
  // Una tarjeta por color (con sus fotos); sin colores, una sola
  const cards = products.flatMap((p) => (p.colors.length ? p.colors : [undefined]).map((color) => ({ p, color })));
  const href = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams(Object.entries({ category, q, poco: sp.poco, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/pos/inventario${params.size ? `?${params}` : ""}`;
  };
  const pill = (active: boolean) => `shrink-0 rounded-full border px-4 py-1.5 text-sm ${active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Inventario</h1>
          <p className="text-sm text-stone-500">
            {products.length} productos · {cards.length} por color · {units} unidades
          </p>
        </div>
        <Form action="/pos/inventario" className="w-full sm:w-64">
          {category && <input type="hidden" name="category" value={category} />}
          <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre" aria-label="Buscar productos" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm" />
        </Form>
      </div>
      <nav aria-label="Filtros" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href({ category: undefined })} className={pill(!category)}>
          Todas
        </Link>
        {Object.entries(CATEGORIES).map(([key, label]) => (
          <Link key={key} href={href({ category: key })} className={pill(category === key)}>
            {label}
          </Link>
        ))}
        <Link href={href({ poco: sp.poco ? undefined : "1" })} className={`${pill(Boolean(sp.poco))} ${sp.poco ? "" : "text-red-700"}`}>
          Poco stock (≤ {LOW})
        </Link>
      </nav>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">No hay productos con este filtro.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {cards.map(({ p, color }) => (
            <li key={`${p.id}-${color?.name ?? ""}`} className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
              <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
                {(color?.images[0] ?? p.images[0]) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={color?.images[0] ?? p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-stone-400">Sin foto</div>
                )}
                <span
                  className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    p.stock <= 0 ? "bg-red-600 text-white" : p.stock <= LOW ? "bg-amber-100 text-amber-900" : "bg-white/90 text-stone-900"
                  }`}
                >
                  {p.stock <= 0 ? "Agotado" : `${p.stock} u.`}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-3 text-sm">
                <p className="line-clamp-2 font-medium leading-snug">{p.name}</p>
                {color && (
                  <p className="flex items-center gap-1.5 text-xs text-stone-600">
                    <span className="size-3 shrink-0 rounded-full border border-stone-300" style={{ background: color.hex }} />
                    {color.name}
                  </p>
                )}
                <p className="text-xs text-stone-500">{[CATEGORIES[p.category], p.type && PRODUCT_TYPES[p.type]].filter(Boolean).join(" · ")}</p>
                <p className="tabular-nums">
                  <span className="font-semibold">{money.format(p.finalPrice)}</span>
                  {p.finalPrice < p.salePrice && <span className="ml-2 text-xs text-stone-400 line-through">{money.format(p.salePrice)}</span>}
                </p>
                {p.sizeStock.length > 0 && (
                  <div className="mt-auto flex flex-col gap-1 pt-1">
                    <div className="grid grid-cols-5 gap-1">
                      {p.sizeStock.map((s) => (
                        <div
                          key={s.size}
                          className={`flex flex-col items-center rounded-md border py-1 ${
                            s.qty <= 0 ? "border-red-200 bg-red-50 text-red-700" : s.qty <= LOW ? "border-amber-200 bg-amber-50 text-amber-900" : "border-stone-200 bg-stone-50"
                          }`}
                        >
                          <span className="text-xs font-semibold">{s.size}</span>
                          <span className="text-[11px] tabular-nums">{s.qty}</span>
                        </div>
                      ))}
                    </div>
                    {p.colors.length > 1 && <p className="text-[10px] text-stone-400">Stock compartido entre {p.colors.length} colores</p>}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
