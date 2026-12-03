import Link from "next/link";
import { requirePos } from "@/lib/auth";
import { DayNav } from "@/components/DayNav";
import { isYmd, startOfStoreDay, storeDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { applyExchanges, listExchanges, listSales } from "@/lib/pos";
import { PAYMENT_METHODS } from "@/lib/posConfig";

export const dynamic = "force-dynamic";

const time = new Intl.DateTimeFormat("es-CO", { timeStyle: "short", timeZone: "America/Bogota" });

// Ventas de un día (?dia=AAAA-MM-DD), con flechas para moverse entre días
export default async function PosSales({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  await requirePos();
  const today = storeDay();
  const raw = (await searchParams).dia;
  const day = raw && isYmd(raw) && raw <= today ? raw : today;
  const sales = await listSales(day);
  // Cambios de las ventas de este día (pudieron hacerse otro día): la venta se muestra con la prenda nueva
  const ofSales = sales.length ? await listExchanges({ origin: sales.map((s) => s.number) }) : [];

  return (
    <div className="flex flex-col gap-5">
      <DayNav title="Ventas" base="/pos/ventas" day={day} today={today} />
      {sales.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">No hay ventas este día.</p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {sales.map((s) => {
            const ex = ofSales.filter((e) => e.origin.number === s.number);
            const items = applyExchanges(s.items, ex);
            const first = items[0];
            const units = items.reduce((n, i) => n + i.qty, 0);
            const changed = ex.length > 0;
            const total = s.total + ex.reduce((t, e) => t + e.difference, 0); // valor con las prendas nuevas
            return (
              <li key={s.number}>
                <Link href={`/pos/ventas/${s.number}`} className="flex items-center gap-3 px-3 py-3 hover:bg-stone-50 sm:px-4">
                  <div className="relative h-20 w-15 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {first?.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={first.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    {items.length > 1 && <span className="absolute bottom-1 right-1 rounded-full bg-stone-900/80 px-1.5 text-[10px] font-semibold text-white">+{items.length - 1}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      {s.number}
                      {changed && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Cambio</span>}
                      {s.delivery.enabled && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-900">Domicilio</span>}
                      {s.discount.amount > 0 && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">Descuento</span>}
                    </p>
                    <p className="truncate text-sm">
                      {first?.name}
                      {first && (first.color || first.size) && <span className="text-stone-500"> · {[first.color, first.size && `T. ${first.size}`].filter(Boolean).join(" ")}</span>}
                    </p>
                    <p className="truncate text-xs text-stone-500">
                      {s.soldAt === startOfStoreDay(s.day).getTime() ? "Registrada con fecha" : time.format(s.soldAt)} · {units} {units === 1 ? "prenda" : "prendas"} · {PAYMENT_METHODS[s.method]}
                      {s.customer.name && ` · ${s.customer.name}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums">{money.format(total)}</p>
                    {changed && total !== s.total && <p className="text-xs text-stone-500 line-through tabular-nums">{money.format(s.total)}</p>}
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
