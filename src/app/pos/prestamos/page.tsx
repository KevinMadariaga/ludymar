import Link from "next/link";
import { PosRegister } from "@/components/PosRegister";
import { LoanActions } from "@/components/LoanActions";
import { PosTabs } from "@/components/PosThumbs";
import { requirePos } from "@/lib/auth";
import { getProducts } from "@/lib/products";
import { startOfStoreDay, storeDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { countOpen, listLoans } from "@/lib/pos";

export const dynamic = "force-dynamic";

const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

const STATUS = { lent: "Prestados", returned: "Devueltos", sold: "Vendidos" } as const;

// Prendas prestadas: prestado (fuera del stock) → devuelto (vuelve) o vendido (venta)
export default async function PosLoans({ searchParams }: { searchParams: Promise<{ estado?: string; crear?: string; nuevo?: string }> }) {
  await requirePos();
  const sp = await searchParams;
  // ?crear=1: elegir prendas y registrar un préstamo nuevo
  if (sp.crear) return <PosRegister products={await getProducts()} today={storeDay()} mode="loan" />;
  const status = sp.estado === "returned" || sp.estado === "sold" ? sp.estado : "lent";
  const [list, open] = await Promise.all([listLoans(status), countOpen()]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Préstamos</h1>
          <p className="text-sm text-stone-500">{open.loans} prestados ahora</p>
        </div>
        <Link href="/pos/prestamos?crear=1" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
          + Nuevo préstamo
        </Link>
      </div>
      {sp.nuevo && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Préstamo {sp.nuevo.slice(0, 12)} registrado. Las prendas salieron del stock.
        </p>
      )}
      <PosTabs base="/pos/prestamos" active={status} tabs={Object.entries(STATUS).map(([key, label]) => ({ key, label, n: key === "lent" ? open.loans : undefined }))} />

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 py-16 text-center text-stone-500">
          {status === "lent" ? 'No hay prendas prestadas. Usa "+ Nuevo préstamo".' : "No hay préstamos aquí."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((l) => {
            const units = l.items.reduce((n, i) => n + i.qty, 0);
            const long = l.status === "lent" && l.days >= 7;
            return (
              <li key={l.number} className={`flex flex-col overflow-hidden rounded-xl border bg-white ${long ? "border-amber-400" : "border-stone-200"}`}>
                <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-stone-100">
                  {l.items[0]?.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.items[0].image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold">{l.number}</span>
                  {units > 1 && <span className="absolute right-2 top-2 rounded-full bg-stone-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">{units} prendas</span>}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <p className="truncate font-semibold" title={`${l.person.name} · ${l.person.phone}`}>
                    {l.person.name}
                  </p>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-stone-500">Valor prestado</p>
                    <p className="text-lg font-bold leading-tight tabular-nums">{money.format(l.total)}</p>
                  </div>
                  <p className="line-clamp-2 text-xs text-stone-500">
                    {l.items.map((i) => [i.name, i.color, i.size && `T. ${i.size}`].filter(Boolean).join(" ")).join(" + ")}
                  </p>
                  <div className="mt-auto flex flex-col gap-1.5 border-t border-stone-100 pt-2">
                    <span className="whitespace-nowrap text-xs text-stone-500">Prestado el {shortDate.format(startOfStoreDay(l.lentDay))}</span>
                    {l.status === "lent" && (
                      <span className={`block whitespace-nowrap rounded-full px-2 py-1 text-center text-xs font-medium ${long ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-700"}`}>
                        {l.days === 0 ? "Prestado hoy" : `Hace ${l.days} ${l.days === 1 ? "día" : "días"}`}
                      </span>
                    )}
                    {l.status === "returned" && <span className="block rounded-full bg-green-50 px-2 py-1 text-center text-xs font-medium text-green-800">Devuelto</span>}
                    {l.status === "sold" &&
                      (l.sale ? (
                        <Link href={`/pos/ventas/${l.sale}`} className="block rounded-full bg-blue-50 px-2 py-1 text-center text-xs font-medium text-blue-900 hover:underline">
                          Vendido · {l.sale}
                        </Link>
                      ) : (
                        <span className="block rounded-full bg-blue-50 px-2 py-1 text-center text-xs font-medium text-blue-900">Vendido</span>
                      ))}
                    {l.status === "lent" && <LoanActions number={l.number} total={l.total} />}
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
