"use server";

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { endOtherSessions, endSession, getCurrentUser, hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { appUrl, sendButtonMail } from "@/lib/mail";
import { AuthToken } from "@/models/AuthToken";
import { LoginAttempt } from "@/models/LoginAttempt";
import { Order } from "@/models/Order";
import { Session } from "@/models/Session";
import { User } from "@/models/User";

// ok: mensaje de éxito (verde); resend: correo para el botón "Enviar el enlace otra vez"
export type AuthState = { message: string; ok?: boolean; resend?: string } | null;

const str = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const VERIFY_HOURS = 24;
const RESET_MINUTES = 30;
const RESEND_SECONDS = 60;

// Revisa nueva contraseña y su confirmación
function checkNewPassword(formData: FormData, field = "password"): string | null {
  const password = String(formData.get(field) ?? "");
  if (password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (password !== String(formData.get("confirm") ?? "")) return "Las contraseñas no coinciden.";
  return null;
}

// Crea un enlace de un solo uso y lo envía. Devuelve false si se pidió hace menos de 60 s.
async function sendLink(account: { _id: unknown; name: string; email?: string | null }, purpose: "verify" | "reset") {
  if (!account.email) return true;
  const user = { _id: String(account._id), name: account.name, email: account.email };
  const recent = await AuthToken.exists({ user: user._id, purpose, createdAt: { $gt: new Date(Date.now() - RESEND_SECONDS * 1000) } });
  if (recent) return false;
  // Un solo enlace vigente por propósito: el anterior deja de servir
  await AuthToken.deleteMany({ user: user._id, purpose });
  const token = randomBytes(32).toString("base64url");
  const minutes = purpose === "verify" ? VERIFY_HOURS * 60 : RESET_MINUTES;
  await AuthToken.create({ tokenHash: sha(token), user: user._id, purpose, expiresAt: new Date(Date.now() + minutes * 60_000) });
  const url = `${appUrl()}/login?tab=${purpose === "verify" ? "activar" : "nueva"}&token=${token}`;
  await sendButtonMail(
    purpose === "verify"
      ? {
          to: user.email,
          subject: "Activa tu cuenta de LudyMar",
          name: user.name,
          intro: "Gracias por crear tu cuenta. Toca el botón para activarla.",
          button: "Activar mi cuenta",
          url,
          note: `El enlace vence en ${VERIFY_HOURS} horas. Si no creaste esta cuenta, ignora este correo.`,
        }
      : {
          to: user.email,
          subject: "Crea una contraseña nueva para LudyMar",
          name: user.name,
          intro: "Pediste cambiar tu contraseña. Toca el botón para crear una nueva.",
          button: "Crear contraseña nueva",
          url,
          note: `El enlace vence en ${RESET_MINUTES} minutos. Si no lo pediste, ignora este correo: tu contraseña sigue igual.`,
        }
  );
  return true;
}

// Server Action: ingresar con correo o usuario (máx. 5 intentos fallidos cada 15 minutos por cuenta)
export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const id = str(formData.get("identifier")).toLowerCase().slice(0, 120);
  const password = String(formData.get("password") ?? "");
  if (!id || !password) return { message: "Escribe tu correo o usuario y tu contraseña." };

  let role;
  try {
    await connectDB();
    const attempts = await LoginAttempt.findById(id).lean();
    if (attempts && attempts.count >= MAX_ATTEMPTS) {
      return { message: `Demasiados intentos. Espera ${LOCK_MINUTES} minutos o usa "¿Olvidaste tu contraseña?".` };
    }
    const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).lean();
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await LoginAttempt.updateOne(
        { _id: id },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + LOCK_MINUTES * 60_000) } },
        { upsert: true }
      );
      return { message: "Correo/usuario o contraseña incorrectos." };
    }
    if (user.emailVerified === false) {
      return { message: "Tu cuenta aún no está activada. Abre el enlace que te enviamos al correo.", resend: user.email ?? "" };
    }
    await LoginAttempt.deleteOne({ _id: id });
    await startSession(String(user._id));
    role = user.role;
  } catch (err) {
    console.error(err);
    return { message: "No se pudo iniciar sesión. Inténtalo de nuevo." };
  }
  // redirect() fuera del try: funciona lanzando una excepción
  redirect(role === "admin" ? "/admin" : role === "pos" ? "/pos" : "/perfil");
}

// Server Action: crear cuenta de cliente. Queda sin activar hasta abrir el enlace del correo.
export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = str(formData.get("name")).slice(0, 80);
  const email = str(formData.get("email")).toLowerCase().slice(0, 120);
  if (!name || !email) return { message: "Escribe tu nombre y tu correo." };
  const bad = checkNewPassword(formData);
  if (bad) return { message: bad };

  try {
    await connectDB();
    const passwordHash = await hashPassword(String(formData.get("password")));
    let user = await User.findOne({ email });
    if (user && user.emailVerified !== false) return { message: "Ya existe una cuenta con ese correo. Inicia sesión." };
    // Registrada pero sin activar: se actualizan los datos y se envía otro enlace
    if (user) user.set({ name, passwordHash });
    else user = new User({ name, email, passwordHash, role: "customer", emailVerified: false });
    await user.save();
    const sent = await sendLink(user, "verify");
    if (!sent) return { message: "Ya te enviamos un enlace hace un momento. Revisa tu correo (también la carpeta de spam).", ok: true };
  } catch (err) {
    if (err instanceof Error && err.name === "ValidationError") return { message: "Revisa el correo: no es válido." };
    console.error(err);
    return { message: "La cuenta se creó, pero no pudimos enviar el correo de activación.", resend: email };
  }
  return { message: `Te enviamos un enlace a ${email}. Ábrelo para activar tu cuenta (revisa también la carpeta de spam).`, ok: true };
}

// Server Action: reenviar el enlace de activación. Misma respuesta exista o no la cuenta.
export async function resendActivation(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = str(formData.get("email")).toLowerCase().slice(0, 120);
  const done = { message: "Si la cuenta existe y no está activada, te enviamos un enlace nuevo.", ok: true };
  if (!email) return done;
  try {
    await connectDB();
    const user = await User.findOne({ email, emailVerified: false }).lean();
    if (user && !(await sendLink(user, "verify"))) return { message: "Espera un minuto antes de pedir otro enlace.", ok: true };
  } catch (err) {
    console.error(err);
    return { message: "No se pudo enviar el correo. Inténtalo más tarde." };
  }
  return done;
}

// Server Action: activar la cuenta con el enlace del correo (botón en la página, no al abrir el enlace)
export async function activateAccount(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = str(formData.get("token"));
  if (!token) return { message: "El enlace no es válido." };
  try {
    await connectDB();
    const t = await AuthToken.findOneAndDelete({ tokenHash: sha(token), purpose: "verify", expiresAt: { $gt: new Date() } }).lean();
    if (!t) return { message: "El enlace venció o ya se usó. Inicia sesión para pedir uno nuevo." };
    await User.updateOne({ _id: t.user }, { $set: { emailVerified: true } });
    await startSession(String(t.user));
  } catch (err) {
    console.error(err);
    return { message: "No se pudo activar la cuenta. Inténtalo de nuevo." };
  }
  redirect("/perfil?activada=1");
}

// Server Action: "¿Olvidaste tu contraseña?" Misma respuesta exista o no el correo.
export async function requestReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = str(formData.get("email")).toLowerCase().slice(0, 120);
  if (!email) return { message: "Escribe tu correo." };
  try {
    await connectDB();
    const user = await User.findOne({ email }).lean();
    if (user && !(await sendLink(user, "reset"))) return { message: "Espera un minuto antes de pedir otro enlace.", ok: true };
  } catch (err) {
    console.error(err);
    return { message: "No se pudo enviar el correo. Inténtalo más tarde." };
  }
  return { message: `Si hay una cuenta con ${email}, te enviamos un enlace para crear una contraseña nueva. Vence en ${RESET_MINUTES} minutos.`, ok: true };
}

// Server Action: crear contraseña nueva con el enlace del correo. Cierra las sesiones abiertas.
export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = str(formData.get("token"));
  const bad = checkNewPassword(formData);
  if (bad) return { message: bad };
  let role;
  try {
    await connectDB();
    const t = await AuthToken.findOneAndDelete({ tokenHash: sha(token), purpose: "reset", expiresAt: { $gt: new Date() } }).lean();
    if (!t) return { message: "El enlace venció o ya se usó. Pide uno nuevo." };
    // Abrir el enlace prueba que el correo es suyo: también queda activada
    const user = await User.findByIdAndUpdate(
      t.user,
      { $set: { passwordHash: await hashPassword(String(formData.get("password"))), emailVerified: true } },
      { new: true }
    ).lean();
    if (!user) return { message: "La cuenta ya no existe." };
    await endSession();
    await endOtherSessions(String(user._id));
    if (user.email) await LoginAttempt.deleteOne({ _id: user.email });
    await startSession(String(user._id));
    role = user.role;
  } catch (err) {
    console.error(err);
    return { message: "No se pudo cambiar la contraseña. Inténtalo de nuevo." };
  }
  redirect(role === "admin" ? "/admin" : role === "pos" ? "/pos" : "/perfil?clave=1");
}

// Server Action: cambiar contraseña desde Mi cuenta (pide la actual). Cierra las sesiones en otros equipos.
export async function changePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const me = await getCurrentUser();
  if (!me) return { message: "Tu sesión terminó. Vuelve a ingresar." };
  const bad = checkNewPassword(formData, "newPassword");
  if (bad) return { message: bad };
  try {
    await connectDB();
    const user = await User.findById(me.id);
    if (!user || !(await verifyPassword(String(formData.get("current") ?? ""), user.passwordHash))) {
      return { message: "La contraseña actual no es correcta." };
    }
    user.passwordHash = await hashPassword(String(formData.get("newPassword")));
    await user.save();
    await endOtherSessions(me.id);
  } catch (err) {
    console.error(err);
    return { message: "No se pudo cambiar la contraseña. Inténtalo de nuevo." };
  }
  return { message: "Contraseña cambiada. Cerramos tu sesión en los demás equipos.", ok: true };
}

// Server Action: el cliente elimina su cuenta (pide su contraseña). Solo clientes.
// Pedidos en curso: no se deja. Pedidos entregados/cancelados: se conservan sin datos personales.
export async function deleteAccount(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const me = await getCurrentUser();
  if (!me) return { message: "Tu sesión terminó. Vuelve a ingresar." };
  if (me.role !== "customer") return { message: "Las cuentas del equipo no se eliminan desde aquí." };
  const key = (me.email || me.username).toLowerCase();
  try {
    await connectDB();
    const attempts = await LoginAttempt.findById(key).lean();
    if (attempts && attempts.count >= MAX_ATTEMPTS) return { message: `Demasiados intentos. Espera ${LOCK_MINUTES} minutos.` };
    const user = await User.findById(me.id).lean();
    if (!user || !(await verifyPassword(String(formData.get("password") ?? ""), user.passwordHash))) {
      await LoginAttempt.updateOne(
        { _id: key },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + LOCK_MINUTES * 60_000) } },
        { upsert: true }
      );
      return { message: "La contraseña no es correcta." };
    }
    if (await Order.exists({ user: me.id, status: { $nin: ["delivered", "cancelled"] } })) {
      return { message: "Tienes pedidos en curso. Podrás eliminar tu cuenta cuando se entreguen o se cancelen." };
    }
    // La tienda conserva la venta (prendas, total, ciudad) pero no los datos personales
    await Order.updateMany(
      { user: me.id },
      { $set: { "customer.name": "Cliente eliminado", "customer.phone": "—", "customer.neighborhood": "—", "customer.address": "—", "customer.notes": "" } }
    );
    await Session.deleteMany({ user: me.id });
    await AuthToken.deleteMany({ user: me.id });
    await LoginAttempt.deleteOne({ _id: key });
    await User.deleteOne({ _id: me.id, role: "customer" });
    await endSession();
  } catch (err) {
    console.error(err);
    return { message: "No se pudo eliminar la cuenta. Inténtalo de nuevo." };
  }
  redirect("/login?eliminada=1");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
