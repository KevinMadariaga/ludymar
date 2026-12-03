"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { addBusinessDays, isYmd, startOfStoreDay, storeDay } from "@/lib/dates";
import { STOCK_TAKEN, isOrderStatus } from "@/lib/orderStatus";
import { getProduct } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { moveStock } from "@/lib/stock";
import { Counter } from "@/models/Counter";
import { Order } from "@/models/Order";
import { Setting } from "@/models/Setting";

export type OrderActionState = {
  ok: boolean;
  message: string;
  prices?: Record<string, number>; // precios actualizados por línea del carrito (clave = key de la línea)
  remove?: string[]; // líneas que ya no se pueden pedir
} | null;

const str = (v: FormDataEntryValue | null, max = 300) => String(v ?? "").trim().slice(0, max);
const MAX_PER_HOUR = 5;

type CartInput = { key: string; productId: string; color?: string; size?: string; qty: number; price: number };

// Server Action: crea el pedido (estado Pendiente). No toca el stock ni envía WhatsApp:
// el stock se descuenta cuando la admin lo pasa a Empacado.
export async function createOrder(_prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Ingresa a tu cuenta para hacer el pedido." };

  const customer = {
    name: str(formData.get("name"), 80),
    phone: str(formData.get("phone"), 20),
    city: str(formData.get("city"), 60),
    neighborhood: str(formData.get("neighborhood"), 60),
    address: str(formData.get("address"), 120),
    notes: str(formData.get("notes"), 300),
  };
  if (!customer.name || !customer.city || !customer.neighborhood || !customer.address) {
    return { ok: false, message: "Completa nombre, ciudad, barrio y dirección." };
  }
  const phoneDigits = customer.phone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) return { ok: false, message: "Escribe un celular válido." };

  let lines: CartInput[];
  try {
    lines = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { ok: false, message: "No se pudo leer el carrito." };
  }
  if (!Array.isArray(lines) || lines.length === 0) return { ok: false, message: "Tu carrito está vacío." };
  if (lines.length > 30) return { ok: false, message: "Máximo 30 productos distintos por pedido." };

  await connectDB();
  const recent = await Order.countDocuments({ user: user.id, createdAt: { $gt: new Date(Date.now() - 3_600_000) } });
  if (recent >= MAX_PER_HOUR) return { ok: false, message: "Ya hiciste varios pedidos en la última hora. Escríbenos por WhatsApp." };

  // Todo se vuelve a calcular con los datos actuales de la BD (nunca con los precios del navegador)
  const items = [];
  const prices: Record<string, number> = {};
  const remove: string[] = [];
  const problems: string[] = [];
  for (const l of lines) {
    const qty = Number(l?.qty);
    if (typeof l?.productId !== "string" || !Number.isInteger(qty) || qty < 1 || qty > 50) {
      return { ok: false, message: "El carrito tiene datos no válidos." };
    }
    const p = await getProduct(l.productId);
    if (!p || p.stock <= 0) {
      remove.push(l.key);
      problems.push(`"${p?.name ?? "Un producto"}" ya no está disponible`);
      continue;
    }
    const color = p.colors.find((c) => c.name === l.color);
    const sizeRow = p.sizeStock.find((s) => s.size === l.size);
    const available = p.sizeStock.length ? (sizeRow?.qty ?? 0) : p.stock;
    if ((l.color && !color) || (p.sizeStock.length && !sizeRow) || available <= 0) {
      remove.push(l.key);
      problems.push(`"${p.name}"${l.size ? ` talla ${l.size}` : ""} ya no está disponible`);
      continue;
    }
    if (qty > available) problems.push(`De "${p.name}"${l.size ? ` talla ${l.size}` : ""} solo quedan ${available}`);
    if (p.finalPrice !== Number(l.price)) {
      prices[l.key] = p.finalPrice;
      problems.push(`El precio de "${p.name}" cambió`);
    }
    items.push({
      product: p.id,
      name: p.name,
      color: color?.name ?? "",
      size: l.size ?? "",
      qty,
      unitPrice: p.finalPrice,
      image: color?.images[0] ?? p.images[0] ?? "",
    });
  }
  if (problems.length) {
    return { ok: false, message: `${problems.join(". ")}. Revisa tu carrito y vuelve a intentarlo.`, prices, remove };
  }

  const settings = await getSettings();
  const counter = await Counter.findOneAndUpdate({ _id: "order" }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  const number = `LM-${String(counter.seq).padStart(4, "0")}`;
  const now = new Date();
  try {
    await Order.create({
      number,
      user: user.id,
      customer,
      items,
      total: items.reduce((t, i) => t + i.unitPrice * i.qty, 0),
      status: "pending",
      estimatedAt: startOfStoreDay(addBusinessDays(storeDay(now), settings.deliveryDays)),
      history: [{ status: "pending", at: now }],
    });
  } catch (err) {
    console.error(err);
    return { ok: false, message: "No se pudo guardar el pedido. Inténtalo de nuevo." };
  }

  revalidatePath("/perfil");
  revalidatePath("/admin", "layout");
  redirect(`/pedido/${number}?nuevo=1`);
}

// Server Action (admin): cambia el estado y la fecha estimada. El stock se descuenta al pasar a
// Empacado/Enviado/Entregado y se devuelve si vuelve a un estado anterior o se cancela.
export async function updateOrder(_prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  if (!(await isAdmin())) return { ok: false, message: "Debes ingresar como administrador." };
  const number = str(formData.get("number"), 20);
  const status = str(formData.get("status"), 20);
  const estimated = str(formData.get("estimatedAt"), 10);
  if (!isOrderStatus(status)) return { ok: false, message: "Estado no válido" };
  if (estimated && !isYmd(estimated)) return { ok: false, message: "Fecha no válida" };

  await connectDB();
  const order = await Order.findOne({ number });
  if (!order) return { ok: false, message: "El pedido ya no existe" };

  const mustTake = STOCK_TAKEN.includes(status);
  if (mustTake && !order.stockTaken) {
    const error = await moveStock(order.items, -1);
    if (error) return { ok: false, message: `${error}. Ajusta el stock o el pedido antes de empacarlo.` };
    order.stockTaken = true;
  } else if (!mustTake && order.stockTaken) {
    await moveStock(order.items, 1);
    order.stockTaken = false;
  }

  if (order.status !== status) {
    order.status = status;
    order.history.push({ status, at: new Date() });
  }
  if (estimated) order.estimatedAt = startOfStoreDay(estimated);
  await order.save();

  revalidatePath("/admin", "layout");
  revalidatePath(`/pedido/${number}`);
  revalidatePath("/perfil");
  revalidatePath("/");
  return { ok: true, message: "Pedido actualizado." };
}

// Server Action (admin): número de WhatsApp de la tienda y días de entrega por defecto
export async function saveSettings(_prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  if (!(await isAdmin())) return { ok: false, message: "Debes ingresar como administrador." };
  const whatsapp = str(formData.get("whatsapp"), 20);
  const digits = whatsapp.replace(/\D/g, "");
  if (whatsapp && (digits.length < 10 || digits.length > 15)) return { ok: false, message: "Escribe el número con indicativo, p. ej. +57 300 123 4567" };
  const deliveryDays = Number(formData.get("deliveryDays"));
  if (!Number.isInteger(deliveryDays) || deliveryDays < 1 || deliveryDays > 60) return { ok: false, message: "Los días de entrega deben estar entre 1 y 60" };

  await connectDB();
  await Setting.updateOne({ _id: "store" }, { $set: { whatsapp, deliveryDays } }, { upsert: true, runValidators: true });
  revalidatePath("/", "layout");
  return { ok: true, message: "Ajustes guardados." };
}
