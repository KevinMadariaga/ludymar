import type { Metadata } from "next";
import Link from "next/link";
import { HomeSectionsAdmin } from "@/components/HomeSectionsAdmin";
import { requireAdmin } from "@/lib/auth";
import { getHomeSections } from "@/lib/home";

export const metadata: Metadata = { title: "Portada | Panel LudyMar" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  await requireAdmin();
  const sections = await getHomeSections();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Portada</h1>
          <p className="text-sm text-stone-600">
            Secciones de la pantalla principal, en este orden. Debajo van siempre todos los productos.
          </p>
        </div>
        <Link href="/" target="_blank" className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium hover:border-stone-500">
          Ver en tienda ↗
        </Link>
      </div>
      <HomeSectionsAdmin sections={sections} />
    </div>
  );
}
