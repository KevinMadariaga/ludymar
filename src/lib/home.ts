import "server-only";
import { connectDB } from "@/lib/db";
import { getRailProducts, type PublicProduct } from "@/lib/products";
import { isCategory, type Category, type ProductType } from "@/lib/categories";
import { HomeSection } from "@/models/HomeSection";

export type HeroBlock = {
  id: string;
  kind: "hero";
  updatedAt: number;
  eyebrow: string;
  title: string;
  image: string;
  imageMobile: string;
};

export type RailTab = { category: Category; products: PublicProduct[] };

export type RailBlock = {
  id: string;
  kind: "products";
  updatedAt: number;
  eyebrow: string;
  title: string;
  source: "new" | "latest";
  type: ProductType | "";
  categories: Category[];
  tabs: RailTab[]; // una por categoría marcada (puede venir sin productos)
};

export type HomeBlock = HeroBlock | RailBlock;

// Secciones de la portada en orden, con los productos de cada pestaña.
// La tienda oculta lo vacío; el admin lo usa igual para la vista previa.
export async function getHomeSections(): Promise<HomeBlock[]> {
  await connectDB();
  const docs = await HomeSection.find().sort({ order: 1, createdAt: 1 }).lean();
  return Promise.all(
    docs.map(async (d): Promise<HomeBlock> => {
      const base = {
        id: String(d._id),
        updatedAt: d.updatedAt?.getTime() ?? 0,
        eyebrow: d.eyebrow ?? "",
        title: d.title ?? "",
      };
      if (d.kind === "hero") {
        return { ...base, kind: "hero", image: d.image ?? "", imageMobile: d.imageMobile ?? "" };
      }
      const categories = (d.categories ?? []).filter(isCategory);
      const source = d.source === "latest" ? "latest" : "new";
      const type = (d.type ?? "") as ProductType | "";
      const tabs = await Promise.all(
        categories.map(async (category) => ({ category, products: await getRailProducts({ category, source, type }) }))
      );
      return { ...base, kind: "products", source, type, categories, tabs };
    })
  );
}
