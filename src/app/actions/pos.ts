"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPosUser, type CurrentUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { addDays, isYmd, startOfStoreDay, storeDay } from "@/lib/dates";
import { discountAmount, isPaymentMethod, type DiscountType } from "@/lib/posConfig";
import { getDaySummary, getExchangeSource } from "@/lib/pos";
import { getProduct } from "@/lib/products";
import { moveStock } from "@/lib/stock";
import { CashClosing } from "@/models/CashClosing";
import { Counter } from "@/models/Counter";
import { Exchange } from "@/models/Exchange";
import { Layaway } from "@/models/Layaway";
import { Loan } from "@/models/Loan";
import { Sale } from "@/models/Sale";

export type PosActionState = { ok: boolean; message: string } | null;

const NOT_POS = { ok: false, message: "Debes ingresar como vendedor." } as const;
const str = (v: FormDataEntryValue | null, max = 200) => String(v ?? "").trim().slice(0, max);
const money = (v: FormDataEntryValue | null) => Math.round(Number(v || 0));

async function nextNumber(prefix: string, key: string) {
  const c = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `${prefix}-${String(c.seq).padStart(4, "0")}`;
}

function refresh() {
  revalidatePath("/pos", "layout");
  revalidatePath("/");
}

type Item = { product: string; name: string; color: string; size: string; qty: number; unitPrice: number; image: string };

// Prendas del formulario con precios y datos de la BD (nunca del navegador)
async function buildItems(formData: FormData): Promise<{ items: Item[] } | { error: string }> {
  let lines: { productId?: unknown; color?: unknown; size?: unknown; qty?: unknown }[];
  try {
    lines = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "No se pudieron leer las prendas." };
  }
  if (!Array.isArray(lines) || lines.length === 0) return { error: "Agrega al menos una prenda." };
  if (lines.length > 50) return { error: "Máximo 50 prendas distintas." };
  const items: Item[] = [];
  for (const l of lines) {
    const qty = Number(l?.qty);
    if (typeof l?.productId !== "string" || !Number.isInteger(qty) || qty < 1 || qty > 100) return { error: "Las prendas tienen datos no válidos." };
    const p = await getProduct(l.productId);
    if (!p) return { error: "Un producto ya no existe." };
    const size = typeof l.size === "string" ? l.size : "";
    const color = p.colors.find((c) => c.name === l.color);
    if (p.sizeStock.length && !p.sizeStock.some((s) => s.size === size)) return { error: `Elige una talla válida para "${p.name}".` };
    items.push({ product: p.id, name: p.name, color: color?.name ?? "", size, qty, unitPrice: p.finalPrice, image: color?.images[0] ?? p.images[0] ?? "" });
  }
  return { items };
}

const sum = (items: Item[]) => items.reduce((t, i) => t + i.unitPrice * i.qty, 0);
const who = (u: CurrentUser) => ({ id: u.id, name: u.name });

// Un solo envío desde la pantalla de venta: según el modo es venta, apartado o préstamo
export async function submitPos(prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const mode = formData.get("mode");
  if (mode === "layaway") return createLayaway(prev, formData);
  if (mode === "loan") return createLoan(prev, formData);
  if (mode === "exchange") return createExchange(prev, formData);
  return createSale(prev, formData);
}

// ---------- Ventas ----------

export async function createSale(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;

  const method = str(formData.get("method"));
  if (!isPaymentMethod(method)) return { ok: false, message: "Elige el método de pago." };
  const today = storeDay();
  // Solo el admin puede registrar una venta con fecha pasada; el vendedor siempre vende hoy
  const day = seller.role === "admin" ? str(formData.get("day"), 10) || today : today;
  if (!isYmd(day) || day > today) return { ok: false, message: "La fecha de la venta no es válida (no puede ser futura)." };

  const discountType = str(formData.get("discountType")) as DiscountType;
  if (!["", "amount", "percent"].includes(discountType)) return { ok: false, message: "Descuento no válido." };
  const discountValue = Number(formData.get("discountValue") || 0);
  if (!Number.isFinite(discountValue) || discountValue < 0) return { ok: false, message: "Descuento no válido." };
  if (discountType === "percent" && discountValue > 100) return { ok: false, message: "El descuento no puede pasar de 100 %." };

  const delivery = {
    enabled: formData.get("delivery") === "on",
    address: str(formData.get("address"), 120),
    neighborhood: str(formData.get("neighborhood"), 60),
    city: str(formData.get("city"), 60),
    notes: str(formData.get("notes"), 300),
  };
  const customer = { name: str(formData.get("customerName"), 80), phone: str(formData.get("customerPhone"), 20) };
  if (delivery.enabled && (!customer.name || !customer.phone || !delivery.address)) {
    return { ok: false, message: "Para un domicilio escribe nombre, celular y dirección del cliente." };
  }

  const built = await buildItems(formData);
  if ("error" in built) return { ok: false, message: built.error };
  const { items } = built;
  const subtotal = sum(items);
  const amount = discountAmount(subtotal, discountType, discountValue);
  const total = subtotal - amount;

  await connectDB();
  // Saldo a favor de un apartado (opcional): se usa hasta cubrir el total
  const creditNumber = str(formData.get("credit"), 12).toUpperCase();
  let credit = { layaway: "", amount: 0 };
  if (creditNumber) {
    const l = await Layaway.findOne({ number: creditNumber, status: "credit" }).select("creditLeft").lean();
    if (!l || l.creditLeft <= 0) return { ok: false, message: `El apartado ${creditNumber} no tiene saldo a favor.` };
    const use = Math.min(l.creditLeft, total);
    // Condicional: si otro lo usó al mismo tiempo, no se descuenta dos veces
    const res = await Layaway.updateOne({ number: creditNumber, status: "credit", creditLeft: l.creditLeft }, { $inc: { creditLeft: -use } });
    if (res.modifiedCount === 0) return { ok: false, message: "El saldo a favor cambió. Inténtalo de nuevo." };
    credit = { layaway: creditNumber, amount: use };
  }
  const toPay = total - credit.amount;
  const received = method === "cash" ? money(formData.get("received")) : 0;
  const undoCredit = () => (credit.amount ? Layaway.updateOne({ number: credit.layaway }, { $inc: { creditLeft: credit.amount } }) : null);
  if (method === "cash" && received && received < toPay) {
    await undoCredit();
    return { ok: false, message: "El efectivo recibido es menor que lo que falta por pagar." };
  }

  const stockError = await moveStock(items, -1);
  if (stockError) {
    await undoCredit();
    return { ok: false, message: `${stockError}. Revisa el inventario.` };
  }

  let number;
  try {
    number = await nextNumber("V", "sale");
    await Sale.create({
      number,
      seller: who(seller),
      items,
      subtotal,
      discount: { type: amount ? discountType : "", value: amount ? discountValue : 0, amount },
      total,
      method,
      received,
      customer,
      delivery,
      credit,
      soldAt: day === today ? new Date() : startOfStoreDay(day),
      day,
      source: "counter",
    });
  } catch (err) {
    console.error(err);
    await moveStock(items, 1);
    await undoCredit();
    return { ok: false, message: "No se pudo guardar la venta. Inténtalo de nuevo." };
  }

  refresh();
  redirect(`/pos/ventas/${number}?nueva=1${formData.get("ticket") === "on" ? "&ticket=1" : ""}`);
}

// Saldo a favor disponible de un apartado (para mostrarlo antes de cobrar)
export async function lookupCredit(number: string): Promise<{ ok: boolean; message: string; amount?: number; name?: string }> {
  if (!(await getPosUser())) return NOT_POS;
  const n = number.trim().toUpperCase();
  if (!/^A-\d{4,}$/.test(n)) return { ok: false, message: "Escribe el número del apartado, p. ej. A-0001." };
  await connectDB();
  const l = await Layaway.findOne({ number: n }).select("status creditLeft customer").lean();
  if (!l || l.status !== "credit" || l.creditLeft <= 0) return { ok: false, message: "Ese apartado no tiene saldo a favor." };
  return { ok: true, message: "", amount: l.creditLeft, name: l.customer?.name ?? "" };
}

// ---------- Apartados ----------

export async function createLayaway(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;
  const customer = { name: str(formData.get("customerName"), 80), phone: str(formData.get("customerPhone"), 20) };
  if (!customer.name || !customer.phone) return { ok: false, message: "Escribe nombre y celular del cliente." };
  const method = str(formData.get("method"));
  if (!isPaymentMethod(method)) return { ok: false, message: "Elige el método de pago del abono." };
  const days = Number(formData.get("days"));
  if (!Number.isInteger(days) || days < 1 || days > 180) return { ok: false, message: "El plazo debe estar entre 1 y 180 días." };

  const built = await buildItems(formData);
  if ("error" in built) return { ok: false, message: built.error };
  const { items } = built;
  const total = sum(items);
  const deposit = money(formData.get("deposit"));
  if (deposit < 1) return { ok: false, message: "Escribe el valor del abono." };
  if (deposit > total) return { ok: false, message: "El abono no puede ser mayor que el total." };

  await connectDB();
  const stockError = await moveStock(items, -1);
  if (stockError) return { ok: false, message: `${stockError}. Revisa el inventario.` };

  let number;
  const today = storeDay();
  try {
    number = await nextNumber("A", "layaway");
    await Layaway.create({
      number,
      seller: who(seller),
      customer,
      items,
      total,
      payments: [{ amount: deposit, method, at: new Date(), day: today }],
      dueDay: addDays(today, days),
      notes: str(formData.get("notes"), 300),
    });
  } catch (err) {
    console.error(err);
    await moveStock(items, 1);
    return { ok: false, message: "No se pudo guardar el apartado. Inténtalo de nuevo." };
  }
  refresh();
  redirect(`/pos/apartados/${number}?nuevo=1`);
}

export async function addLayawayPayment(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  if (!(await getPosUser())) return NOT_POS;
  const number = str(formData.get("number"), 12);
  const amount = money(formData.get("amount"));
  const method = str(formData.get("method"));
  if (!isPaymentMethod(method)) return { ok: false, message: "Elige el método de pago." };
  if (amount < 1) return { ok: false, message: "Escribe el valor del abono." };
  await connectDB();
  const l = await Layaway.findOne({ number, status: "active" }).select("total payments").lean();
  if (!l) return { ok: false, message: "El apartado no está activo." };
  const paid = l.payments.reduce((t, p) => t + p.amount, 0);
  if (amount > l.total - paid) return { ok: false, message: "El abono es mayor que el saldo pendiente." };
  // Condicional al número de abonos leído: dos abonos simultáneos no pasan el total
  const res = await Layaway.updateOne(
    { number, status: "active", payments: { $size: l.payments.length } },
    { $push: { payments: { amount, method, at: new Date(), day: storeDay() } } }
  );
  if (res.modifiedCount === 0) return { ok: false, message: "El apartado cambió. Recarga e inténtalo de nuevo." };
  refresh();
  return { ok: true, message: amount === l.total - paid ? "Abono registrado. Ya está pagado: puedes entregarlo." : "Abono registrado." };
}

// Entregar: solo con el saldo en cero (el stock ya salió al apartar)
export async function deliverLayaway(formData: FormData): Promise<void> {
  if (!(await getPosUser())) return;
  const number = str(formData.get("number"), 12);
  await connectDB();
  const l = await Layaway.findOne({ number, status: "active" }).select("total payments").lean();
  if (!l || l.payments.reduce((t, p) => t + p.amount, 0) < l.total) return;
  await Layaway.updateOne({ number, status: "active" }, { $set: { status: "delivered", closedAt: new Date() } });
  refresh();
}

// Vencido o cancelado: las prendas vuelven al stock y lo abonado queda como saldo a favor
export async function layawayToCredit(formData: FormData): Promise<void> {
  if (!(await getPosUser())) return;
  const number = str(formData.get("number"), 12);
  await connectDB();
  const l = await Layaway.findOne({ number, status: "active" }).lean();
  if (!l) return;
  const paid = l.payments.reduce((t, p) => t + p.amount, 0);
  const res = await Layaway.updateOne({ number, status: "active" }, { $set: { status: "credit", creditLeft: paid, closedAt: new Date() } });
  if (res.modifiedCount) await moveStock(l.items, 1);
  refresh();
}

// ---------- Préstamos ----------

export async function createLoan(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;
  const person = { name: str(formData.get("customerName"), 80), phone: str(formData.get("customerPhone"), 20) };
  if (!person.name || !person.phone) return { ok: false, message: "Escribe nombre y celular de quien se lleva las prendas." };
  const built = await buildItems(formData);
  if ("error" in built) return { ok: false, message: built.error };
  const { items } = built;

  await connectDB();
  const stockError = await moveStock(items, -1);
  if (stockError) return { ok: false, message: `${stockError}. Revisa el inventario.` };
  let number;
  try {
    number = await nextNumber("P", "loan");
    await Loan.create({ number, seller: who(seller), person, items, total: sum(items), lentDay: storeDay(), notes: str(formData.get("notes"), 300) });
  } catch (err) {
    console.error(err);
    await moveStock(items, 1);
    return { ok: false, message: "No se pudo guardar el préstamo. Inténtalo de nuevo." };
  }
  refresh();
  redirect(`/pos/prestamos?nuevo=${number}`);
}

// Devuelto: las prendas vuelven al stock
export async function returnLoan(formData: FormData): Promise<void> {
  if (!(await getPosUser())) return;
  const number = str(formData.get("number"), 12);
  await connectDB();
  const l = await Loan.findOneAndUpdate({ number, status: "lent" }, { $set: { status: "returned", closedAt: new Date() } }).lean();
  if (l) await moveStock(l.items, 1);
  refresh();
}

// Vendido: se registra la venta (el stock ya salió al prestar)
export async function sellLoan(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;
  const number = str(formData.get("number"), 12);
  const method = str(formData.get("method"));
  if (!isPaymentMethod(method)) return { ok: false, message: "Elige el método de pago." };
  await connectDB();
  const loan = await Loan.findOneAndUpdate({ number, status: "lent" }, { $set: { status: "sold", closedAt: new Date() } }, { new: true }).lean();
  if (!loan) return { ok: false, message: "El préstamo ya no está activo." };
  const received = method === "cash" ? money(formData.get("received")) : 0;
  let saleNumber;
  try {
    saleNumber = await nextNumber("V", "sale");
    await Sale.create({
      number: saleNumber,
      seller: who(seller),
      items: loan.items,
      subtotal: loan.total,
      total: loan.total,
      method,
      received: received >= loan.total ? received : 0,
      customer: { name: loan.person?.name ?? "", phone: loan.person?.phone ?? "" },
      soldAt: new Date(),
      day: storeDay(),
      source: "loan",
    });
    await Loan.updateOne({ number }, { $set: { sale: saleNumber } });
  } catch (err) {
    console.error(err);
    await Loan.updateOne({ number }, { $set: { status: "lent" }, $unset: { closedAt: 1 } });
    return { ok: false, message: "No se pudo registrar la venta. Inténtalo de nuevo." };
  }
  refresh();
  redirect(`/pos/ventas/${saleNumber}?nueva=1`);
}

// ---------- Cambios ----------

// Cambia una prenda vendida (tienda o web, hasta 15 días) por otra de igual o mayor valor.
// La devuelta vuelve al stock, las nuevas salen; se cobra solo la diferencia.
export async function createExchange(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;
  const source = await getExchangeSource(str(formData.get("doc"), 12));
  if (!source) return { ok: false, message: "No se encontró la venta o el pedido." };
  if (!source.allowed) return { ok: false, message: source.reason };
  const line = source.lines[Number(formData.get("line"))];
  if (!line) return { ok: false, message: "Elige la prenda que se devuelve." };
  // Una prenda por una (decisión de la dueña)
  const qty = 1;
  if (line.remaining < 1) return { ok: false, message: "Esta prenda ya se cambió." };

  const built = await buildItems(formData);
  if ("error" in built) return { ok: false, message: built.error };
  const newItems = built.items;
  if (newItems.length !== 1 || newItems[0].qty !== 1) return { ok: false, message: "El cambio es de una prenda por una." };
  const newTotal = sum(newItems);
  const returnedValue = line.unitPaid * qty;
  if (newTotal < returnedValue) return { ok: false, message: `La prenda nueva debe valer igual o más que la devuelta (${returnedValue.toLocaleString("es-CO")}).` };
  const difference = newTotal - returnedValue;
  const method = str(formData.get("method"));
  if (difference > 0 && !isPaymentMethod(method)) return { ok: false, message: "Elige cómo paga la diferencia." };
  const received = difference > 0 && method === "cash" ? money(formData.get("received")) : 0;
  if (received && received < difference) return { ok: false, message: "El efectivo recibido es menor que la diferencia." };

  const returned = { product: line.product, name: line.name, color: line.color, size: line.size, qty, unitPrice: line.unitPaid, image: line.image };
  await connectDB();
  // Primero salen las nuevas (pueden no alcanzar); luego vuelve la devuelta
  const stockError = await moveStock(newItems, -1);
  if (stockError) return { ok: false, message: `${stockError}. Revisa el inventario.` };
  await moveStock([returned], 1);

  let number;
  try {
    number = await nextNumber("C", "exchange");
    await Exchange.create({
      number,
      seller: who(seller),
      origin: { kind: source.kind, number: source.number, line: line.index },
      customer: source.customer,
      returned,
      returnedValue,
      newItems,
      newTotal,
      difference,
      method: difference > 0 ? method : "",
      received,
      day: storeDay(),
    });
  } catch (err) {
    console.error(err);
    await moveStock(newItems, 1);
    await moveStock([returned], -1);
    return { ok: false, message: "No se pudo guardar el cambio. Inténtalo de nuevo." };
  }
  refresh();
  redirect(`/pos/cambios?hecho=${number}`);
}

// ---------- Cierre de caja ----------

// Cierra la caja de un día: compara el efectivo contado con el esperado (base + efectivo del día).
// Los totales se calculan aquí, nunca con lo que muestra la pantalla.
export async function closeCashRegister(_prev: PosActionState, formData: FormData): Promise<PosActionState> {
  const seller = await getPosUser();
  if (!seller) return NOT_POS;
  const day = str(formData.get("day"), 10);
  if (!isYmd(day) || day > storeDay()) return { ok: false, message: "Día no válido." };
  if (String(formData.get("counted") ?? "") === "") return { ok: false, message: "Escribe el efectivo contado." };
  const base = money(formData.get("base"));
  const counted = money(formData.get("counted"));
  if (base < 0 || counted < 0) return { ok: false, message: "Los valores no pueden ser negativos." };

  const s = await getDaySummary(day, startOfStoreDay(day), startOfStoreDay(addDays(day, 1)));
  const expectedCash = base + s.byMethod.cash;
  try {
    await CashClosing.create({
      day,
      closedBy: who(seller),
      base,
      expectedCash,
      countedCash: counted,
      difference: counted - expectedCash,
      byMethod: s.byMethod,
      sources: { sales: s.total - s.creditUsed, deposits: s.deposits.total, exchanges: s.exchanges.differences },
      total: s.cash,
      notes: str(formData.get("notes"), 300),
    });
  } catch (err) {
    console.error(err);
    return { ok: false, message: "No se pudo guardar el cierre. Inténtalo de nuevo." };
  }
  revalidatePath("/pos/resumen");
  return { ok: true, message: "Caja cerrada." };
}
