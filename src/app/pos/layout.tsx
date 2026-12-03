import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { AdminMobileBar } from "@/components/AdminMobileBar";
import { PosNav } from "@/components/AdminNav";
import { requirePos } from "@/lib/auth";

export const metadata: Metadata = { title: "Punto de venta | LudyMar" };

function Sidebar({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4 print:hidden">
      <Link href="/pos" className="px-3 pt-2">
        <span className="block text-xl font-black uppercase tracking-[0.2em]">LudyMar</span>
        <span className="text-xs text-stone-500">Punto de venta</span>
      </Link>
      <PosNav />
      <div className="mt-auto flex flex-col gap-1 border-t border-stone-200 pt-4">
        {isAdmin && (
          <Link href="/admin" className="rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100">
            Ir al panel admin
          </Link>
        )}
        <p className="truncate px-3 pt-2 text-xs text-stone-500">Vendedor: {name}</p>
        <form action={logout}>
          <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-stone-600 hover:bg-stone-100">
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

// Marco del punto de venta (vendedor o admin). Cada página también llama a requirePos().
export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePos();
  const sidebar = <Sidebar name={user.name} isAdmin={user.role === "admin"} />;

  return (
    <div className="flex-1 lg:pl-60 print:pl-0">
      <aside className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto border-r border-stone-200 bg-white lg:block print:hidden">{sidebar}</aside>
      <div className="print:hidden">
        <AdminMobileBar title="Ventas">{sidebar}</AdminMobileBar>
      </div>
      <main className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:p-0">{children}</main>
    </div>
  );
}
