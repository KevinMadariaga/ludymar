// Datos fijos del punto de venta (sin dependencias de servidor)
export const PAYMENT_METHODS = { cash: "Efectivo", nequi: "Nequi", transfer: "Transferencia" } as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
export const isPaymentMethod = (v: unknown): v is PaymentMethod => typeof v === "string" && Object.hasOwn(PAYMENT_METHODS, v);

export type DiscountType = "" | "amount" | "percent";

// Descuento de la venta (un valor fijo o un porcentaje), nunca mayor que el subtotal
export function discountAmount(subtotal: number, type: DiscountType, value: number): number {
  if (!value || value < 0) return 0;
  const raw = type === "percent" ? Math.round((subtotal * Math.min(value, 100)) / 100) : type === "amount" ? Math.round(value) : 0;
  return Math.min(raw, subtotal);
}

// Días para hacer un cambio desde la compra
export const EXCHANGE_DAYS = 15;
