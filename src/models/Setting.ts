import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Ajustes de la tienda que cambia la admin (un solo documento con _id "store")
const settingSchema = new Schema(
  {
    _id: { type: String, default: "store" },
    whatsapp: { type: String, trim: true, default: "" }, // número de la tienda, con indicativo
    deliveryDays: { type: Number, min: 1, max: 60, default: 5 }, // días hábiles de entrega por defecto
  },
  { timestamps: true }
);

export type SettingDoc = InferSchemaType<typeof settingSchema>;

export const Setting: Model<SettingDoc> = (models.Setting as Model<SettingDoc>) ?? model<SettingDoc>("Setting", settingSchema);
