import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { PAYMENT_METHODS } from "@/lib/posConfig";
import { saleItemSchema } from "@/models/Sale";

// Cambio de una prenda vendida (en la tienda o en la web) por otra de igual o mayor valor.
// No es una venta nueva: en el resumen solo cuenta la diferencia cobrada.
const exchangeSchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // C-0001
    seller: { id: { type: Schema.Types.ObjectId, ref: "User" }, name: String },
    origin: {
      kind: { type: String, enum: ["sale", "order"], required: true },
      number: { type: String, required: true, index: true }, // V-0001 o LM-0001
      line: { type: Number, required: true, min: 0 }, // posición de la prenda en la venta/pedido
    },
    customer: { type: String, default: "" },
    returned: { type: saleItemSchema, required: true }, // unitPrice = lo que se pagó por unidad
    returnedValue: { type: Number, required: true, min: 0 },
    newItems: { type: [saleItemSchema], required: true },
    newTotal: { type: Number, required: true, min: 0 },
    difference: { type: Number, required: true, min: 0 }, // lo que pagó el cliente
    method: { type: String, enum: ["", ...Object.keys(PAYMENT_METHODS)], default: "" },
    received: { type: Number, default: 0 },
    day: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

export type ExchangeDoc = InferSchemaType<typeof exchangeSchema>;

export const Exchange: Model<ExchangeDoc> = (models.Exchange as Model<ExchangeDoc>) ?? model<ExchangeDoc>("Exchange", exchangeSchema);
