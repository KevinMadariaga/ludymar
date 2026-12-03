import type { Metadata } from "next";
import { FlashSaleAdmin, type FlashRowData } from "@/components/FlashSaleAdmin";
import { requireAdmin } from "@/lib/auth";
import { getProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Ofertas relámpago | Panel LudyMar" };
export const dynamic = "force-dynamic";

export default async function AdminFlashSales() {
  await requireAdmin();
  const products = await getProducts({ withSoldOut: true });
  const now = Date.now();

  const rows: (FlashRowData & { isOnSale: boolean })[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    image: p.images[0],
    stock: p.stock,
    isOnSale: p.isOnSale,
    discountPercentage: p.discountPercentage,
    flashStartsAt: p.flashStartsAt,
    flashEndsAt: p.flashEndsAt,
  }));
  // Vigentes y programadas = tiene fechas y aún no termina
  const isOpen = (r: (typeof rows)[number]) => r.isOnSale && r.flashEndsAt !== null && now < r.flashEndsAt;
  const active = rows.filter(isOpen).sort((a, b) => a.flashEndsAt! - b.flashEndsAt!);
  const ended = rows.filter((r) => r.flashEndsAt !== null && !isOpen(r));
  const candidates = rows.filter((r) => !isOpen(r));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Ofertas relámpago</h1>
        <p className="text-sm text-stone-600">
          Aparecen en el carrusel de la portada y el descuento se quita solo al terminar.
        </p>
      </div>
      <FlashSaleAdmin active={active} ended={ended} candidates={candidates} now={now} />
    </div>
  );
}
