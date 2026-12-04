import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Cuenta de cliente, vendedor (pos: tienda física) o admin. Se ingresa con correo o con usuario (ambos en minúsculas).
const userSchema = new Schema(
  {
    name: { type: String, required: [true, "El nombre es obligatorio"], trim: true },
    // sparse: el admin inicial puede no tener correo; los clientes sí
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Correo no válido"],
    },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    // "sal:hash" con scrypt (src/lib/auth.ts); nunca sale del servidor
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["customer", "pos", "admin"], default: "customer" },
    // false = registrada pero sin activar (falta abrir el enlace del correo).
    // Sin el campo (cuentas viejas, admin, vendedores) = activa.
    emailVerified: { type: Boolean },
  },
  { timestamps: true }
);

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> = (models.User as Model<UserDoc>) ?? model<UserDoc>("User", userSchema);
