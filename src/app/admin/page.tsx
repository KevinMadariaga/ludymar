import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { money } from "@/lib/format";
import { storeDay } from "@/lib/dates";
import { countOrdersByStatus } from "@/lib/orders";
import { listSales } from "@/lib/pos";
import { getAdminStats, getProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Panel | LudyMar" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  await requireAdmin();
  const [stats, products, orders, sales] = await Promise.all([getAdminStats(), getProducts({ withSoldOut: true }), countOrdersByStatus(), listSales(storeDay())]);
  const latest = products.slice(0, 5);

  const cards = [
    { label: "Productos", value: stats.products, href: "/admin/productos" },
    { label: "Agotados", value: stats.soldOut, href: "/admin/productos", warn: stats.soldOut > 0 },
    { label: "Ofertas activas", value: stats.flash, href: "/admin/ofertas" },
    { label: "Usuarios", value: stats.users, href: "/admin/usuarios" },
  ];

  const salesToday = sales.reduce((t, s) => t + s.total, 0);
  const pending = orders.pending ?? 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold sm:text-2xl">Resumen</h1>
        <Link href="/admin/productos/nuevo" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Nuevo producto
        </Link>
      </div>

      {/* Lo del día arriba y grande; el inventario abajo en tarjetas iguales */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            href="/pos/resumen"
            className="flex min-w-0 flex-col justify-between gap-4 rounded-xl bg-stone-900 p-5 text-white transition-transform duration-150 ease-out active:scale-[0.99]"
          >
            <p className="text-sm text-stone-300">Ventas de hoy · tienda física</p>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{money.format(salesToday)}</p>
              <span className="text-sm text-stone-300">
                {sales.length} {sales.length === 1 ? "venta" : "ventas"} · Ver resumen →
              </span>
            </div>
          </Link>
          <Link
            href="/admin/pedidos?status=pending"
            className={`flex flex-col justify-between gap-4 rounded-xl border p-5 transition-colors ${
              pending > 0 ? "border-amber-300 bg-amber-50 hover:border-amber-400" : "border-stone-200 bg-white hover:border-stone-400"
            }`}
          >
            <p className={`text-sm ${pending > 0 ? "text-amber-900" : "text-stone-500"}`}>Pedidos web pendientes</p>
            <div className="flex items-end justify-between gap-2">
              <p className={`text-3xl font-bold tabular-nums sm:text-4xl ${pending > 0 ? "text-amber-950" : ""}`}>{pending}</p>
              <span className={`text-sm ${pending > 0 ? "text-amber-900" : "text-stone-500"}`}>{pending > 0 ? "Por revisar →" : "Al día"}</span>
            </div>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c) => (
            <Link key={c.label} href={c.href} className="rounded-xl border border-stone-200 bg-white p-4 hover:border-stone-400">
              <p className="text-sm text-stone-500">{c.label}</p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${c.warn ? "text-red-600" : ""}`}>{c.value}</p>
            </Link>
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Últimos productos</h2>
          <Link href="/admin/productos" className="text-sm text-stone-600 underline underline-offset-2">
            Ver todos
          </Link>
        </div>
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {latest.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/productos/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.images[0] ? <img src={p.images[0]} alt="" className="size-12 rounded-lg object-cover" /> : <div className="size-12 rounded-lg bg-stone-100" />}
                <span className="flex-1 truncate font-medium">{p.name}</span>
                <span className="text-sm tabular-nums text-stone-600">{money.format(p.finalPrice)}</span>
              </Link>
            </li>
          ))}
          {latest.length === 0 && <li className="px-4 py-8 text-center text-stone-500">Todavía no hay productos.</li>}
        </ul>
      </section>
    </div>
  );
}
