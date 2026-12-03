import { Schema, model, models, type Model } from "mongoose";

// Consecutivos (p. ej. el número de pedido): { _id: "order", seq: 12 }
const counterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } });

export const Counter: Model<{ _id: string; seq: number }> =
  (models.Counter as Model<{ _id: string; seq: number }>) ?? model("Counter", counterSchema);
