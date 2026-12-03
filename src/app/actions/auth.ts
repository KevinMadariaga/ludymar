"use server";

import { redirect } from "next/navigation";
import { endSession, hashPassword, startSession, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export type AuthState = { message: string } | null;

const str = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// Server Action: ingresar con correo o usuario
export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const id = str(formData.get("identifier")).toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!id || !password) return { message: "Escribe tu correo o usuario y tu contraseña." };

  let role;
  try {
    await connectDB();
    const user = await User.findOne({ $or: [{ email: id }, { username: id }] }).lean();
    // ponytail: sin límite de intentos; agregar antes de publicar la web
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return { message: "Correo/usuario o contraseña incorrectos." };
    }
    await startSession(String(user._id));
    role = user.role;
  } catch (err) {
    console.error(err);
    return { message: "No se pudo iniciar sesión. Inténtalo de nuevo." };
  }
  // redirect() fuera del try: funciona lanzando una excepción
  redirect(role === "admin" ? "/admin" : role === "pos" ? "/pos" : "/perfil");
}

// Server Action: crear cuenta de cliente
export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = str(formData.get("name"));
  const email = str(formData.get("email")).toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email) return { message: "Escribe tu nombre y tu correo." };
  if (password.length < 8) return { message: "La contraseña debe tener al menos 8 caracteres." };

  try {
    await connectDB();
    const user = await User.create({ name, email, passwordHash: await hashPassword(password), role: "customer" });
    await startSession(String(user._id));
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { message: "Ya existe una cuenta con ese correo." };
    if (err instanceof Error && err.name === "ValidationError") return { message: "Revisa el correo: no es válido." };
    console.error(err);
    return { message: "No se pudo crear la cuenta. Inténtalo de nuevo." };
  }
  redirect("/perfil");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
