import Link from "next/link";
import { CollectionShell } from "@/components/CollectionShell";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, PRODUCT_TYPES, TAGS } from "@/lib/categories";
import { PALETTE } from "@/lib/colors";
import { SORTS, collectionHref, type CollectionFilters, type CollectionSort } from "@/lib/collection";
import type { CollectionData } from "@/lib/products";

const hexOf = (name: string) => PALETTE.find((c) => c.name === name)?.hex ?? "#ccc";
const same = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase());

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 border-b-2 pb-3 text-[11px] uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.15em] ${
        active ? "border-stone-900 font-semibold" : "border-transparent text-stone-600 hover:text-stone-900"
      }`}
    >
      {children}
    </Link>
  );
}

function Group({ title, active = false, children }: { title: string; active?: boolean; children: React.ReactNode }) {
  return (
    <details open={active} className="group border-b border-stone-200 py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.15em]">
        {title}
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </details>
  );
}

// Opción de filtro: enlace con aspecto de botón de radio; volver a tocarla la quita
function Option({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
        active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 hover:border-stone-500"
      }`}
    >
      {children}
    </Link>
  );
}

function Filters({ f, data }: { f: CollectionFilters; data: CollectionData }) {
  return (
    <div className="flex flex-col">
      <Group title="Ordenar por" active={f.sort !== "new"}>
        {(Object.entries(SORTS) as [CollectionSort, string][]).map(([key, text]) => (
          <Option key={key} href={collectionHref(f, { sort: key })} active={f.sort === key}>
            {text}
          </Option>
        ))}
      </Group>
      {data.types.length > 0 && (
        <Group title="Tipo de producto" active={Boolean(f.type)}>
          {data.types.map((t) => (
            <Option key={t} href={collectionHref(f, { type: f.type === t ? undefined : t })} active={f.type === t}>
              {PRODUCT_TYPES[t]}
            </Option>
          ))}
        </Group>
      )}
      {data.colors.length > 0 && (
        <Group title="Color" active={Boolean(f.color)}>
          {data.colors.map((c) => (
            <Option key={c} href={collectionHref(f, { color: same(f.color, c) ? undefined : c })} active={same(f.color, c)}>
              <span className="size-4 rounded-full border border-stone-300" style={{ backgroundColor: hexOf(c) }} />
              {c}
            </Option>
          ))}
        </Group>
      )}
      {data.sizes.length > 0 && (
        <Group title="Talla" active={Boolean(f.size)}>
          {data.sizes.map((s) => (
            <Option key={s} href={collectionHref(f, { size: same(f.size, s) ? undefined : s })} active={same(f.size, s)}>
              {s}
            </Option>
          ))}
        </Group>
      )}
      {data.tags.length > 0 && (
        <Group title="Colección" active={Boolean(f.tag)}>
          {data.tags.length > 1 && (
            <Option href={collectionHref(f, { tag: f.tag === "fresh" ? undefined : "fresh" })} active={f.tag === "fresh"}>
              Lo nuevo
            </Option>
          )}
          {data.tags.map((t) => (
            <Option key={t} href={collectionHref(f, { tag: f.tag === t ? undefined : t })} active={f.tag === t}>
              {TAGS[t]}
            </Option>
          ))}
        </Group>
      )}
    </div>
  );
}

// Página de colección: categoría (y tipo/estilo) con pestañas, colores, filtros y tarjetas por color
export function CollectionView({ f, data }: { f: CollectionFilters; data: CollectionData }) {
  const title = f.type ? PRODUCT_TYPES[f.type] : f.tag === "fresh" ? "Lo nuevo" : "Todo";
  const hasFilters = Boolean(f.color || f.size || f.tag || f.sub);
  // Dentro de un tipo con estilos: pestañas de estilos; si no, pestañas de tipos
  const subTabs = f.type && data.subtypes.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-stone-200">
        <div>
          <Link href={collectionHref(f, { type: undefined, sub: undefined })} className="text-xs font-medium uppercase tracking-[0.2em] text-stone-700 hover:text-stone-900">
            {CATEGORIES[f.category]}
          </Link>
          <h1 className="text-xl font-semibold uppercase tracking-[0.12em] sm:text-2xl sm:tracking-[0.15em]">{title}</h1>
        </div>
        <div className="flex items-end justify-between gap-6">
          <nav aria-label={subTabs ? "Estilos" : "Tipos de prenda"} className="-mx-4 flex gap-5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {subTabs ? (
              <>
                <Tab href={collectionHref(f, { sub: undefined })} active={!f.sub}>
                  Todos
                </Tab>
                {data.subtypes.map((s) => (
                  <Tab key={s} href={collectionHref(f, { sub: s })} active={same(f.sub, s)}>
                    {s}
                  </Tab>
                ))}
              </>
            ) : (
              <>
                <Tab href={collectionHref(f, { type: undefined })} active={!f.type}>
                  Todos los productos
                </Tab>
                {data.types.map((t) => (
                  <Tab key={t} href={collectionHref(f, { type: t })} active={f.type === t}>
                    {PRODUCT_TYPES[t]}
                  </Tab>
                ))}
              </>
            )}
          </nav>
          {data.colors.length > 0 && (
            <div className="hidden shrink-0 gap-2 pb-3 md:flex" aria-label="Colores">
              {data.colors.map((c) => (
                <Link
                  key={c}
                  href={collectionHref(f, { color: same(f.color, c) ? undefined : c })}
                  aria-label={`Color ${c}`}
                  title={c}
                  className={`size-7 rounded-full border border-stone-300 ${same(f.color, c) ? "ring-2 ring-stone-900 ring-offset-2" : "hover:ring-2 hover:ring-stone-300"}`}
                  style={{ backgroundColor: hexOf(c) }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <CollectionShell count={data.items.length} filters={<Filters f={f} data={data} />}>
        {data.items.length === 0 ? (
          <div className="col-span-full flex flex-col items-center gap-3 py-16 text-center text-stone-500">
            <p>No hay prendas con estos filtros.</p>
            {hasFilters && (
              <Link href={collectionHref(f, { color: undefined, size: undefined, tag: undefined, sub: undefined })} className="text-sm font-medium text-stone-900 underline">
                Limpiar filtros
              </Link>
            )}
          </div>
        ) : (
          data.items.map(({ product, color }) => <ProductCard key={`${product.id}-${color?.name ?? ""}`} product={product} color={color} />)
        )}
      </CollectionShell>
    </div>
  );
}
