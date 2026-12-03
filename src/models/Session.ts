import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Sesión iniciada: la cookie guarda un token al azar y aquí solo su hash SHA-256
const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  // Índice TTL: MongoDB borra la sesión sola al vencer
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

export type SessionDoc = InferSchemaType<typeof sessionSchema>;

export const Session: Model<SessionDoc> =
  (models.Session as Model<SessionDoc>) ?? model<SessionDoc>("Session", sessionSchema);
