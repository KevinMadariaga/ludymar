import { BackLink } from "@/components/BackLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketButton } from "@/components/PrintTicket";
import { requirePos } from "@/lib/auth";
import { money } from "@/lib/format";
import { ExchangeCard } from "@/components/ExchangeCard";
import { applyExchanges, getSale, listExchanges, type SaleView } from "@/lib/pos";
import { PAYMENT_METHODS } from "@/lib/posConfig";

export const dynamic = "force-dynamic";

const dateTime = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bogota" });
const card = "rounded-xl border border-stone-200 bg-white p-4 sm:p-6";
const METHOD_TONE = { cash: "bg-emerald-100 text-emerald-900", nequi: "bg-fuchsia-100 text-fuchsia-900", transfer: "bg-sky-100 text-sky-900" } as const;

// Ticket para el cliente (80 mm)
function Ticket({ sale }: { sale: SaleView }) {
  const d = sale.delivery;
  return (
    <article className="ticket mx-auto flex flex-col gap-2 bg-white px-[3mm] py-4 font-mono text-xs leading-snug text-black">
      <header className="text-center">
        <p className="font-sans text-lg font-black uppercase tracking-[0.2em]">LudyMar</p>
        <p>Ropa y accesorios</p>
        <p className="mt-1 font-bold">Venta {sale.number}</p>
        <p>{dateTime.format(sale.soldAt)}</p>
        {sale.seller && <p>Atendió: {sale.seller}</p>}
      </header>
      <ul className="flex flex-col gap-2 border-y border-dashed border-black py-2">
        {sale.items.map((i, n) => (
          <li key={n}>
            <p className="font-bold">{i.name}</p>
            {(i.color || i.size) && <p>{[i.color, i.size && `Talla ${i.size}`].filter(Boolean).join(" · ")}</p>}
            <p className="flex justify-between gap-2">
              <span className="tabular-nums">
                {i.qty} x {money.format(i.unitPrice)}
              </span>
              <span className="tabular-nums">{money.format(i.unitPrice * i.qty)}</span>
            </p>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{money.format(sale.subtotal)}</dd>
        </div>
        {sale.discount.amount > 0 && (
          <div className="flex justify-between">
            <dt>Descuento{sale.discount.type === "percent" ? ` (${sale.discount.value} %)` : ""}</dt>
            <dd className="tabular-nums">− {money.format(sale.discount.amount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-sm font-bold">
          <dt>Total</dt>
          <dd className="tabular-nums">{money.format(sale.total)}</dd>
        </div>
        {sale.credit.amount > 0 && (
          <div className="flex justify-between">
            <dt>Saldo a favor {sale.credit.layaway}</dt>
            <dd className="tabular-nums">− {money.format(sale.credit.amount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Pago</dt>
          <dd>{PAYMENT_METHODS[sale.method]}</dd>
        </div>
        {sale.method === "cash" && sale.received > 0 && (
          <>
            <div className="flex justify-between">
              <dt>Recibido</dt>
              <dd className="tabular-nums">{money.format(sale.received)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Vuelto</dt>
              <dd className="tabular-nums">{money.format(sale.received - (sale.total - sale.credit.amount))}</dd>
            </div>
          </>
        )}
      </dl>
      {(sale.customer.name || d.enabled) && (
        <div className="border-t border-dashed border-black pt-2">
          {d.enabled && <p className="font-bold">DOMICILIO</p>}
          {sale.customer.name && <p>Cliente: {sale.customer.name}</p>}
          {sale.customer.phone && <p>Cel: {sale.customer.phone}</p>}
          {d.enabled && <p>{[d.address, d.neighborhood, d.city].filter(Boolean).join(", ")}</p>}
          {d.notes && <p>Notas: {d.notes}</p>}
        </div>
      )}
      <footer className="border-t border-dashed border-black pt-2 text-center">
        <p>¡Gracias por tu compra!</p>
        <p>Cambios hasta 15 días con este ticket.</p>
      </footer>
    </article>
  );
}

// Detalle de una venta (prendas con foto, pago, cliente) + ticket para ver e imprimir
export default async function PosSale({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ nueva?: string; ticket?: string }>;
}) {
  await requirePos();
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const sale = await getSale(number);
  if (!sale) notFound();
  const exchanges = await listExchanges({ origin: sale.number });
  const items = applyExchanges(sale.items, exchanges); // la cambiada se ve como la nueva
  const differences = exchanges.reduce((t, e) => t + e.difference, 0);
  const d = sale.delivery;
  const units = items.reduce((n, i) => n + i.qty, 0);

  return (
    <>
      {/* Solo al imprimir */}
      <div className="hidden print:block">
        <Ticket sale={sale} />
      </div>

      <div className="mx-auto flex max-w-4xl flex-col gap-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <BackLink href={`/pos/ventas?dia=${sale.day}`}>Ventas</BackLink>
            <h1 className="text-xl font-bold sm:text-2xl">Venta {sale.number}</h1>
            <p className="text-sm text-stone-500">
              {dateTime.format(sale.soldAt)}
              {sale.seller && ` · Atendió ${sale.seller}`}
              {sale.source === "loan" && " · Venta de un préstamo"}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/pos/cambios?doc=${sale.number}`} className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500">
              Hacer un cambio
            </Link>
            <Link href="/pos" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500">
              Nueva venta
            </Link>
            <TicketButton auto={Boolean(sp.ticket)}>
              <Ticket sale={sale} />
            </TicketButton>
          </div>
        </div>
        {sp.nueva && (
          <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
            Venta registrada.
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <section className={`${card} min-w-0`}>
            <h2 className="mb-2 font-semibold">
              Prendas <span className="font-normal text-stone-500">({units})</span>
            </h2>
            <ul className="divide-y divide-stone-200">
              {items.map((i, n) => (
                <li key={n} className="flex gap-3 py-2">
                  <div className="h-28 w-21 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                    <p className="font-medium leading-snug">
                      {i.exchange && <span className="mr-1.5 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold text-amber-900">Cambio</span>}
                      {i.name}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {i.color && <span className="rounded-full bg-stone-100 px-2 py-0.5">{i.color}</span>}
                      {i.size && <span className="rounded-full bg-stone-100 px-2 py-0.5">Talla {i.size}</span>}
                    </div>
                    <p className="text-xs tabular-nums text-stone-500">
                      {i.qty} × {money.format(i.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{money.format(i.unitPrice * i.qty)}</p>
                </li>
              ))}
            </ul>
            {exchanges.length > 0 && (
              <div className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-4">
                <h3 className="font-semibold">Cambios</h3>
                <ul className="flex flex-col gap-3">
                  {exchanges.map((e) => (
                    <ExchangeCard key={e.number} e={e} />
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div className="flex flex-col gap-5">
            {/* Pago: total grande arriba, desglose abajo y efectivo recibido / vuelto */}
            <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{exchanges.length ? "Total con cambios" : "Total pagado"}</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{money.format(sale.total + differences)}</p>
                  {exchanges.length > 0 && <p className="mt-0.5 text-xs text-stone-500 tabular-nums">Venta original {money.format(sale.total)}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${METHOD_TONE[sale.method]}`}>{PAYMENT_METHODS[sale.method]}</span>
              </div>

              <dl className="mx-4 mb-4 flex flex-col divide-y divide-stone-200/70 rounded-lg bg-stone-50 px-3 text-sm sm:mx-5">
                <div className="flex justify-between py-2">
                  <dt className="text-stone-600">Subtotal</dt>
                  <dd className="tabular-nums">{money.format(sale.subtotal)}</dd>
                </div>
                {sale.discount.amount > 0 && (
                  <div className="flex justify-between py-2 text-green-700">
                    <dt>Descuento{sale.discount.type === "percent" ? ` (${sale.discount.value} %)` : ""}</dt>
                    <dd className="tabular-nums">− {money.format(sale.discount.amount)}</dd>
                  </div>
                )}
                {sale.credit.amount > 0 && (
                  <div className="flex justify-between py-2 text-violet-800">
                    <dt>Saldo a favor {sale.credit.layaway}</dt>
                    <dd className="tabular-nums">− {money.format(sale.credit.amount)}</dd>
                  </div>
                )}
                {(sale.discount.amount > 0 || sale.credit.amount > 0) && (
                  <div className="flex justify-between py-2 font-semibold">
                    <dt>Total venta</dt>
                    <dd className="tabular-nums">{money.format(sale.total - sale.credit.amount)}</dd>
                  </div>
                )}
                {exchanges.length > 0 && (
                  <div className="flex justify-between py-2 text-amber-900">
                    <dt>Por cambios</dt>
                    <dd className="whitespace-nowrap tabular-nums">+ {money.format(differences)}</dd>
                  </div>
                )}
              </dl>

              {/* Con cambios ya no aplica: se muestra lo que costaba + lo adicional del cambio */}
              {sale.method === "cash" && sale.received > 0 && exchanges.length === 0 && (
                <div className="grid grid-cols-2 border-t border-stone-200">
                  <div className="p-4 sm:px-5">
                    <p className="text-xs text-stone-500">Recibido</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">{money.format(sale.received)}</p>
                  </div>
                  <div className="border-l border-stone-200 bg-green-50 p-4 text-green-800 sm:px-5">
                    <p className="text-xs">Vuelto</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">{money.format(sale.received - (sale.total - sale.credit.amount))}</p>
                  </div>
                </div>
              )}
            </section>

            {(sale.customer.name || sale.customer.phone || d.enabled) && (
              <section className={card}>
                <h2 className="mb-3 flex items-center gap-2 font-semibold">
                  Cliente
                  {d.enabled && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-900">Domicilio</span>}
                </h2>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {sale.customer.name && (
                    <>
                      <dt className="text-stone-500">Nombre</dt>
                      <dd>{sale.customer.name}</dd>
                    </>
                  )}
                  {sale.customer.phone && (
                    <>
                      <dt className="text-stone-500">Celular</dt>
                      <dd className="tabular-nums">{sale.customer.phone}</dd>
                    </>
                  )}
                  {d.enabled && (
                    <>
                      <dt className="text-stone-500">Dirección</dt>
                      <dd>{[d.address, d.neighborhood, d.city].filter(Boolean).join(", ")}</dd>
                    </>
                  )}
                  {d.notes && (
                    <>
                      <dt className="text-stone-500">Notas</dt>
                      <dd className="whitespace-pre-line">{d.notes}</dd>
                    </>
                  )}
                </dl>
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
