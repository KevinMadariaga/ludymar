import { formatStoreDate } from "@/lib/dates";
import { money } from "@/lib/format";
import { ORDER_STATUSES, STATUS_TONE, TIMELINE } from "@/lib/orderStatus";
import type { OrderView } from "@/lib/orders";

const date = (ms: number) => formatStoreDate(new Date(ms));

export function StatusBadge({ status }: { status: OrderView["status"] }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[status]}`}>{ORDER_STATUSES[status]}</span>;
}

// Línea de tiempo del pedido: Pendiente → … → Entregado (con la fecha de cada paso alcanzado)
export function OrderTimeline({ order }: { order: OrderView }) {
  if (order.status === "cancelled") {
    return <p className="rounded-lg bg-stone-100 p-3 text-sm text-stone-700">Este pedido fue cancelado.</p>;
  }
  const current = TIMELINE.indexOf(order.status);
  const when = (s: OrderView["status"]) => order.history.findLast((h) => h.status === s)?.at;
  return (
    <ol className="flex flex-col gap-0">
      {TIMELINE.map((s, i) => {
        const done = i <= current;
        const at = when(s);
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
            {i < TIMELINE.length - 1 && (
              <span aria-hidden="true" className={`absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-0.5 ${i < current ? "bg-stone-900" : "bg-stone-200"}`} />
            )}
            <span
              aria-hidden="true"
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
                done ? "bg-stone-900 text-white" : "border-2 border-stone-300 bg-white"
              }`}
            >
              {done && "✓"}
            </span>
            <div className="text-sm">
              <p className={done ? "font-semibold" : "text-stone-500"}>
                {ORDER_STATUSES[s]}
                {i === current && <span className="sr-only"> (estado actual)</span>}
              </p>
              {done && at ? (
                <p className="text-xs text-stone-500">{date(at)}</p>
              ) : s === "delivered" && order.estimatedAt ? (
                <p className="text-xs text-stone-500">Estimado: {date(order.estimatedAt)}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Prendas del pedido con foto, color, talla, cantidad y precios
export function OrderItems({ order }: { order: OrderView }) {
  return (
    <div className="flex flex-col">
      <ul className="divide-y divide-stone-200">
        {order.items.map((i, n) => (
          <li key={n} className="flex gap-3 py-3">
            <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg bg-stone-100">
              {i.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.image} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex flex-1 flex-col gap-0.5 text-sm">
              <p className="font-medium leading-snug">{i.name}</p>
              <p className="text-xs text-stone-500">{[i.color, i.size && `Talla ${i.size}`].filter(Boolean).join(" · ")}</p>
              <p className="text-xs tabular-nums text-stone-500">
                {i.qty} × {money.format(i.unitPrice)}
              </p>
            </div>
            <p className="font-semibold tabular-nums">{money.format(i.unitPrice * i.qty)}</p>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-stone-200 pt-3">
        <span className="text-stone-600">Total</span>
        <span className="text-xl font-bold tabular-nums">{money.format(order.total)}</span>
      </div>
      <p className="text-xs text-stone-500">Envío y pago se acuerdan por WhatsApp.</p>
    </div>
  );
}

export function ShippingInfo({ order }: { order: OrderView }) {
  const c = order.customer;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-stone-500">Nombre</dt>
      <dd>{c.name}</dd>
      <dt className="text-stone-500">Celular</dt>
      <dd className="tabular-nums">{c.phone}</dd>
      <dt className="text-stone-500">Dirección</dt>
      <dd>
        {c.address}, {c.neighborhood}, {c.city}
      </dd>
      {c.notes && (
        <>
          <dt className="text-stone-500">Notas</dt>
          <dd className="whitespace-pre-line">{c.notes}</dd>
        </>
      )}
    </dl>
  );
}
