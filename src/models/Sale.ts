import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { PAYMENT_METHODS } from "@/lib/posConfig";

// Venta en la tienda física (punto de venta). Las prendas son una copia del momento de la venta.
export const saleItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    color: { type: String, default: "" },
    size: { type: String, default: "" },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }, // precio de la tienda al vender
    image: { type: String, default: "" },
  },
  { _id: false }
);

const saleSchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // V-0001
    seller: { id: { type: Schema.Types.ObjectId, ref: "User" }, name: String },
    items: { type: [saleItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: {
      type: { type: String, enum: ["", "amount", "percent"], default: "" },
      value: { type: Number, default: 0, min: 0 },
      amount: { type: Number, default: 0, min: 0 }, // pesos descontados
    },
    total: { type: Number, required: true, min: 0 },
    method: { type: String, enum: Object.keys(PAYMENT_METHODS), required: true },
    received: { type: Number, default: 0 }, // efectivo recibido (para el vuelto)
    customer: { name: { type: String, default: "" }, phone: { type: String, default: "" } },
    delivery: {
      enabled: { type: Boolean, default: false },
      address: { type: String, default: "" },
      neighborhood: { type: String, default: "" },
      city: { type: String, default: "" },
      notes: { type: String, default: "" },
    },
    // Saldo a favor (de un apartado vencido) usado en esta venta: no es dinero nuevo en caja
    credit: { layaway: { type: String, default: "" }, amount: { type: Number, default: 0, min: 0 } },
    soldAt: { type: Date, required: true },
    day: { type: String, required: true, index: true }, // "AAAA-MM-DD" de la tienda (resumen del día)
    source: { type: String, enum: ["counter", "loan", "layaway"], default: "counter" },
  },
  { timestamps: true }
);

export type SaleDoc = InferSchemaType<typeof saleSchema>;

export const Sale: Model<SaleDoc> = (models.Sale as Model<SaleDoc>) ?? model<SaleDoc>("Sale", saleSchema);
