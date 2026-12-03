import { BackLink } from "@/components/BackLink";
import { notFound } from "next/navigation";
import { LayawayActions } from "@/components/LayawayActions";
import { DueLabel } from "@/components/PosThumbs";
import { requirePos } from "@/lib/auth";
import { formatStoreDate, startOfStoreDay } from "@/lib/dates";
import { money } from "@/lib/format";
import { getLayaway } from "@/lib/pos";
import { PAYMENT_METHODS } from "@/lib/posConfig";

export const dynamic = "force-dynamic";

const card = "rounded-xl border border-stone-200 bg-white p-4 sm:p-6";
const dateTime = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
const STATUS = { active: "Activo", delivered: "Entregado", credit: "Saldo a favor" } as const;
const STATUS_TONE = { active: "bg-blue-100 text-blue-900", delivered: "bg-green-100 text-green-800", credit: "bg-violet-100 text-violet-900" } as const;
const shortDate = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "America/Bogota" });

export default async function PosLayaway({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ nuevo?: string }> }) {
  await requirePos();
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const l = await getLayaway(number);
  if (!l) notFound();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div>
        <BackLink href={`/pos/apartados?estado=${l.status}`}>Apartados</BackLink>
        <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
          Apartado {l.number}
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[l.status]}`}>{STATUS[l.status]}</span>
        </h1>
        <p className="text-sm text-stone-500">
          {l.customer.name} · {l.customer.phone}
          {l.seller && ` · Atendió ${l.seller}`}
        </p>
      </div>
      {sp.nuevo && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Apartado registrado. Las prendas quedan separadas hasta el {formatStoreDate(startOfStoreDay(l.dueDay))}.
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={card}>
            <h2 className="mb-2 font-semibold">Prendas apartadas</h2>
            <ul className="divide-y divide-stone-200">
              {l.items.map((i, n) => (
                <li key={n} className="flex gap-3 py-3">
                  <div className="h-28 w-21 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                    <p className="font-medium">{i.name}</p>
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
          </section>

          <section className={card}>
            <h2 className="mb-2 font-semibold">Abonos</h2>
            <ul className="divide-y divide-stone-100 text-sm">
              {l.payments.map((p, n) => (
                <li key={n} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 text-stone-600">{dateTime.format(p.at)}</span>
                  <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium">{PAYMENT_METHODS[p.method]}</span>
                  <span className="w-24 shrink-0 text-right font-semibold tabular-nums">{money.format(p.amount)}</span>
                </li>
              ))}
            </ul>
            {l.notes && <p className="mt-3 text-sm text-stone-600">Notas: {l.notes}</p>}
          </section>
        </div>

        <div className="order-first flex flex-col gap-5 lg:sticky lg:top-6 lg:order-none">
          {/* Saldo: lo pendiente en grande, barra de lo abonado y desglose */}
          <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
            <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{l.status === "credit" ? "Saldo a favor" : "Saldo pendiente"}</p>
                <p
                  className={`mt-1 text-3xl font-bold tracking-tight tabular-nums ${
                    l.status === "credit" ? "text-violet-800" : l.balance > 0 ? "text-red-600" : "text-green-700"
                  }`}
                >
                  {l.status === "credit" ? money.format(l.creditLeft) : l.balance > 0 ? money.format(l.balance) : "Pagado"}
                </p>
              </div>
              {l.status === "active" && <DueLabel l={l} />}
            </div>
            <div className="px-4 sm:px-5">
              <div className="h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-label="Abonado" aria-valuemin={0} aria-valuemax={l.total} aria-valuenow={l.paid}>
                <div className="h-full rounded-full bg-green-600" style={{ width: `${Math.min(100, Math.round((l.paid / Math.max(l.total, 1)) * 100))}%` }} />
              </div>
              <p className="mt-1 text-right text-xs text-stone-500">{Math.min(100, Math.round((l.paid / Math.max(l.total, 1)) * 100))} % abonado</p>
            </div>
            <dl className="m-4 flex flex-col divide-y divide-stone-200/70 rounded-lg bg-stone-50 px-3 text-sm sm:mx-5 sm:mb-5">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-stone-600">Total</dt>
                <dd className="font-semibold tabular-nums">{money.format(l.total)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-stone-600">Abonado</dt>
                <dd className="tabular-nums">{money.format(l.paid)}</dd>
              </div>
              {l.status === "active" && (
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-stone-600">Recoger hasta</dt>
                  <dd className="text-right first-letter:uppercase">{shortDate.format(startOfStoreDay(l.dueDay))}</dd>
                </div>
              )}
            </dl>
          </section>
          {l.status === "active" && (
            <section className={card}>
              <LayawayActions number={l.number} balance={l.balance} paid={l.paid} />
            </section>
          )}
          {l.status === "credit" && (
            <p className="rounded-xl bg-violet-50 p-4 text-sm text-violet-900">
              Para usarlo: en Vender, &quot;Usar saldo a favor de un apartado&quot; y escribe <strong>{l.number}</strong>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
