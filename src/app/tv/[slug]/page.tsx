import type { Metadata } from "next";
import { ShowcasePlayer } from "@/components/ShowcasePlayer";
import { getShowcase } from "@/lib/showcases";

export const dynamic = "force-dynamic";
// El link es privado: que no aparezca en buscadores
export const metadata: Metadata = { title: "Catálogo | LudyMar", robots: { index: false, follow: false } };

// Catálogo para televisor: pantalla completa, sin menú ni carrito
export default async function ShowcasePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getShowcase(slug);
  if (!data || !data.settings.active) {
    return (
      <main className="fixed inset-0 flex flex-col items-center justify-center gap-2 bg-black p-8 text-center text-white">
        <p className="text-sm uppercase tracking-[0.3em] text-white/60">LudyMar</p>
        <p className="text-2xl font-semibold">Este catálogo no está disponible.</p>
      </main>
    );
  }
  const { settings, slides } = data;
  return (
    <ShowcasePlayer
      title={settings.title}
      slides={slides}
      seconds={settings.seconds}
      transition={settings.transition}
      orientation={settings.orientation}
      showPrice={settings.showPrice}
    />
  );
}
