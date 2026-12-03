import { formatStoreDate } from "@/lib/dates";

// Estados del pedido (sin dependencias de servidor: se usa también en componentes cliente)
export const ORDER_STATUSES = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  packed: "Empacado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
} as const;

export type OrderStatus = keyof typeof ORDER_STATUSES;

// Línea de tiempo que ve el cliente (Cancelado va aparte)
export const TIMELINE: OrderStatus[] = ["pending", "confirmed", "packed", "shipped", "delivered"];

// Desde estos estados el stock ya está descontado (se descuenta al pasar a Empacado o más)
export const STOCK_TAKEN: OrderStatus[] = ["packed", "shipped", "delivered"];

export const STATUS_TONE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-sky-100 text-sky-900",
  packed: "bg-violet-100 text-violet-900",
  shipped: "bg-blue-100 text-blue-900",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-stone-200 text-stone-700",
};

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === "string" && Object.hasOwn(ORDER_STATUSES, v);
}

// Mensaje de WhatsApp para avisarle al cliente el estado de su pedido
export function statusMessage(o: { number: string; status: OrderStatus; estimatedAt: number | null; customer: { name: string } }): string {
  const first = o.customer.name.split(" ")[0];
  const eta = o.estimatedAt ? ` Entrega estimada: ${formatStoreDate(new Date(o.estimatedAt))}.` : "";
  const text: Record<OrderStatus, string> = {
    pending: `recibimos tu pedido ${o.number} y está pendiente de confirmación.`,
    confirmed: `tu pedido ${o.number} fue confirmado.${eta}`,
    packed: `tu pedido ${o.number} ya está empacado.${eta}`,
    shipped: `tu pedido ${o.number} va en camino.${eta}`,
    delivered: `tu pedido ${o.number} fue entregado. ¡Gracias por comprar en LudyMar!`,
    cancelled: `tu pedido ${o.number} fue cancelado. Escríbenos si tienes dudas.`,
  };
  return `Hola ${first}, ${text[o.status]} Puedes ver el detalle en "Mis compras" de LudyMar.`;
}
