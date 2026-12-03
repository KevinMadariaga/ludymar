import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { money } from "@/lib/format";
import { ORDER_STATUSES, STATUS_TONE, TIMELINE, isOrderStatus } from "@/lib/orderStatus";
import { countOrdersByStatus, listOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "Pedidos | LudyMar" };
export const dynamic = "force-dynamic";

const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = isOrderStatus(raw) ? raw : undefined;
  const [orders, counts] = await Promise.all([listOrders(status), countOrdersByStatus()]);
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const tabs = [{ key: undefined, label: "Todos", n: total }, ...Object.entries(ORDER_STATUSES).map(([key, label]) => ({ key, label, n: counts[key as keyof typeof counts] ?? 0 }))];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Pedidos</h1>
        <p className="text-sm text-stone-500">
          {total} {total === 1 ? "pedido" : "pedidos"} web{(counts.pending ?? 0) > 0 && <span className="text-amber-700"> · {counts.pending} pendientes por revisar</span>}
        </p>
      </div>

      <nav aria-label="Filtrar por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {tabs.map((t) => {
          const active = t.key === status;
          return (
            <Link
              key={t.label}
              href={t.key ? `/admin/pedidos?status=${t.key}` : "/admin/pedidos"}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${active ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:border-stone-500"}`}
            >
              {t.label} <span className="tabular-nums opacity-70">{t.n}</span>
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">No hay pedidos {status ? "en este estado" : "todavía"}.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {orders.map((o) => {
            const units = o.items.reduce((n, i) => n + i.qty, 0);
            const step = TIMELINE.indexOf(o.status); // -1 si está cancelado
            return (
              <li key={o.number}>
                <Link
                  href={`/admin/pedidos/${o.number}`}
                  className={`flex h-full flex-col overflow-hidden rounded-xl border bg-white transition-colors hover:border-stone-500 ${
                    o.status === "pending" ? "border-amber-300" : "border-stone-200"
                  } ${o.status === "cancelled" ? "opacity-60" : ""}`}
                >
                  <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-stone-100">
                    {o.items[0]?.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={o.items[0].image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold">{o.number}</span>
                    {units > 1 && (
                      <span className="absolute right-2 top-2 rounded-full bg-stone-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">{units} prendas</span>
                    )}
                    <span className={`absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_TONE[o.status]}`}>
                      {ORDER_STATUSES[o.status]}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <p className="truncate font-semibold">{o.customer.name}</p>
                    <p className="text-lg font-bold leading-none tabular-nums">{money.format(o.total)}</p>
                    <p className="truncate text-xs text-stone-500">
                      {o.customer.city || "Sin ciudad"} · {shortDate.format(o.createdAt)}
                    </p>
                    {/* Avance: un segmento por paso de la línea de tiempo */}
                    {step >= 0 && (
                      <div className="mt-auto flex gap-1 pt-1" aria-label={`Paso ${step + 1} de ${TIMELINE.length}`}>
                        {TIMELINE.map((t, i) => (
                          <span key={t} className={`h-1.5 flex-1 rounded-full ${i <= step ? (o.status === "delivered" ? "bg-green-600" : "bg-stone-900") : "bg-stone-200"}`} />
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
