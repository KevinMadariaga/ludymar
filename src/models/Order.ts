import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { ORDER_STATUSES } from "@/lib/orderStatus";

// Copia de cada prenda al momento del pedido: el pedido no cambia si después se edita el producto
const itemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    color: { type: String, default: "" },
    size: { type: String, default: "" },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // LM-0001
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // Datos personales: solo los ven el admin y el dueño del pedido
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      city: { type: String, required: true, trim: true, maxlength: 60 },
      neighborhood: { type: String, required: true, trim: true, maxlength: 60 },
      address: { type: String, required: true, trim: true, maxlength: 120 },
      notes: { type: String, trim: true, maxlength: 300, default: "" },
    },
    items: { type: [itemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: Object.keys(ORDER_STATUSES), default: "pending", index: true },
    estimatedAt: { type: Date }, // entrega estimada (la admin la puede cambiar)
    stockTaken: { type: Boolean, default: false }, // stock ya descontado (al pasar a Empacado o más)
    history: { type: [{ status: String, at: Date, _id: false }], default: [] },
  },
  { timestamps: true }
);

export type OrderDoc = InferSchemaType<typeof orderSchema>;

export const Order: Model<OrderDoc> = (models.Order as Model<OrderDoc>) ?? model<OrderDoc>("Order", orderSchema);
