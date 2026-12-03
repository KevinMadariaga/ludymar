import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { PAYMENT_METHODS } from "@/lib/posConfig";
import { saleItemSchema } from "@/models/Sale";

// Apartado: el cliente abona, la prenda sale del stock y se entrega al pagar el saldo.
// Si vence o se cancela, la prenda vuelve al stock y lo abonado queda como saldo a favor.
const layawaySchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // A-0001
    seller: { id: { type: Schema.Types.ObjectId, ref: "User" }, name: String },
    customer: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
    },
    items: { type: [saleItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    payments: {
      type: [
        {
          amount: { type: Number, required: true, min: 1 },
          method: { type: String, enum: Object.keys(PAYMENT_METHODS), required: true },
          at: { type: Date, required: true },
          day: { type: String, required: true }, // resumen del día
          _id: false,
        },
      ],
      default: [],
    },
    dueDay: { type: String, required: true }, // último día para recogerlo
    status: { type: String, enum: ["active", "delivered", "credit"], default: "active", index: true },
    creditLeft: { type: Number, default: 0, min: 0 }, // saldo a favor que queda por usar
    closedAt: { type: Date },
    notes: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true }
);
layawaySchema.index({ "payments.day": 1 });

export type LayawayDoc = InferSchemaType<typeof layawaySchema>;

export const Layaway: Model<LayawayDoc> = (models.Layaway as Model<LayawayDoc>) ?? model<LayawayDoc>("Layaway", layawaySchema);
