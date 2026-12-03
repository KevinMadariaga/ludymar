// Categorías válidas (clave en inglés para BD/URL) y su etiqueta visible en español.
// Archivo sin dependencias de servidor: se puede importar desde componentes cliente.
export const CATEGORIES = {
  men: "Hombre",
  women: "Mujer",
  boy: "Niño",
  girl: "Niña",
} as const;

export type Category = keyof typeof CATEGORIES;

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && Object.hasOwn(CATEGORIES, value);
}

// Tipos de prenda (la misma lista para todas las categorías)
export const PRODUCT_TYPES = {
  tshirts: "Camisetas",
  shirts: "Camisas",
  pants: "Pantalones",
  jeans: "Jeans",
  shorts: "Shorts",
  joggers: "Joggers",
  hoodies: "Buzos y hoodies",
  jackets: "Chaquetas",
  dresses: "Vestidos",
  skirts: "Faldas",
  underwear: "Ropa interior y medias",
  accessories: "Accesorios",
} as const;

export type ProductType = keyof typeof PRODUCT_TYPES;

export function isProductType(value: unknown): value is ProductType {
  return typeof value === "string" && Object.hasOwn(PRODUCT_TYPES, value);
}

// Tipos de prenda de cada categoría (orden del menú). Vestidos y faldas solo para mujer y niña.
const COMMON: ProductType[] = ["tshirts", "shirts", "pants", "jeans", "shorts", "joggers", "hoodies", "jackets"];
export const TYPES_BY_CATEGORY: Record<Category, ProductType[]> = {
  men: [...COMMON, "underwear", "accessories"],
  women: [...COMMON, "dresses", "skirts", "underwear", "accessories"],
  boy: [...COMMON, "underwear", "accessories"],
  girl: [...COMMON, "dresses", "skirts", "underwear", "accessories"],
};

// Etiqueta que el admin pone a mano sobre la foto ("" = sin etiqueta)
export const TAGS = {
  new: "Nuevo",
  collection: "Nueva colección",
} as const;

export type Tag = keyof typeof TAGS;

// Enlace del catálogo con filtros (?category=&type=&color=&new=1)
export function catalogHref(category: Category, extra: Record<string, string> = {}) {
  return `/?${new URLSearchParams({ category, ...extra })}`;
}
