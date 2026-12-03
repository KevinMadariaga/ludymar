// Crea la cuenta admin si no existe. Uso: npm run seed:admin -- <usuario> <contraseña>
// Las credenciales van por argumento para no dejarlas escritas en el código.
// Usa el mismo formato de hash que src/lib/auth.ts ("sal:hash" con scrypt).
import { randomBytes, scryptSync } from "node:crypto";
import mongoose from "mongoose";

const [username, password] = process.argv.slice(2);
if (!username || !password) {
  console.error("Uso: npm run seed:admin -- <usuario> <contraseña>");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const users = mongoose.connection.collection("users");
const login = username.trim().toLowerCase();

if (await users.findOne({ username: login })) {
  console.log(`El usuario "${login}" ya existe; no se cambió nada.`);
} else {
  const salt = randomBytes(16).toString("hex");
  const now = new Date();
  await users.insertOne({
    name: "Administrador",
    username: login,
    passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
    role: "admin",
    createdAt: now,
    updatedAt: now,
  });
  console.log(`Admin "${login}" creado.`);
}
await mongoose.disconnect();
