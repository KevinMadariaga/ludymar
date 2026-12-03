import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { Product, type ProductDoc } from "@/models/Product";
import { User } from "@/models/User";
import { TYPES_BY_CATEGORY, type Category, type ProductType, type Tag } from "@/lib/categories";
import type { CollectionFilters } from "@/lib/collection";
import { PALETTE } from "@/lib/colors";

export type ProductColor = { name: string; hex: string; images: string[] };

// Forma pública de un producto (sin precio de compra) lista para el frontend
export type PublicProduct = {
  id: string;
  name: string;
  description: string;
  category: Category;
  type: ProductType | "";
  subtype: string;
  tag: Tag | "";
  size: string[];
  sizeStock: { size: string; qty: number }[]; // vacío en productos antiguos o de talla única
  images: string[]; // fotos generales; si no hay, las del primer color
  colors: ProductColor[];
  salePrice: number;
  isOnSale: boolean;
  discountPercentage: number;
  finalPrice: number;
  stock: number;
  // Oferta relámpago (instantes en ms); null si nunca se programó
  flashStartsAt: number | null;
  flashEndsAt: number | null;
  isFlash: boolean; // vigente en este momento
};

// El costo nunca sale del servidor: toda lectura usa esta proyección
const PUBLIC_FIELDS = "-purchasePrice";

// Con fechas de oferta relámpago, el descuento vale solo dentro de ellas; sin fechas, siempre que isOnSale
function discountActive(p: ProductDoc, now: number) {
  if (!p.isOnSale) return false;
  if (!p.flashStartsAt || !p.flashEndsAt) return true;
  return p.flashStartsAt.getTime() <= now && now < p.flashEndsAt.getTime();
}

function toPublic(p: ProductDoc & { _id: unknown }, now = Date.now()): PublicProduct {
  const colors = (p.colors ?? []).map((c) => ({ name: c.name, hex: c.hex ?? "#000000", images: c.images ?? [] }));
  const general = p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [];
  const flashStartsAt = p.flashStartsAt ? p.flashStartsAt.getTime() : null;
  const flashEndsAt = p.flashEndsAt ? p.flashEndsAt.getTime() : null;

  return {
    id: String(p._id),
    name: p.name,
    description: p.description ?? "",
    category: p.category as Category,
    type: (p.type ?? "") as ProductType | "",
    subtype: p.subtype ?? "",
    tag: (p.tag ?? "") as Tag | "",
    size: p.size ?? [],
    sizeStock: (p.sizeStock ?? []).map((s) => ({ size: s.size, qty: s.qty ?? 0 })),
    images: general.length ? general : (colors[0]?.images ?? []),
    colors,
    salePrice: p.salePrice,
    isOnSale: Boolean(p.isOnSale),
    discountPercentage: p.discountPercentage ?? 0,
    // Pesos colombianos: sin decimales
    finalPrice: discountActive(p, now) ? Math.round(p.salePrice * (1 - (p.discountPercentage ?? 0) / 100)) : p.salePrice,
    stock: p.stock ?? 0,
    flashStartsAt,
    flashEndsAt,
    isFlash:
      Boolean(p.isOnSale) && flashStartsAt !== null && flashEndsAt !== null && flashStartsAt <= now && now < flashEndsAt,
  };
}

export type ProductFilters = {
  category?: Category;
  type?: ProductType;
  color?: string; // nombre del color, sin distinguir mayúsculas
  q?: string; // búsqueda por nombre
  fresh?: boolean; // solo "Lo nuevo" (con etiqueta Nuevo o Nueva colección)
  withSoldOut?: boolean; // solo el admin: incluir agotados
};

// Texto del usuario como literal dentro de una RegExp (evita que "(" o "*" rompan la consulta)
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Consulta productos del catálogo con filtros opcionales
export async function getProducts({ category, type, color, q, fresh, withSoldOut }: ProductFilters = {}): Promise<PublicProduct[]> {
  await connectDB();
  // La tienda solo muestra productos con stock (el admin ve todos)
  const query: Record<string, unknown> = withSoldOut ? {} : { stock: { $gt: 0 } };
  if (category) query.category = category;
  if (type) query.type = type;
  if (color) query["colors.name"] = new RegExp(`^${escapeRegExp(color)}$`, "i");
  if (q) query.name = new RegExp(escapeRegExp(q), "i");
  if (fresh) query.tag = { $in: ["new", "collection"] };
  const docs = await Product.find(query)
    .select(PUBLIC_FIELDS)
    .sort({ createdAt: -1 })
    .lean();
  return docs.map((p) => toPublic(p));
}

// Tallas en orden lógico: XS…XXL, luego números, luego el resto
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
function sizeRank(s: string) {
  const i = SIZE_ORDER.indexOf(s.toUpperCase());
  if (i >= 0) return i;
  const n = Number(s);
  return Number.isFinite(n) ? 100 + n : 10_000;
}
const bySize = (a: string, b: string) => sizeRank(a) - sizeRank(b) || a.localeCompare(b);
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Tallas con unidades disponibles (productos antiguos sin stock por talla: su lista de tallas)
const availableSizes = (p: PublicProduct) => (p.sizeStock.length ? p.sizeStock.filter((s) => s.qty > 0).map((s) => s.size) : p.size);

export type CollectionItem = { product: PublicProduct; color?: ProductColor };

export type CollectionData = {
  items: CollectionItem[]; // una tarjeta por color
  types: ProductType[]; // tipos de la categoría con productos
  subtypes: string[]; // estilos del tipo elegido
  colors: string[]; // colores de la paleta presentes
  sizes: string[];
  tags: Tag[];
};

// Página de colección (categoría, y opcionalmente tipo/estilo) con filtros y orden.
// ponytail: filtra y ordena en memoria tras una sola consulta; si una categoría supera ~1000 productos, pasar a consultas con paginación.
export async function getCollection(f: CollectionFilters): Promise<CollectionData> {
  await connectDB();
  const docs = await Product.find({ category: f.category, stock: { $gt: 0 } })
    .select(PUBLIC_FIELDS)
    .sort({ createdAt: -1 })
    .lean();
  const all = docs.map((p) => toPublic(p));

  const present = new Set(all.map((p) => p.type));
  const types = TYPES_BY_CATEGORY[f.category].filter((t) => present.has(t));

  // Opciones de filtro: de lo que hay en el tipo/estilo elegido (no desaparecen al marcar otro filtro)
  const inType = f.type ? all.filter((p) => p.type === f.type) : all;
  const subtypes: string[] = [];
  for (const p of inType) if (p.subtype && !subtypes.some((s) => same(s, p.subtype))) subtypes.push(p.subtype);
  subtypes.sort((a, b) => a.localeCompare(b, "es"));
  const base = f.sub ? inType.filter((p) => same(p.subtype, f.sub!)) : inType;

  const colorNames = new Set(base.flatMap((p) => p.colors.map((c) => c.name.toLowerCase())));
  const sizes = [...new Set(base.flatMap(availableSizes))].sort(bySize);
  const tagSet = new Set(base.map((p) => p.tag));

  let list = base;
  if (f.tag === "fresh") list = list.filter((p) => p.tag);
  else if (f.tag) list = list.filter((p) => p.tag === f.tag);
  if (f.size) list = list.filter((p) => availableSizes(p).some((s) => same(s, f.size!)));
  if (f.color) list = list.filter((p) => p.colors.some((c) => same(c.name, f.color!)));
  if (f.sort !== "new") {
    const dir = f.sort === "price-asc" ? 1 : -1;
    list = [...list].sort((a, b) => dir * (a.finalPrice - b.finalPrice));
  }

  // Una tarjeta por color (con su foto); con filtro de color, solo esa
  const items = list.flatMap((product): CollectionItem[] => {
    if (product.colors.length === 0) return [{ product }];
    const colors = f.color ? product.colors.filter((c) => same(c.name, f.color!)) : product.colors;
    return colors.map((color) => ({ product, color }));
  });

  return {
    items,
    types,
    subtypes,
    colors: PALETTE.filter((c) => colorNames.has(c.name.toLowerCase())).map((c) => c.name),
    sizes,
    tags: (["new", "collection"] as Tag[]).filter((t) => tagSet.has(t)),
  };
}

// Estilos ya usados (sugerencias del formulario del admin)
export async function getSubtypes(): Promise<string[]> {
  await connectDB();
  const list = (await Product.distinct("subtype")) as string[];
  return list.filter(Boolean).sort((a, b) => a.localeCompare(b, "es"));
}

// Carrusel de la portada: las más nuevas de una categoría, con stock.
// "new" = con etiqueta Nuevo / Nueva colección; "latest" = últimas subidas.
export async function getRailProducts({
  category,
  source,
  type,
}: {
  category: Category;
  source: "new" | "latest";
  type?: ProductType | "";
}): Promise<PublicProduct[]> {
  await connectDB();
  const query: Record<string, unknown> = { category, stock: { $gt: 0 } };
  if (type) query.type = type;
  if (source === "new") query.tag = { $in: ["new", "collection"] };
  const docs = await Product.find(query).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).limit(12).lean();
  return docs.map((p) => toPublic(p));
}

// Ofertas relámpago vigentes ahora y con stock (la vigencia se decide en el servidor)
export async function getFlashProducts(): Promise<PublicProduct[]> {
  await connectDB();
  const now = new Date();
  const docs = await Product.find({
    isOnSale: true,
    stock: { $gt: 0 },
    flashStartsAt: { $lte: now },
    flashEndsAt: { $gt: now },
  })
    .select(PUBLIC_FIELDS)
    .sort({ flashEndsAt: 1 }) // primero las que terminan antes
    .lean();
  return docs.map((p) => toPublic(p, now.getTime()));
}

// Un producto por id; null si el id no es válido o no existe.
// cache(): la metadata y la página comparten una sola consulta por petición.
export const getProduct = cache(async (id: string): Promise<PublicProduct | null> => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectDB();
  const doc = await Product.findById(id).select(PUBLIC_FIELDS).lean();
  return doc ? toPublic(doc) : null;
});

// Lo que tiene el menú de cada categoría: solo tipos de su lista y colores de la paleta
// que existen en algún producto de esa categoría (así ningún enlace lleva a una página vacía)
export type MenuFacets = Record<Category, { types: ProductType[]; colors: string[] }>;

export const getMenuFacets = cache(async (): Promise<MenuFacets> => {
  const facets = Object.fromEntries(
    Object.keys(TYPES_BY_CATEGORY).map((c) => [c, { types: [], colors: [] }])
  ) as unknown as MenuFacets;
  try {
    await connectDB();
    const docs = await Product.find({ stock: { $gt: 0 } }).select("category type colors.name").lean();
    for (const [category, list] of Object.entries(TYPES_BY_CATEGORY) as [Category, ProductType[]][]) {
      const mine = docs.filter((d) => d.category === category);
      const types = new Set(mine.map((d) => d.type));
      const colors = new Set(mine.flatMap((d) => (d.colors ?? []).map((c) => c.name.toLowerCase())));
      facets[category] = {
        types: list.filter((t) => types.has(t)),
        colors: PALETTE.filter((c) => colors.has(c.name.toLowerCase())).map((c) => c.name),
      };
    }
  } catch (err) {
    // Sin BD el menú muestra solo "Lo nuevo" y "Todos"; la página sigue funcionando
    console.error(err);
  }
  return facets;
});

// Buscador del celular: términos populares (los tipos con más prendas) y una foto por categoría
const SEARCH_TERMS: Partial<Record<ProductType, string>> = {
  tshirts: "Camiseta", shirts: "Camisa", pants: "Pantalón", jeans: "Jean", shorts: "Short", joggers: "Jogger",
  hoodies: "Buzo", jackets: "Chaqueta", dresses: "Vestido", skirts: "Falda",
};
export type SearchSuggestions = {
  terms: string[]; // chips de "Búsquedas populares"
  types: { type: ProductType; term: string; image?: string }[]; // tarjetas con foto (todas las categorías)
};

export const getSearchSuggestions = cache(async (): Promise<SearchSuggestions> => {
  try {
    await connectDB();
    const docs = await Product.find({ stock: { $gt: 0 }, type: { $nin: ["", null] } })
      .select("type images imageUrl colors.images")
      .sort({ createdAt: -1 })
      .lean();
    // Por tipo: cuántas prendas tiene y la foto de la más nueva
    const byType = new Map<ProductType, { count: number; image?: string }>();
    for (const d of docs) {
      const type = d.type as ProductType;
      const entry = byType.get(type) ?? { count: 0, image: d.images?.[0] || d.imageUrl || d.colors?.[0]?.images?.[0] || undefined };
      entry.count++;
      byType.set(type, entry);
    }
    // Solo tipos con término de búsqueda (el buscador busca por nombre)
    const types = [...byType.entries()]
      .filter(([t]) => SEARCH_TERMS[t])
      .sort((a, b) => b[1].count - a[1].count)
      .map(([type, e]) => ({ type, term: SEARCH_TERMS[type]!, image: e.image }));
    return { terms: types.slice(0, 6).map((t) => t.term), types: types.slice(0, 8) };
  } catch (err) {
    console.error(err);
    return { terms: [], types: [] };
  }
});

// ---- Solo admin (las páginas que lo usan llaman a requireAdmin) ----

// Producto completo para editar: incluye el costo (purchasePrice). Nunca usar en páginas públicas.
export type AdminProduct = PublicProduct & { purchasePrice: number; updatedAt: number };

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectDB();
  const doc = await Product.findById(id).lean();
  if (!doc) return null;
  return { ...toPublic(doc), purchasePrice: doc.purchasePrice ?? 0, updatedAt: doc.updatedAt.getTime() };
}

// Totales para la portada del panel
export async function getAdminStats() {
  await connectDB();
  const now = new Date();
  const [products, soldOut, flash, users] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ stock: { $lte: 0 } }),
    Product.countDocuments({ isOnSale: true, flashStartsAt: { $lte: now }, flashEndsAt: { $gt: now } }),
    User.countDocuments(),
  ]);
  return { products, soldOut, flash, users };
}
