import "server-only";
import { connectDB } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import { isOrderStatus, type OrderStatus } from "@/lib/orderStatus";
import { Order, type OrderDoc } from "@/models/Order";

export type OrderItem = { productId: string; name: string; color: string; size: string; qty: number; unitPrice: number; image: string };

export type OrderView = {
  number: string;
  createdAt: number;
  status: OrderStatus;
  estimatedAt: number | null;
  customer: { name: string; phone: string; city: string; neighborhood: string; address: string; notes: string };
  items: OrderItem[];
  total: number;
  history: { status: OrderStatus; at: number }[];
};

function toView(o: OrderDoc & { createdAt?: Date }): OrderView {
  const c = o.customer ?? { name: "", phone: "", city: "", neighborhood: "", address: "", notes: "" };
  return {
    number: o.number,
    createdAt: o.createdAt?.getTime() ?? 0,
    status: isOrderStatus(o.status) ? o.status : "pending",
    estimatedAt: o.estimatedAt ? o.estimatedAt.getTime() : null,
    customer: {
      name: c.name,
      phone: c.phone,
      city: c.city,
      neighborhood: c.neighborhood,
      address: c.address,
      notes: c.notes ?? "",
    },
    items: o.items.map((i) => ({
      productId: String(i.product),
      name: i.name,
      color: i.color ?? "",
      size: i.size ?? "",
      qty: i.qty,
      unitPrice: i.unitPrice,
      image: i.image ?? "",
    })),
    total: o.total,
    history: (o.history ?? [])
      .filter((h) => isOrderStatus(h.status))
      .map((h) => ({ status: h.status as OrderStatus, at: h.at ? new Date(h.at).getTime() : 0 })),
  };
}

const NUMBER = /^LM-\d{4,}$/;

// Pedidos del cliente (más recientes primero)
export async function getMyOrders(userId: string): Promise<OrderView[]> {
  await connectDB();
  const docs = await Order.find({ user: userId }).sort({ createdAt: -1 }).lean();
  return docs.map(toView);
}

// Un pedido para la página del cliente: solo si es suyo (o si es admin). null = no existe o no es suyo.
export async function getOrderFor(number: string, user: CurrentUser): Promise<OrderView | null> {
  if (!NUMBER.test(number)) return null;
  await connectDB();
  const doc = await Order.findOne(user.role === "admin" ? { number } : { number, user: user.id }).lean();
  return doc ? toView(doc) : null;
}

// ---- Solo admin (las páginas que lo usan llaman a requireAdmin) ----

export async function listOrders(status?: OrderStatus): Promise<OrderView[]> {
  await connectDB();
  const docs = await Order.find(status ? { status } : {}).sort({ createdAt: -1 }).lean();
  return docs.map(toView);
}

export async function countOrdersByStatus(): Promise<Partial<Record<OrderStatus, number>>> {
  await connectDB();
  const rows = await Order.aggregate<{ _id: OrderStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}

export async function getOrder(number: string): Promise<OrderView | null> {
  if (!NUMBER.test(number)) return null;
  await connectDB();
  const doc = await Order.findOne({ number }).lean();
  return doc ? toView(doc) : null;
}
