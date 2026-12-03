import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Cierre de caja de un día de la tienda física. Se puede cerrar varias veces el mismo día
// (si hubo movimientos después); vale el último. Solo se cuenta el efectivo.
const cashClosingSchema = new Schema(
  {
    day: { type: String, required: true, index: true }, // AAAA-MM-DD
    closedBy: { id: { type: Schema.Types.ObjectId, ref: "User" }, name: String },
    base: { type: Number, default: 0, min: 0 }, // efectivo con que abrió la caja
    expectedCash: { type: Number, required: true }, // base + efectivo recibido del día
    countedCash: { type: Number, required: true, min: 0 },
    difference: { type: Number, required: true }, // contado − esperado (negativo = falta)
    byMethod: { cash: Number, nequi: Number, transfer: Number },
    sources: { sales: Number, deposits: Number, exchanges: Number },
    total: { type: Number, required: true }, // total recibido del día (todos los métodos)
    notes: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true }
);

export type CashClosingDoc = InferSchemaType<typeof cashClosingSchema>;

export const CashClosing: Model<CashClosingDoc> =
  (models.CashClosing as Model<CashClosingDoc>) ?? model<CashClosingDoc>("CashClosing", cashClosingSchema);
