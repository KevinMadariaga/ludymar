import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { AdminMobileBar } from "@/components/AdminMobileBar";
import { AdminNav } from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";

// Contenido de la barra lateral: marca, opciones y cuenta
function Sidebar({ name }: { name: string }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/admin" className="px-3 pt-2">
        <span className="block text-xl font-black uppercase tracking-[0.2em]">LudyMar</span>
        <span className="text-xs text-stone-500">Panel de administración</span>
      </Link>
      <AdminNav />
      <div className="mt-auto flex flex-col gap-1 border-t border-stone-200 pt-4">
        <Link href="/pos" className="rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100">
          Punto de venta
        </Link>
        <Link href="/" className="rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100">
          Ver tienda ↗
        </Link>
        <p className="truncate px-3 pt-2 text-xs text-stone-500">{name}</p>
        <form action={logout}>
          <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-stone-600 hover:bg-stone-100">
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

// Marco del panel, sin la barra ni el carrito de la tienda. Ojo: el layout no se vuelve a
// ejecutar al navegar entre páginas del admin, por eso cada página también llama a requireAdmin().
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const sidebar = <Sidebar name={admin.name} />;

  return (
    <div className="flex-1 lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto border-r border-stone-200 bg-white lg:block">{sidebar}</aside>
      <AdminMobileBar>{sidebar}</AdminMobileBar>
      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
