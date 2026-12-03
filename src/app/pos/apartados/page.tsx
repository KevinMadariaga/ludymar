import Link from "next/link";
import { PosRegister } from "@/components/PosRegister";
import { DueLabel, PosTabs } from "@/components/PosThumbs";
import { requirePos } from "@/lib/auth";
import { getProducts } from "@/lib/products";
import { startOfStoreDay, storeDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { countOpen, listLayaways } from "@/lib/pos";

export const dynamic = "force-dynamic";

const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

const STATUS = { active: "Activos", delivered: "Entregados", credit: "Saldo a favor" } as const;

export default async function PosLayaways({ searchParams }: { searchParams: Promise<{ estado?: string; crear?: string }> }) {
  await requirePos();
  const sp = await searchParams;
  // ?crear=1: elegir prendas y registrar un apartado nuevo
  if (sp.crear) return <PosRegister products={await getProducts()} today={storeDay()} mode="layaway" />;
  const raw = sp.estado;
  const status = raw === "delivered" || raw === "credit" ? raw : "active";
  const [list, open] = await Promise.all([listLayaways(status), countOpen()]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Apartados</h1>
          <p className="text-sm text-stone-500">
            {open.layaways} activos{open.overdue > 0 && <span className="text-red-700"> · {open.overdue} vencidos</span>}
          </p>
        </div>
        <Link href="/pos/apartados?crear=1" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Nuevo apartado
        </Link>
      </div>
      <PosTabs base="/pos/apartados" active={status} tabs={Object.entries(STATUS).map(([key, label]) => ({ key, label, n: key === "active" ? open.layaways : undefined }))} />

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">
          {status === "active" ? 'No hay apartados activos. Usa "+ Nuevo apartado".' : "No hay apartados aquí."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((l) => {
            const units = l.items.reduce((n, i) => n + i.qty, 0);
            const overdue = l.status === "active" && l.daysLeft < 0;
            return (
              <li key={l.number}>
                <Link
                  href={`/pos/apartados/${l.number}`}
                  className={`flex h-full flex-col overflow-hidden rounded-xl border bg-white hover:border-stone-500 ${overdue ? "border-red-400" : "border-stone-200"}`}
                >
                  <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-stone-100">
                    {l.items[0]?.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.items[0].image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold">{l.number}</span>
                    {units > 1 && <span className="absolute right-2 top-2 rounded-full bg-stone-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">{units} prendas</span>}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <p className="truncate font-semibold">{l.customer.name}</p>
                    {l.status === "active" && (
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-stone-500">Saldo restante</p>
                        <p className={`text-lg font-bold leading-tight tabular-nums ${l.balance > 0 ? "text-red-600" : "text-green-700"}`}>
                          {l.balance > 0 ? money.format(l.balance) : "Pagado"}
                        </p>
                      </div>
                    )}
                    {l.status === "credit" && (
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-stone-500">Saldo a favor</p>
                        <p className="text-lg font-bold leading-tight tabular-nums text-violet-700">{money.format(l.creditLeft)}</p>
                      </div>
                    )}
                    {l.status === "delivered" && <p className="text-lg font-bold leading-tight text-green-700">Entregado</p>}
                    {l.status === "active" && (
                      <div className="mt-auto flex flex-col gap-1.5 border-t border-stone-100 pt-2">
                        <span className="whitespace-nowrap text-xs text-stone-500">Hasta el {shortDate.format(startOfStoreDay(l.dueDay))}</span>
                        <DueLabel l={l} block />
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
