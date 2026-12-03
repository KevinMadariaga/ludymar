import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES, PRODUCT_TYPES, TAGS, isCategory, type Category } from "@/lib/categories";
import { money } from "@/lib/format";
import { getProducts, type PublicProduct } from "@/lib/products";

export const metadata: Metadata = { title: "Productos | Panel LudyMar" };
export const dynamic = "force-dynamic";

// Tarjeta pequeña (como en Ofertas): foto, datos y dos acciones. Eliminar está dentro de Editar.
function ProductTile({ p }: { p: PublicProduct }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="relative aspect-[4/5] bg-stone-100">
        {p.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-stone-400">Sin foto</div>
        )}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {p.stock <= 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">Agotado</span>}
          {p.isFlash && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-900">⚡ Oferta</span>}
          {p.tag && <span className="rounded-full bg-stone-900 px-2 py-0.5 text-[11px] text-white">{TAGS[p.tag]}</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
        <p className="line-clamp-2 font-medium leading-snug">{p.name}</p>
        <p className="text-xs text-stone-500">{[CATEGORIES[p.category], p.type && PRODUCT_TYPES[p.type]].filter(Boolean).join(" · ")}</p>
        <p className="tabular-nums">
          <span className="font-semibold">{money.format(p.finalPrice)}</span>
          {p.finalPrice < p.salePrice && <span className="ml-2 text-xs text-stone-400 line-through">{money.format(p.salePrice)}</span>}
        </p>
        <p className={`text-xs tabular-nums ${p.stock <= 0 ? "font-medium text-red-600" : "text-stone-600"}`}>{p.stock <= 0 ? "Agotado" : `Stock: ${p.stock} u.`}</p>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
          <Link href={`/admin/productos/${p.id}`} className="rounded-lg bg-stone-900 py-2 text-center text-sm font-medium text-white hover:bg-stone-700">
            Editar
          </Link>
          <a href={`/producto/${p.id}`} target="_blank" rel="noopener" className="rounded-lg border border-stone-300 py-2 text-center text-sm font-medium hover:border-stone-500">
            Ver ↗
          </a>
        </div>
      </div>
    </li>
  );
}

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; eliminado?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const category = isCategory(params.category) ? params.category : undefined;
  const q = params.q?.trim() || undefined;
  const products = await getProducts({ category, q, withSoldOut: true });

  const tabs: [Category | undefined, string][] = [[undefined, "Todos"], ...(Object.entries(CATEGORIES) as [Category, string][])];
  const tabHref = (c?: Category) => `/admin/productos?${new URLSearchParams({ ...(c && { category: c }), ...(q && { q }) })}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold sm:text-2xl">Productos ({products.length})</h1>
        <Link href="/admin/productos/nuevo" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Nuevo producto
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Filtrar por categoría" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {tabs.map(([key, label]) => (
            <Link
              key={label}
              href={tabHref(key)}
              aria-current={key === category ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${
                key === category ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Form action="/admin/productos" className="sm:w-64">
          {category && <input type="hidden" name="category" value={category} />}
          <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre" aria-label="Buscar productos" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm" />
        </Form>
      </div>

      {params.eliminado && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Producto eliminado.
        </p>
      )}

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">No hay productos con este filtro.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((p) => (
            <ProductTile key={p.id} p={p} />
          ))}
        </ul>
      )}
    </div>
  );
}
