import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { toggleShowcase } from "@/app/actions/showcases";
import { BackLink } from "@/components/BackLink";
import { CopyLink, DeleteShowcase, ShowcaseEditor, type PickProduct } from "@/components/ShowcaseEditor";
import { requireAdmin } from "@/lib/auth";
import { getProducts } from "@/lib/products";
import { getShowcaseAdmin } from "@/lib/showcases";

export const metadata: Metadata = { title: "Editar catálogo | Panel LudyMar" };
export const dynamic = "force-dynamic";

export default async function EditShowcase({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [s, all] = await Promise.all([getShowcaseAdmin(id), getProducts({ withSoldOut: true })]);
  if (!s) notFound();
  // Solo lo necesario para elegir (datos públicos: nunca el costo)
  const products: PickProduct[] = all.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.finalPrice,
    stock: p.stock,
    image: p.colors[0]?.images[0] ?? p.images[0] ?? "",
    colors: p.colors.map((c) => ({ name: c.name, image: c.images[0] ?? "" })),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <BackLink href="/admin/catalogos">Catálogos</BackLink>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
            {s.title}
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.active ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-700"}`}>
              {s.active ? "Activo" : "Pausado"}
            </span>
          </h1>
          <p className="text-sm text-stone-500">Link: /catalogo/{s.slug}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/catalogo/${s.slug}`} target="_blank" rel="noopener" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
            Ver en pantalla ↗
          </a>
          <CopyLink slug={s.slug} />
          <form action={toggleShowcase}>
            <input type="hidden" name="id" value={s.id} />
            <button type="submit" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500">
              {s.active ? "Pausar link" : "Activar link"}
            </button>
          </form>
          <DeleteShowcase id={s.id} />
        </div>
      </div>
      <ShowcaseEditor showcase={s} products={products} />
    </div>
  );
}
