import { BackLink } from "@/components/BackLink";
import Form from "next/form";
import Link from "next/link";
import { PosRegister } from "@/components/PosRegister";
import { requirePos } from "@/lib/auth";
import { formatStoreDate, startOfStoreDay, storeDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { ExchangeCard } from "@/components/ExchangeCard";
import { getExchange, getExchangeSource, listExchangeCandidates, listExchanges } from "@/lib/pos";
import { EXCHANGE_DAYS } from "@/lib/posConfig";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

const card = "rounded-xl border border-stone-200 bg-white p-4";
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });
const monthName = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "America/Bogota" });

// Cambios: buscar la venta (V-…) o el pedido web (LM-…), elegir la prenda que devuelven y las nuevas
export default async function PosExchanges({ searchParams }: { searchParams: Promise<{ doc?: string; linea?: string; hecho?: string; mes?: string }> }) {
  await requirePos();
  const sp = await searchParams;
  const doc = sp.doc?.trim().toUpperCase().slice(0, 12) ?? "";
  const source = doc ? await getExchangeSource(doc) : null;

  // Paso 3: elegir las prendas nuevas
  const line = source?.allowed && sp.linea != null ? source.lines[Number(sp.linea)] : undefined;
  if (source && line && line.remaining > 0) {
    return (
      <PosRegister
        products={await getProducts()}
        today={storeDay()}
        mode="exchange"
        returned={{ doc: source.number, line: line.index, name: line.name, color: line.color, size: line.size, image: line.image, unitPaid: line.unitPaid, remaining: line.remaining }}
      />
    );
  }

  const thisMonth = storeDay().slice(0, 7);
  const month = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) && sp.mes <= thisMonth ? sp.mes : thisMonth;
  const [done, recent, candidates] = await Promise.all([
    sp.hecho ? getExchange(sp.hecho) : null,
    listExchanges(),
    source ? [] : listExchangeCandidates(month),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Cambios</h1>
        <p className="text-sm text-stone-500">
          Hasta {EXCHANGE_DAYS} días desde la compra, por prendas de igual o mayor valor. Ventas de la tienda y pedidos web.
        </p>
      </div>

      {done && (
        <div className="flex flex-col gap-2">
          <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
            Cambio {done.number} registrado. La prenda devuelta volvió al stock y las nuevas salieron.
          </p>
          <ul>
            <ExchangeCard e={done} />
          </ul>
        </div>
      )}

      {/* Paso 1: elegir la venta o el pedido (mes actual; otros meses con el filtro) */}
      <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-end">
        <Form action="/pos/cambios" className="flex items-end gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm sm:flex-none">
            Mes
            <input type="month" name="mes" defaultValue={month} max={thisMonth} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm" />
          </label>
          <button type="submit" className="w-20 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500">
            Ver
          </button>
        </Form>
        <Form action="/pos/cambios" className="flex items-end gap-2 sm:ml-auto">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm sm:flex-none">
            Buscar por número
            <input name="doc" defaultValue={doc} required placeholder="V-0001 o LM-0001" autoCapitalize="characters" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base uppercase sm:w-44 sm:text-sm" />
          </label>
          <button type="submit" className="w-20 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
            Buscar
          </button>
        </Form>
      </div>

      {!source && !doc && (
        <>
          {(
            [
              ["sale", "Ventas de la tienda", "No hay ventas de la tienda este mes."],
              ["order", "Pedidos web", "No hay pedidos web este mes."],
            ] as const
          ).map(([kind, title, empty]) => {
            const list = candidates.filter((c) => c.kind === kind);
            return (
              <section key={kind} className="flex flex-col gap-3">
                <h2 className="font-semibold">
                  {title} · {monthName.format(startOfStoreDay(`${month}-01`))}{" "}
                  <span className="font-normal text-stone-500">({list.length})</span>
                </h2>
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-stone-300 py-10 text-center text-sm text-stone-500">{empty}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {list.map((c) => (
            <li key={c.number}>
              <Link
                href={`/pos/cambios?doc=${c.number}`}
                className={`flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white hover:border-stone-500 ${c.allowed ? "" : "opacity-60"}`}
              >
                <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-stone-100">
                  {c.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold">{c.number}</span>
                  <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.kind === "order" ? "bg-blue-600 text-white" : "bg-stone-900/80 text-white"}`}>
                    {c.kind === "order" ? "Web" : "Tienda"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3 text-sm">
                  <p className="truncate font-semibold">{c.customer || "Sin nombre"}</p>
                  <p className="font-bold tabular-nums">{money.format(c.total)}</p>
                  <p className="text-xs text-stone-500">
                    {shortDate.format(startOfStoreDay(c.day))} · {c.units} {c.units === 1 ? "prenda" : "prendas"}
                  </p>
                  <span
                    className={`mt-auto block rounded-full px-2 py-1 text-center text-xs font-medium ${c.allowed ? "bg-green-50 text-green-800" : "bg-stone-100 text-stone-600"}`}
                  >
                    {c.allowed ? `Quedan ${EXCHANGE_DAYS - c.daysSince} ${EXCHANGE_DAYS - c.daysSince === 1 ? "día" : "días"}` : c.reason}
                  </span>
                </div>
              </Link>
            </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}

      {doc && !source && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">No se encontró {doc}. Revisa el número (V-0001 o LM-0001).</p>}

      {/* Paso 2: elegir la prenda que devuelven */}
      {source && (
        <section className={`${card} flex flex-col gap-3`}>
          <BackLink href={`/pos/cambios?mes=${source.day.slice(0, 7)}`}>Ventas del mes</BackLink>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              {source.kind === "sale" ? "Venta" : "Pedido web"} {source.number}
              {source.customer && <span className="font-normal text-stone-500"> · {source.customer}</span>}
            </h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${source.allowed ? "bg-green-50 text-green-800" : "bg-red-100 text-red-800"}`}>
              {formatStoreDate(startOfStoreDay(source.day))} · hace {source.daysSince} {source.daysSince === 1 ? "día" : "días"}
            </span>
          </div>
          {!source.allowed && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{source.reason}</p>}
          <p className="text-sm text-stone-600">¿Qué prenda devuelve? Se cambia una por una, por otra de igual o mayor valor.</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {source.lines.map((l) => {
              const can = source.allowed && l.remaining > 0;
              const body = (
                <>
                  <div className="aspect-[4/5] overflow-hidden bg-stone-100">
                    {l.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-0.5 p-2.5 text-sm">
                    <p className="line-clamp-2 h-[2.25rem] font-medium leading-tight">{l.name}</p>
                    <p className="text-xs text-stone-500">{[l.color, l.size && `Talla ${l.size}`].filter(Boolean).join(" · ")}</p>
                    <p className="font-semibold tabular-nums">{money.format(l.unitPaid)} c/u</p>
                    <p className="text-xs text-stone-500">{l.exchanged > 0 ? `Cambiadas ${l.exchanged} de ${l.qty}` : `${l.qty} ${l.qty === 1 ? "unidad" : "unidades"}`}</p>
                    <span className={`mt-1 rounded-lg py-1.5 text-center text-xs font-medium ${can ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-400"}`}>
                      {l.remaining > 0 ? "Cambiar esta" : "Ya cambiada"}
                    </span>
                  </div>
                </>
              );
              return (
                <li key={l.index}>
                  {can ? (
                    <Link href={`/pos/cambios?doc=${source.number}&linea=${l.index}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 hover:border-stone-500">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 opacity-60">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!source && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">Últimos cambios</h2>
          {recent.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 py-12 text-center text-stone-500">Todavía no hay cambios.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {recent.map((e) => (
                <ExchangeCard key={e.number} e={e} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
