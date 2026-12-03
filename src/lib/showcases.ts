import "server-only";
import { connectDB } from "@/lib/db";
import { getProduct } from "@/lib/products";
import { Showcase, type ShowcaseDoc } from "@/models/Showcase";

export type ShowcaseSettings = {
  id: string;
  slug: string;
  title: string;
  seconds: number;
  transition: "zoom" | "fade";
  orientation: "horizontal" | "vertical";
  showPrice: boolean;
  active: boolean;
};

export type ShowcaseAdmin = ShowcaseSettings & { items: { product: string; color: string }[]; updatedAt: number };

// Lo que recibe el televisor: solo datos públicos (nunca el costo)
export type ShowcaseSlide = { key: string; name: string; color: string; price: number; salePrice: number; images: string[] };

function settings(s: ShowcaseDoc & { _id: unknown }): ShowcaseSettings {
  return {
    id: String(s._id),
    slug: s.slug,
    title: s.title,
    seconds: s.seconds,
    transition: s.transition === "fade" ? "fade" : "zoom",
    orientation: s.orientation === "vertical" ? "vertical" : "horizontal",
    showPrice: s.showPrice,
    active: s.active,
  };
}

const toAdmin = (s: ShowcaseDoc & { _id: unknown; updatedAt?: Date }): ShowcaseAdmin => ({
  ...settings(s),
  items: s.items.map((i) => ({ product: String(i.product), color: i.color ?? "" })),
  updatedAt: s.updatedAt?.getTime() ?? 0,
});

export async function listShowcases(): Promise<ShowcaseAdmin[]> {
  await connectDB();
  const docs = await Showcase.find().sort({ updatedAt: -1 }).lean();
  return docs.map(toAdmin);
}

export async function getShowcaseAdmin(id: string): Promise<ShowcaseAdmin | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  await connectDB();
  const doc = await Showcase.findById(id).lean();
  return doc ? toAdmin(doc) : null;
}

// Catálogo público: las prendas agotadas o borradas se saltan solas; precios en vivo
export async function getShowcase(slug: string): Promise<{ settings: ShowcaseSettings; slides: ShowcaseSlide[] } | null> {
  if (!/^[a-z0-9]{6,16}$/.test(slug)) return null;
  await connectDB();
  const doc = await Showcase.findOne({ slug }).lean();
  if (!doc) return null;
  const products = await Promise.all(doc.items.map((i) => getProduct(String(i.product))));
  const slides: ShowcaseSlide[] = [];
  doc.items.forEach((item, n) => {
    const p = products[n];
    if (!p || p.stock <= 0) return;
    const color = p.colors.find((c) => c.name === item.color) ?? p.colors[0];
    const images = (color?.images.length ? color.images : p.images).slice(0, 4);
    if (images.length === 0) return;
    slides.push({ key: `${p.id}-${n}`, name: p.name, color: color?.name ?? "", price: p.finalPrice, salePrice: p.salePrice, images });
  });
  return { settings: settings(doc), slides };
}
