"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export type UsersActionState = { ok: boolean; message: string } | null;

const str = (v: FormDataEntryValue | null) => String(v ?? "").trim();

// Server Action (admin): crea una cuenta de vendedor (punto de venta) o de administrador
export async function createSeller(_prev: UsersActionState, formData: FormData): Promise<UsersActionState> {
  if ((await getCurrentUser())?.role !== "admin") return { ok: false, message: "Debes ingresar como administrador." };
  const name = str(formData.get("name")).slice(0, 80);
  const username = str(formData.get("username")).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = str(formData.get("role")) === "admin" ? "admin" : "pos";
  if (!name) return { ok: false, message: "Escribe el nombre." };
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return { ok: false, message: "Usuario: 3 a 30 letras, números, punto, guion o guion bajo (sin espacios)." };
  if (password.length < 8) return { ok: false, message: "La contraseña debe tener al menos 8 caracteres." };
  try {
    await connectDB();
    await User.create({ name, username, passwordHash: await hashPassword(password), role });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { ok: false, message: "Ya existe una cuenta con ese usuario." };
    console.error(err);
    return { ok: false, message: "No se pudo crear la cuenta." };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, message: `${role === "admin" ? "Administrador" : "Vendedor"} "${name}" creado. Ya puede ingresar con su usuario.` };
}

// Server Action (admin): cambia una cuenta entre cliente y vendedor. Las cuentas admin no se tocan aquí.
export async function setUserRole(formData: FormData): Promise<void> {
  const me = await getCurrentUser();
  if (me?.role !== "admin") return;
  const id = str(formData.get("id"));
  const role = str(formData.get("role"));
  if (!/^[a-f0-9]{24}$/i.test(id) || (role !== "customer" && role !== "pos") || id === me.id) return;
  await connectDB();
  await User.updateOne({ _id: id, role: { $ne: "admin" } }, { $set: { role } });
  revalidatePath("/admin/usuarios");
}
