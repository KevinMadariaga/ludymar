import { CartProvider } from "@/components/Cart";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ScrollTopButton } from "@/components/ScrollTopButton";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

// Marco de la tienda: barra superior, carrito, pie de página, WhatsApp y burbuja ↑ (el admin tiene el suyo)
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);

  return (
    <CartProvider customer={user ? { name: user.name } : null}>
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-10">{children}</main>
      <Footer />
      {settings.whatsapp && <WhatsAppButton phone={settings.whatsapp} />}
      <ScrollTopButton raised={Boolean(settings.whatsapp)} />
    </CartProvider>
  );
}
