import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { formatStoreDate } from "@/lib/dates";
import { getProduct } from "@/lib/products";

// Precio, stock y vigencia de la oferta siempre frescos desde la BD
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ color?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product ? `${product.name} | LudyMar` : "Producto no encontrado | LudyMar" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ id }, { color }] = await Promise.all([params, searchParams]);
  const product = await getProduct(id);
  if (!product) notFound();

  // flashEndsAt es exclusivo: el último día de la oferta es el instante anterior
  const flashEndsLabel = product.isFlash && product.flashEndsAt ? formatStoreDate(new Date(product.flashEndsAt - 1)) : null;

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/">Volver al catálogo</BackLink>
      <ProductDetail product={product} initialColor={color} flashEndsLabel={flashEndsLabel} />
    </div>
  );
}
