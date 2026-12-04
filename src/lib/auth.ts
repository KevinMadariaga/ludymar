import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { Session } from "@/models/Session";
import { User } from "@/models/User";

// Mismo nombre en src/proxy.ts
const COOKIE = "ludymar-sesion";
const MAX_AGE = 30 * 24 * 60 * 60; // 30 días, en segundos

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Contraseña → "sal:hash". El mismo formato usa scripts/seed-admin.mjs.
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const actual = await scryptAsync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await connectDB();
  await Session.create({ tokenHash: hashToken(token), user: userId, expiresAt: new Date(Date.now() + MAX_AGE * 1000) });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await connectDB();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  store.delete(COOKIE);
}

// Cierra las sesiones de la cuenta en otros equipos (deja la actual, si la hay)
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(COOKIE)?.value;
  await connectDB();
  await Session.deleteMany({ user: userId, ...(token ? { tokenHash: { $ne: hashToken(token) } } : {}) });
}

export type CurrentUser = { id: string; name: string; email: string; username: string; role: Role };
export type Role = "customer" | "pos" | "admin";

// Usuario de la sesión actual o null. cache(): una sola consulta por petición.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await connectDB();
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).lean();
  if (!session) return null;
  const u = await User.findById(session.user).select("-passwordHash").lean();
  if (!u) return null;
  return { id: String(u._id), name: u.name, email: u.email ?? "", username: u.username ?? "", role: u.role === "admin" || u.role === "pos" ? u.role : "customer" };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect(user.role === "pos" ? "/pos" : "/perfil");
  return user;
}

export async function isAdmin() {
  return (await getCurrentUser())?.role === "admin";
}

// Punto de venta: vendedor o admin
export async function requirePos() {
  const user = await requireUser();
  if (user.role !== "pos" && user.role !== "admin") redirect("/perfil");
  return user;
}

export async function getPosUser() {
  const user = await getCurrentUser();
  return user && (user.role === "pos" || user.role === "admin") ? user : null;
}

// Cuentas registradas, para el admin (sin contraseñas)
export async function listUsers() {
  await connectDB();
  const docs = await User.find().select("-passwordHash").sort({ createdAt: -1 }).lean();
  return docs.map((u) => ({
    id: String(u._id),
    name: u.name,
    login: u.email || u.username || "",
    role: u.role,
    createdAt: u.createdAt.getTime(),
  }));
}
