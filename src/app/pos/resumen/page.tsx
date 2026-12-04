import Link from "next/link";
import { DayNav } from "@/components/DayNav";
import { requirePos } from "@/lib/auth";
import { addDays, isYmd, startOfStoreDay, storeDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { CloseRegister } from "@/components/CloseRegister";
import { TicketButton } from "@/components/PrintTicket";
import { getDaySummary, getLastClosing, type ClosingView } from "@/lib/pos";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/posConfig";

export const dynamic = "force-dynamic";

const time = new Intl.DateTimeFormat("es-CO", { timeStyle: "short", timeZone: "America/Bogota" });
const dayFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "America/Bogota" });

// Comprobante de cierre para la impresora de tickets
function ClosingTicket({ c, day }: { c: ClosingView; day: string }) {
  const row = (label: string, value: number, bold = false) => (
    <p className={`flex justify-between ${bold ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span className="tabular-nums">{money.format(value)}</span>
    </p>
  );
  return (
    <article className="ticket mx-auto flex flex-col gap-2 bg-white px-[3mm] py-4 font-mono text-xs leading-snug text-black">
      <header className="text-center">
        <p className="font-sans text-lg font-black uppercase tracking-[0.2em]">LudyMar</p>
        <p className="font-bold">Cierre de caja</p>
        <p>{dayFmt.format(startOfStoreDay(day))}</p>
        <p>
          {time.format(c.at)} · {c.closedBy}
        </p>
      </header>
      <div className="border-y border-dashed border-black py-2">
        {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
          <div key={m}>{row(PAYMENT_METHODS[m], c.byMethod[m])}</div>
        ))}
        {row("Total recibido", c.total, true)}
      </div>
      <div>
        {row("Ventas", c.sources.sales)}
        {row("Abonos", c.sources.deposits)}
        {row("Excedente cambios", c.sources.exchanges)}
      </div>
      <div className="border-t border-dashed border-black pt-2">
        {row("Base", c.base)}
        {row("Debía haber (efectivo)", c.expectedCash)}
        {row("Contado", c.countedCash)}
        {row(c.difference < 0 ? "Faltante" : c.difference > 0 ? "Sobrante" : "Diferencia", Math.abs(c.difference), true)}
      </div>
      {c.notes && <p className="border-t border-dashed border-black pt-2">Notas: {c.notes}</p>}
    </article>
  );
}

// Resumen del día: tienda física (por método de pago, para cuadrar caja) y pedidos web aparte
export default async function PosSummary({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  await requirePos();
  const today = storeDay();
  const raw = (await searchParams).dia;
  const day = raw && isYmd(raw) && raw <= today ? raw : today;
  const [s, closing] = await Promise.all([getDaySummary(day, startOfStoreDay(day), startOfStoreDay(addDays(day, 1))), getLastClosing(day)]);
  const changedAfter = closing != null && closing.total !== s.cash; // hubo movimientos después del cierre
  const card = "rounded-xl border border-stone-200 bg-white p-4";

  return (
    <>
    {closing && (
      <div className="hidden print:block">
        <ClosingTicket c={closing} day={day} />
      </div>
    )}
    <div className="flex flex-col gap-6 print:hidden">
      <DayNav title="Resumen del día" base="/pos/resumen" day={day} today={today} />

      {/* Cierre de caja */}
      <section
        className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
          !closing ? "border-stone-200 bg-white" : changedAfter ? "border-amber-300 bg-amber-50" : "border-green-200 bg-green-50"
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full ${!closing ? "bg-stone-100 text-stone-600" : changedAfter ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
              <rect x="4" y="9" width="12" height="8" rx="1.5" />
              <path d={closing && !changedAfter ? "M7 9V6.5a3 3 0 0 1 6 0V9" : "M7 9V6.5a3 3 0 0 1 5.8-1"} />
            </svg>
          </span>
          <div>
            <h2 className="font-semibold">{!closing ? "Caja abierta" : changedAfter ? "Hubo movimientos después del cierre" : "Caja cerrada"}</h2>
            {!closing ? (
              <p className="text-sm text-stone-600">Al terminar el día, cuenta el efectivo y cierra la caja.</p>
            ) : (
              <>
                <p className="text-sm text-stone-600">
                  {time.format(closing.at)} · {closing.closedBy}
                  {closing.count > 1 && ` · cerrada ${closing.count} veces`}
                  {changedAfter && " · vuelve a cerrar para cuadrar"}
                </p>
                <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <div>
                    <dt className="inline text-stone-500">Debía haber </dt>
                    <dd className="inline font-medium tabular-nums">{money.format(closing.expectedCash)}</dd>
                  </div>
                  <div>
                    <dt className="inline text-stone-500">Contado </dt>
                    <dd className="inline font-medium tabular-nums">{money.format(closing.countedCash)}</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Diferencia</dt>
                    <dd className={`inline font-semibold ${closing.difference === 0 ? "text-green-800" : closing.difference < 0 ? "text-red-700" : "text-amber-800"}`}>
                      {closing.difference === 0 ? "Cuadra" : closing.difference < 0 ? `Faltan ${money.format(-closing.difference)}` : `Sobran ${money.format(closing.difference)}`}
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {closing && (
            <TicketButton>
              <ClosingTicket c={closing} day={day} />
            </TicketButton>
          )}
          {(!closing || changedAfter) && <CloseRegister day={day} cash={s.byMethod.cash} again={Boolean(closing)} lastBase={closing?.base ?? 0} />}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Tienda física</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={card}>
            <p className="text-sm text-stone-500">Total vendido</p>
            <p className="text-2xl font-bold tabular-nums">{money.format(s.total)}</p>
            {s.creditUsed > 0 && <p className="text-xs text-violet-800">{money.format(s.creditUsed)} con saldo a favor</p>}
          </div>
          <Link href={`/pos/ventas?dia=${day}`} className={`${card} hover:border-stone-400`}>
            <p className="text-sm text-stone-500">Ventas</p>
            <p className="text-2xl font-bold tabular-nums">{s.count}</p>
            <p className="text-xs text-stone-500">{s.units} prendas</p>
          </Link>
          <div className={card}>
            <p className="text-sm text-stone-500">Domicilios</p>
            <p className="text-2xl font-bold tabular-nums">{s.deliveries}</p>
          </div>
          {/* Excedente cobrado en cambios por una prenda de mayor valor (no es venta nueva) */}
          <Link href="/pos/cambios" className="rounded-xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-400">
            <p className="text-sm text-amber-900">Excedente por cambios</p>
            <p className="text-2xl font-bold tabular-nums text-amber-950">{money.format(s.exchanges.differences)}</p>
            <p className="text-xs text-amber-800">
              {s.exchanges.count} {s.exchanges.count === 1 ? "cambio" : "cambios"} hoy
            </p>
          </Link>
        </div>

        <div className={card}>
          <h3 className="mb-1 text-sm font-semibold">Dinero recibido (cuadre de caja)</h3>
          <p className="mb-2 text-xs text-stone-500">Ventas + abonos de apartados + diferencias de cambios. Un cambio no es venta nueva. No incluye lo pagado con saldo a favor (ese dinero entró el día del abono).</p>
          <div className="grid gap-x-8 sm:grid-cols-2">
            <div>
              <p className="pb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Por método</p>
              <dl className="divide-y divide-stone-100 text-sm">
              {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
                <div key={m} className="flex justify-between py-2">
                  <dt>{PAYMENT_METHODS[m]}</dt>
                  <dd className="font-medium tabular-nums">{money.format(s.byMethod[m])}</dd>
                </div>
              ))}
              </dl>
            </div>
            <div>
              <p className="pb-1 text-xs font-medium uppercase tracking-wide text-stone-500">De dónde viene</p>
              <dl className="divide-y divide-stone-100 text-sm">
              <div className="flex justify-between py-2">
                <dt>Ventas</dt>
                <dd className="font-medium tabular-nums">{money.format(s.total - s.creditUsed)}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt>Abonos de apartados</dt>
                <dd className="font-medium tabular-nums">{money.format(s.deposits.total)}</dd>
              </div>
              <div className="flex justify-between py-2 text-amber-900">
                <dt>Excedente por cambios</dt>
                <dd className="font-medium tabular-nums">{money.format(s.exchanges.differences)}</dd>
              </div>
              </dl>
            </div>
          </div>
          <div className="mt-2 flex justify-between border-t border-stone-200 pt-3 font-semibold">
            <span>Total recibido</span>
            <span className="tabular-nums">{money.format(s.cash)}</span>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Apartados y préstamos</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <div className={`${card} col-span-2 lg:col-span-1`}>
            <p className="text-sm text-stone-500">Abonos del día</p>
            <p className="text-2xl font-bold tabular-nums">{money.format(s.deposits.total)}</p>
            <p className="text-xs text-stone-500">{s.deposits.count} abonos</p>
          </div>
          <Link href="/pos/apartados" className={`${card} hover:border-stone-400`}>
            <p className="text-sm text-stone-500">Apartados activos</p>
            <p className="text-2xl font-bold tabular-nums">{s.open.layaways}</p>
            {s.open.overdue > 0 && <p className="text-xs text-red-700">{s.open.overdue} vencidos</p>}
          </Link>
          <Link href="/pos/prestamos" className={`${card} hover:border-stone-400`}>
            <p className="text-sm text-stone-500">Prendas prestadas</p>
            <p className="text-2xl font-bold tabular-nums">{s.open.loans}</p>
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Pedidos web (aparte)</h2>
        <div className={`${card} flex items-center justify-between text-sm`}>
          <span>
            {s.web.count} {s.web.count === 1 ? "pedido hecho" : "pedidos hechos"} este día <span className="text-stone-500">(sin cancelados; se cobran por WhatsApp)</span>
          </span>
          <span className="font-semibold tabular-nums">{money.format(s.web.total)}</span>
        </div>
      </section>
    </div>
    </>
  );
}
