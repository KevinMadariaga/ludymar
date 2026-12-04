import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Enlaces de un solo uso enviados por correo: activar la cuenta o crear una contraseña nueva.
// Se guarda solo el hash SHA-256 del token; MongoDB los borra solos al vencer (índice TTL).
const authTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    purpose: { type: String, enum: ["verify", "reset"], required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type AuthTokenDoc = InferSchemaType<typeof authTokenSchema>;

export const AuthToken: Model<AuthTokenDoc> =
  (models.AuthToken as Model<AuthTokenDoc>) ?? model<AuthTokenDoc>("AuthToken", authTokenSchema);
