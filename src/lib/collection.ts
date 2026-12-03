// Filtros de la página de colección (se leen de la URL). Sin dependencias de servidor.
import { isCategory, isProductType, TYPES_BY_CATEGORY, type Category, type ProductType, type Tag } from "@/lib/categories";

export type CollectionSort = "new" | "price-asc" | "price-desc";
export const SORTS: Record<CollectionSort, string> = {
  new: "Más nuevos",
  "price-asc": "Precio de menor a mayor",
  "price-desc": "Precio de mayor a menor",
};

// "fresh" = cualquier etiqueta (lo que el menú llama "Lo nuevo", ?new=1)
export type CollectionTag = Tag | "fresh";

export type CollectionFilters = {
  category: Category;
  type?: ProductType;
  sub?: string;
  color?: string;
  size?: string;
  tag?: CollectionTag;
  sort: CollectionSort;
};

type Raw = Record<string, string | undefined>;
const clean = (v: string | undefined, max = 40) => v?.trim().slice(0, max) || undefined;

// Lee la URL; lo que no es válido se ignora
export function parseCollection(p: Raw): CollectionFilters | null {
  if (!isCategory(p.category)) return null;
  const type = isProductType(p.type) && TYPES_BY_CATEGORY[p.category].includes(p.type) ? p.type : undefined;
  const tag = p.tag === "new" || p.tag === "collection" || p.tag === "fresh" ? p.tag : p.new === "1" ? "fresh" : undefined;
  const sort = p.sort === "price-asc" || p.sort === "price-desc" ? p.sort : "new";
  return {
    category: p.category,
    type,
    sub: type ? clean(p.sub) : undefined,
    color: clean(p.color),
    size: clean(p.size, 10),
    tag,
    sort,
  };
}

// Enlace con los filtros actuales cambiando algunos (undefined = quitar). Cambiar el tipo quita el estilo.
export function collectionHref(f: CollectionFilters, patch: Partial<CollectionFilters>) {
  const next = { ...f, ...patch };
  if ("type" in patch && patch.type !== f.type) next.sub = undefined;
  const q = new URLSearchParams();
  q.set("category", next.category);
  for (const key of ["type", "sub", "color", "size", "tag"] as const) if (next[key]) q.set(key, next[key]!);
  if (next.sort !== "new") q.set("sort", next.sort);
  return `/?${q}`;
}
