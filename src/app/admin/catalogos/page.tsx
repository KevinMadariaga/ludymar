import type { Metadata } from "next";
import Link from "next/link";
import { createShowcase, toggleShowcase } from "@/app/actions/showcases";
import { CopyLink } from "@/components/ShowcaseEditor";
import { requireAdmin } from "@/lib/auth";
import { getProducts } from "@/lib/products";
import { listShowcases } from "@/lib/showcases";

export const metadata: Metadata = { title: "Catálogos | Panel LudyMar" };
export const dynamic = "force-dynamic";

// Catálogos animados para el televisor: cada uno tiene su link
export default async function AdminShowcases({ searchParams }: { searchParams: Promise<{ eliminado?: string }> }) {
  await requireAdmin();
  const [list, products, sp] = await Promise.all([listShowcases(), getProducts({ withSoldOut: true }), searchParams]);
  const cover = new Map(products.map((p) => [p.id, p]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Catálogos para TV</h1>
          <p className="text-sm text-stone-500">Arma una lista de prendas y abre su link en el televisor de la tienda.</p>
        </div>
        <form action={createShowcase}>
          <button type="submit" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
            + Nuevo catálogo
          </button>
        </form>
      </div>
      {sp.eliminado && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Catálogo eliminado.
        </p>
      )}

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">Todavía no hay catálogos.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const photos = s.items
              .map((i) => {
                const p = cover.get(i.product);
                return p?.colors.find((c) => c.name === i.color)?.images[0] ?? p?.images[0];
              })
              .filter(Boolean)
              .slice(0, 4) as string[];
            return (
              <li key={s.id} className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
                <Link href={`/admin/catalogos/${s.id}`} className="grid aspect-[16/9] grid-cols-4 gap-0.5 overflow-hidden bg-stone-100">
                  {photos.map((src, n) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={n} src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ))}
                </Link>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.title}</p>
                      <p className="text-xs text-stone-500">
                        {s.items.length} {s.items.length === 1 ? "prenda" : "prendas"} · {s.orientation === "vertical" ? "Vertical" : "Horizontal"} · {s.seconds} s
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.active ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-700"}`}>
                      {s.active ? "Activo" : "Pausado"}
                    </span>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link href={`/admin/catalogos/${s.id}`} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
                      Editar
                    </Link>
                    <CopyLink slug={s.slug} />
                    <form action={toggleShowcase}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:border-stone-500">
                        {s.active ? "Pausar" : "Activar"}
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
