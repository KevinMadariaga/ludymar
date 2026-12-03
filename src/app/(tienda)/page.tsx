import { CollectionView } from "@/components/CollectionView";
import { FlashCarousel } from "@/components/FlashCarousel";
import { HeroBanner } from "@/components/HeroBanner";
import { ProductCard } from "@/components/ProductCard";
import { ProductRail } from "@/components/ProductRail";
import { CATEGORIES, PRODUCT_TYPES, isCategory, isProductType } from "@/lib/categories";
import { parseCollection } from "@/lib/collection";
import { getHomeSections, type HomeBlock } from "@/lib/home";
import { getCollection, getFlashProducts, getProducts, type PublicProduct } from "@/lib/products";

// Catálogo siempre fresco desde la BD
export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;

// Lo que la tienda muestra de una sección: nada si no tiene foto o productos
function visible(block: HomeBlock) {
  return block.kind === "hero" ? Boolean(block.image) : block.tabs.some((t) => t.products.length > 0);
}

function Section({ block, first }: { block: HomeBlock; first: boolean }) {
  if (block.kind === "hero") {
    // La primera imagen va pegada al header (anula el padding superior de <main>)
    return (
      <div className={first ? "-mt-6 lg:-mt-10" : ""}>
        <HeroBanner {...block} bleed />
      </div>
    );
  }
  return <ProductRail eyebrow={block.eyebrow} title={block.title} tabs={block.tabs.filter((t) => t.products.length > 0)} />;
}

function Grid({ products, empty }: { products: PublicProduct[]; empty: string }) {
  return products.length === 0 ? (
    <p className="py-16 text-center text-stone-500">{empty}</p>
  ) : (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Search> }) {
  // Un parámetro repetido (?color=a&color=b) llega como lista: se usa el primero
  const params = Object.fromEntries(
    Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
  ) as Record<string, string | undefined>;

  // Colección (categoría, sin búsqueda): pestañas, filtros y tarjetas por color
  const collection = params.q?.trim() ? null : parseCollection(params);
  if (collection) return <CollectionView f={collection} data={await getCollection(collection)} />;

  const category = isCategory(params.category) ? params.category : undefined;
  const type = isProductType(params.type) ? params.type : undefined;
  const color = params.color?.trim() || undefined;
  const q = params.q?.trim() || undefined;
  const fresh = params.new === "1";
  const isHome = !category && !type && !color && !q && !fresh;

  const [products, flash, sections] = await Promise.all([
    getProducts({ category, type, color, q, fresh }),
    q ? Promise.resolve([]) : getFlashProducts(),
    isHome ? getHomeSections() : Promise.resolve([]),
  ]);

  // Con filtro o búsqueda: catálogo en cuadrícula, p. ej. "Hombre · Shorts · Negro"
  if (!isHome) {
    const title = q
      ? `Resultados para "${q}"`
      : [category && CATEGORIES[category], fresh && "Lo nuevo", type && PRODUCT_TYPES[type], color].filter(Boolean).join(" · ");
    return (
      <div className="flex flex-col gap-10">
        {flash.length > 0 && (
          <>
            <FlashCarousel products={flash} />
            <hr className="border-stone-200" />
          </>
        )}
        <section className="flex flex-col gap-6">
          <h1 className="text-center text-lg font-bold uppercase tracking-widest sm:text-2xl">{title}</h1>
          <Grid products={products} empty={q ? "No encontramos prendas con ese nombre." : "No hay productos aquí todavía."} />
        </section>
      </div>
    );
  }

  // Portada: secciones de /admin/inicio; las ofertas relámpago van debajo de la primera imagen
  const blocks = sections.filter(visible);
  const heroIndex = blocks.findIndex((b) => b.kind === "hero");
  const flashAt = heroIndex === 0 ? 1 : 0;
  const flashBlock = flash.length > 0 && (
    <div key="flash" className="flex flex-col gap-12">
      <FlashCarousel products={flash} />
      <hr className="border-stone-200" />
    </div>
  );

  return (
    <div className="flex flex-col gap-12">
      <h1 className="sr-only">LudyMar</h1>
      {flashAt === 0 && flashBlock}
      {blocks.map((b, i) => [
        <Section key={b.id} block={b} first={i === 0 && flashAt === 1} />,
        i === 0 && flashAt === 1 && flashBlock,
      ])}
      <hr className="border-stone-200" />
      <section aria-labelledby="all-title" className="flex flex-col gap-6">
        <h2 id="all-title" className="text-center text-lg font-bold uppercase tracking-widest sm:text-2xl">
          Todos los productos
        </h2>
        <Grid products={products} empty="No hay productos aquí todavía." />
      </section>
    </div>
  );
}
