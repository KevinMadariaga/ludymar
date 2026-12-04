import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Intentos fallidos de ingreso por cuenta (_id = correo o usuario escrito, en minúsculas).
// Se borra solo al vencer la ventana (índice TTL).
const loginAttemptSchema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

export type LoginAttemptDoc = InferSchemaType<typeof loginAttemptSchema>;

export const LoginAttempt: Model<LoginAttemptDoc> =
  (models.LoginAttempt as Model<LoginAttemptDoc>) ?? model<LoginAttemptDoc>("LoginAttempt", loginAttemptSchema);
