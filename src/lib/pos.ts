import "server-only";
import { connectDB } from "@/lib/db";
import { EXCHANGE_DAYS, isPaymentMethod, type DiscountType, type PaymentMethod } from "@/lib/posConfig";
import { STOCK_TAKEN, isOrderStatus } from "@/lib/orderStatus";
import { CashClosing } from "@/models/CashClosing";
import { Exchange, type ExchangeDoc } from "@/models/Exchange";
import { addDays, daysBetween, startOfStoreDay, storeDay } from "@/lib/dates";
import { Layaway, type LayawayDoc } from "@/models/Layaway";
import { Loan, type LoanDoc } from "@/models/Loan";
import { Order } from "@/models/Order";
import { Sale, type SaleDoc } from "@/models/Sale";

export type SaleView = {
  number: string;
  seller: string;
  items: { name: string; color: string; size: string; qty: number; unitPrice: number; image: string }[];
  subtotal: number;
  discount: { type: DiscountType; value: number; amount: number };
  total: number;
  method: PaymentMethod;
  received: number;
  customer: { name: string; phone: string };
  delivery: { enabled: boolean; address: string; neighborhood: string; city: string; notes: string };
  credit: { layaway: string; amount: number };
  source: "counter" | "loan" | "layaway";
  soldAt: number;
  day: string;
};

type ItemView = SaleView["items"][number];
const itemView = (i: { name: string; color?: string | null; size?: string | null; qty: number; unitPrice: number; image?: string | null }): ItemView => ({
  name: i.name,
  color: i.color ?? "",
  size: i.size ?? "",
  qty: i.qty,
  unitPrice: i.unitPrice,
  image: i.image ?? "",
});

function toView(s: SaleDoc): SaleView {
  const d = s.delivery;
  const t = s.discount?.type;
  return {
    number: s.number,
    seller: s.seller?.name ?? "",
    items: s.items.map(itemView),
    subtotal: s.subtotal,
    discount: { type: t === "amount" || t === "percent" ? t : "", value: s.discount?.value ?? 0, amount: s.discount?.amount ?? 0 },
    total: s.total,
    method: isPaymentMethod(s.method) ? s.method : "cash",
    received: s.received ?? 0,
    customer: { name: s.customer?.name ?? "", phone: s.customer?.phone ?? "" },
    delivery: {
      enabled: Boolean(d?.enabled),
      address: d?.address ?? "",
      neighborhood: d?.neighborhood ?? "",
      city: d?.city ?? "",
      notes: d?.notes ?? "",
    },
    credit: { layaway: s.credit?.layaway ?? "", amount: s.credit?.amount ?? 0 },
    source: s.source === "loan" || s.source === "layaway" ? s.source : "counter",
    soldAt: s.soldAt.getTime(),
    day: s.day,
  };
}

// Las páginas que usan estas lecturas llaman a requirePos()

export async function listSales(day: string): Promise<SaleView[]> {
  await connectDB();
  const docs = await Sale.find({ day }).sort({ soldAt: -1, createdAt: -1 }).lean();
  return docs.map(toView);
}

export async function getSale(number: string): Promise<SaleView | null> {
  if (!/^V-\d{4,}$/.test(number)) return null;
  await connectDB();
  const doc = await Sale.findOne({ number }).lean();
  return doc ? toView(doc) : null;
}

// ---------- Apartados ----------

export type LayawayView = {
  number: string;
  seller: string;
  customer: { name: string; phone: string };
  items: ItemView[];
  total: number;
  paid: number;
  balance: number;
  payments: { amount: number; method: PaymentMethod; at: number; day: string }[];
  dueDay: string;
  daysLeft: number; // negativo = vencido hace N días
  status: "active" | "delivered" | "credit";
  creditLeft: number;
  createdAt: number;
  notes: string;
};

function layawayView(l: LayawayDoc & { createdAt?: Date }): LayawayView {
  const payments = l.payments.map((p) => ({ amount: p.amount, method: isPaymentMethod(p.method) ? p.method : "cash", at: p.at.getTime(), day: p.day }));
  const paid = payments.reduce((t, p) => t + p.amount, 0);
  return {
    number: l.number,
    seller: l.seller?.name ?? "",
    customer: { name: l.customer?.name ?? "", phone: l.customer?.phone ?? "" },
    items: l.items.map(itemView),
    total: l.total,
    paid,
    balance: l.total - paid,
    payments,
    dueDay: l.dueDay,
    daysLeft: daysBetween(storeDay(), l.dueDay),
    status: l.status === "delivered" || l.status === "credit" ? l.status : "active",
    creditLeft: l.creditLeft ?? 0,
    createdAt: l.createdAt?.getTime() ?? 0,
    notes: l.notes ?? "",
  };
}

export async function listLayaways(status: LayawayView["status"]): Promise<LayawayView[]> {
  await connectDB();
  const docs = await Layaway.find({ status })
    .sort(status === "active" ? { dueDay: 1 } : { updatedAt: -1 })
    .limit(200)
    .lean();
  return docs.map(layawayView);
}

export async function getLayaway(number: string): Promise<LayawayView | null> {
  if (!/^A-\d{4,}$/.test(number)) return null;
  await connectDB();
  const doc = await Layaway.findOne({ number }).lean();
  return doc ? layawayView(doc) : null;
}

// ---------- Préstamos ----------

export type LoanView = {
  number: string;
  seller: string;
  person: { name: string; phone: string };
  items: ItemView[];
  total: number;
  status: "lent" | "returned" | "sold";
  lentDay: string;
  days: number; // días desde que se prestó
  sale: string;
  notes: string;
};

function loanView(l: LoanDoc): LoanView {
  return {
    number: l.number,
    seller: l.seller?.name ?? "",
    person: { name: l.person?.name ?? "", phone: l.person?.phone ?? "" },
    items: l.items.map(itemView),
    total: l.total,
    status: l.status === "returned" || l.status === "sold" ? l.status : "lent",
    lentDay: l.lentDay,
    days: daysBetween(l.lentDay, storeDay()),
    sale: l.sale ?? "",
    notes: l.notes ?? "",
  };
}

export async function listLoans(status: LoanView["status"]): Promise<LoanView[]> {
  await connectDB();
  const docs = await Loan.find({ status })
    .sort(status === "lent" ? { lentDay: 1 } : { updatedAt: -1 })
    .limit(200)
    .lean();
  return docs.map(loanView);
}

export async function countOpen() {
  await connectDB();
  const [layaways, overdue, loans] = await Promise.all([
    Layaway.countDocuments({ status: "active" }),
    Layaway.countDocuments({ status: "active", dueDay: { $lt: storeDay() } }),
    Loan.countDocuments({ status: "lent" }),
  ]);
  return { layaways, overdue, loans };
}

// ---------- Cambios ----------

export type ExchangeLine = ItemView & { index: number; product: string; unitPaid: number; exchanged: number; remaining: number };
export type ExchangeSource = {
  kind: "sale" | "order";
  number: string;
  customer: string;
  day: string;
  daysSince: number;
  allowed: boolean; // dentro del plazo y en un estado que se puede cambiar
  reason: string; // por qué no se puede (si no)
  lines: ExchangeLine[];
};

// Venta (V-0001) o pedido web (LM-0001) con lo que queda por cambiar de cada prenda
export async function getExchangeSource(raw: string): Promise<ExchangeSource | null> {
  const number = raw.trim().toUpperCase();
  await connectDB();
  let base: Omit<ExchangeSource, "lines" | "daysSince" | "allowed" | "reason"> & { reason: string };
  let items: { product: unknown; name: string; color?: string | null; size?: string | null; qty: number; unitPrice: number; image?: string | null }[];
  let ratio = 1; // descuento de la venta repartido en cada prenda
  if (/^V-\d{4,}$/.test(number)) {
    const s = await Sale.findOne({ number }).lean();
    if (!s) return null;
    items = s.items;
    ratio = s.subtotal > 0 ? s.total / s.subtotal : 1;
    base = { kind: "sale", number, customer: s.customer?.name ?? "", day: s.day, reason: "" };
  } else if (/^LM-\d{4,}$/.test(number)) {
    const o = await Order.findOne({ number }).lean();
    if (!o) return null;
    items = o.items;
    const ok = isOrderStatus(o.status) && STOCK_TAKEN.includes(o.status);
    base = { kind: "order", number, customer: o.customer?.name ?? "", day: storeDay(o.createdAt), reason: ok ? "" : "El pedido web aún no se ha empacado o fue cancelado." };
  } else return null;

  const done = await Exchange.find({ "origin.number": number }).select("origin.line returned.qty").lean();
  const daysSince = daysBetween(base.day, storeDay());
  const late = daysSince > EXCHANGE_DAYS;
  return {
    ...base,
    daysSince,
    allowed: !late && !base.reason,
    reason: late ? `Pasaron ${daysSince} días: el plazo para cambios es de ${EXCHANGE_DAYS} días.` : base.reason,
    lines: items.map((i, index) => {
      const exchanged = done.filter((e) => e.origin?.line === index).reduce((n, e) => n + (e.returned?.qty ?? 0), 0);
      return { ...itemView(i), index, product: String(i.product), unitPaid: Math.round(i.unitPrice * ratio), exchanged, remaining: i.qty - exchanged };
    }),
  };
}

export type ExchangeView = {
  number: string;
  origin: { kind: "sale" | "order"; number: string; line: number };
  customer: string;
  seller: string;
  returned: ItemView;
  returnedValue: number;
  newItems: ItemView[];
  newTotal: number;
  difference: number;
  method: PaymentMethod | "";
  received: number;
  day: string;
  at: number;
};

function exchangeView(e: ExchangeDoc & { createdAt?: Date }): ExchangeView {
  return {
    number: e.number,
    origin: { kind: e.origin?.kind === "order" ? "order" : "sale", number: e.origin?.number ?? "", line: e.origin?.line ?? 0 },
    customer: e.customer ?? "",
    seller: e.seller?.name ?? "",
    returned: itemView(e.returned!),
    returnedValue: e.returnedValue,
    newItems: e.newItems.map(itemView),
    newTotal: e.newTotal,
    difference: e.difference,
    method: isPaymentMethod(e.method) ? e.method : "",
    received: e.received ?? 0,
    day: e.day,
    at: e.createdAt?.getTime() ?? 0,
  };
}

export async function listExchanges(filter: { origin?: string | string[]; day?: string } = {}): Promise<ExchangeView[]> {
  await connectDB();
  const origin = typeof filter.origin === "string" ? filter.origin : filter.origin ? { $in: filter.origin } : undefined;
  const q = origin ? { "origin.number": origin } : filter.day ? { day: filter.day } : {};
  const docs = await Exchange.find(q).sort({ createdAt: -1 }).limit(origin ? 500 : 50).lean();
  return docs.map(exchangeView);
}

export async function getExchange(number: string): Promise<ExchangeView | null> {
  if (!/^C-\d{4,}$/.test(number)) return null;
  await connectDB();
  const doc = await Exchange.findOne({ number }).lean();
  return doc ? exchangeView(doc) : null;
}

// Prendas de una venta como quedaron tras los cambios: la cambiada se muestra como la nueva.
// La venta guardada no se modifica (decisión de la dueña): el historial queda en `exchanges`.
export type ShownItem = ItemView & { exchange?: { number: string; from: string } };
export function applyExchanges(items: ItemView[], exchanges: ExchangeView[]): ShownItem[] {
  return items.flatMap((item, index) => {
    const done = exchanges.filter((e) => e.origin.line === index).reverse(); // del más viejo al más nuevo
    const left = item.qty - done.reduce((n, e) => n + e.returned.qty, 0);
    const from = [item.name, item.color, item.size && `T. ${item.size}`].filter(Boolean).join(" ");
    return [
      ...(left > 0 ? [{ ...item, qty: left }] : []),
      ...done.flatMap((e) => e.newItems.map((n) => ({ ...n, exchange: { number: e.number, from } }))),
    ];
  });
}

// Ventas de la tienda y pedidos web de un mes (AAAA-MM), para elegir qué cambiar
export type ExchangeCandidate = {
  kind: "sale" | "order";
  number: string;
  day: string;
  at: number;
  customer: string;
  total: number;
  units: number;
  image: string;
  daysSince: number;
  allowed: boolean;
  reason: string;
};

export async function listExchangeCandidates(month: string): Promise<ExchangeCandidate[]> {
  await connectDB();
  const next = addDays(`${month}-28`, 4).slice(0, 7); // primer día del mes siguiente
  const [sales, orders] = await Promise.all([
    Sale.find({ day: { $gte: `${month}-01`, $lt: `${next}-01` } }).sort({ soldAt: -1 }).limit(300).lean(),
    Order.find({ createdAt: { $gte: startOfStoreDay(`${month}-01`), $lt: startOfStoreDay(`${next}-01`) }, status: { $ne: "cancelled" } })
      .sort({ createdAt: -1 })
      .limit(300)
      .lean(),
  ]);
  const today = storeDay();
  const check = (day: string, extra = "") => {
    const daysSince = daysBetween(day, today);
    const late = daysSince > EXCHANGE_DAYS;
    return { daysSince, allowed: !late && !extra, reason: late ? "Fuera de plazo" : extra };
  };
  const list: ExchangeCandidate[] = [
    ...sales.map((s) => ({
      kind: "sale" as const,
      number: s.number,
      day: s.day,
      at: s.soldAt?.getTime() ?? 0,
      customer: s.customer?.name ?? "",
      total: s.total,
      units: s.items.reduce((n, i) => n + i.qty, 0),
      image: s.items[0]?.image ?? "",
      ...check(s.day),
    })),
    ...orders.map((o) => {
      const day = storeDay(o.createdAt);
      const packed = isOrderStatus(o.status) && STOCK_TAKEN.includes(o.status);
      return {
        kind: "order" as const,
        number: o.number,
        day,
        at: o.createdAt.getTime(),
        customer: o.customer?.name ?? "",
        total: o.total,
        units: o.items.reduce((n, i) => n + i.qty, 0),
        image: o.items[0]?.image ?? "",
        ...check(day, packed ? "" : "Aún sin empacar"),
      };
    }),
  ];
  // Sin prendas por cambiar (ya se cambiaron todas): no se listan de nuevo
  const done = await Exchange.find({ "origin.number": { $in: list.map((c) => c.number) } }).select("origin.number returned.qty").lean();
  return list
    .map((c) => ({ ...c, units: c.units - done.filter((e) => e.origin?.number === c.number).reduce((n, e) => n + (e.returned?.qty ?? 0), 0) }))
    .filter((c) => c.units > 0)
    .sort((a, b) => b.at - a.at);
}

// Resumen del día: tienda física por método (ventas + abonos), saldo a favor aparte y pedidos web aparte
export async function getDaySummary(day: string, from: Date, to: Date) {
  const sales = await listSales(day);
  await connectDB();
  const [web, withPayments, open, exchanges] = await Promise.all([
    Order.find({ createdAt: { $gte: from, $lt: to }, status: { $ne: "cancelled" } }).select("total").lean(),
    Layaway.find({ "payments.day": day }).select("payments").lean(),
    countOpen(),
    listExchanges({ day }),
  ]);
  const byMethod = { cash: 0, nequi: 0, transfer: 0 } as Record<PaymentMethod, number>;
  // Dinero que entró por ventas: total menos lo pagado con saldo a favor
  for (const s of sales) byMethod[s.method] += s.total - s.credit.amount;
  const payments = withPayments.flatMap((l) => l.payments.filter((p) => p.day === day));
  const deposits = { count: payments.length, total: 0 };
  for (const p of payments) {
    if (isPaymentMethod(p.method)) byMethod[p.method] += p.amount;
    deposits.total += p.amount;
  }
  // Cambios: no son ventas nuevas; solo entra la diferencia cobrada
  for (const e of exchanges) if (e.method && e.difference) byMethod[e.method] += e.difference;
  const differences = exchanges.reduce((t, e) => t + e.difference, 0);
  const salesTotal = sales.reduce((t, s) => t + s.total, 0);
  const creditUsed = sales.reduce((t, s) => t + s.credit.amount, 0);
  return {
    sales,
    count: sales.length,
    units: sales.reduce((n, s) => n + s.items.reduce((m, i) => m + i.qty, 0), 0),
    total: salesTotal,
    discounts: sales.reduce((t, s) => t + s.discount.amount, 0),
    deliveries: sales.filter((s) => s.delivery.enabled).length,
    creditUsed,
    deposits,
    exchanges: { count: exchanges.length, differences },
    cash: salesTotal - creditUsed + deposits.total + differences, // dinero que entró en total
    byMethod,
    open,
    web: { count: web.length, total: web.reduce((t, o) => t + o.total, 0) },
  };
}

// Último cierre de caja del día (puede haber varios si se cerró de nuevo)
export type ClosingView = {
  at: number;
  closedBy: string;
  base: number;
  expectedCash: number;
  countedCash: number;
  difference: number;
  byMethod: Record<PaymentMethod, number>;
  sources: { sales: number; deposits: number; exchanges: number };
  total: number;
  notes: string;
  count: number; // cuántas veces se cerró este día
};

export async function getLastClosing(day: string): Promise<ClosingView | null> {
  await connectDB();
  const [doc, count] = await Promise.all([CashClosing.findOne({ day }).sort({ createdAt: -1 }).lean(), CashClosing.countDocuments({ day })]);
  if (!doc) return null;
  return {
    at: doc.createdAt.getTime(),
    closedBy: doc.closedBy?.name ?? "",
    base: doc.base,
    expectedCash: doc.expectedCash,
    countedCash: doc.countedCash,
    difference: doc.difference,
    byMethod: { cash: doc.byMethod?.cash ?? 0, nequi: doc.byMethod?.nequi ?? 0, transfer: doc.byMethod?.transfer ?? 0 },
    sources: { sales: doc.sources?.sales ?? 0, deposits: doc.sources?.deposits ?? 0, exchanges: doc.sources?.exchanges ?? 0 },
    total: doc.total,
    notes: doc.notes ?? "",
    count,
  };
}
