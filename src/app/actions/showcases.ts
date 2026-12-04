"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Showcase } from "@/models/Showcase";

export type ShowcaseActionState = { ok: boolean; message: string } | null;

const NOT_ADMIN = { ok: false, message: "Debes ingresar como administrador." } as const;
const isId = (id: string) => /^[a-f0-9]{24}$/i.test(id);
const str = (v: FormDataEntryValue | null, max = 80) => String(v ?? "").trim().slice(0, max);
// Código del link corto: 6 letras/números al azar (32^6 ≈ mil millones de opciones)
const ABC = "abcdefghijkmnpqrstuvwxyz23456789"; // sin l, o, 0, 1: fáciles de confundir al escribirlo en el TV
const newSlug = () => Array.from(randomBytes(6), (b) => ABC[b % ABC.length]).join("");

function refresh(slug?: string) {
  revalidatePath("/admin/catalogos", "layout");
  if (slug) revalidatePath(`/tv/${slug}`);
}

// Crea un catálogo vacío y abre su edición
export async function createShowcase(): Promise<void> {
  if (!(await isAdmin())) return;
  await connectDB();
  let doc;
  // Reintenta si el código ya existe (muy improbable)
  for (let i = 0; !doc && i < 5; i++) doc = await Showcase.create({ slug: newSlug(), title: "Nuevo catálogo", items: [] }).catch(() => null);
  if (!doc) return;
  refresh();
  redirect(`/admin/catalogos/${doc._id}?nuevo=1`);
}

// Guarda título, ajustes y prendas (en orden). Las prendas llegan como JSON [{product, color}].
export async function saveShowcase(_prev: ShowcaseActionState, formData: FormData): Promise<ShowcaseActionState> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const id = str(formData.get("id"), 24);
  if (!isId(id)) return { ok: false, message: "Catálogo no válido." };
  const title = str(formData.get("title"));
  if (!title) return { ok: false, message: "Ponle un título al catálogo." };
  const seconds = Number(formData.get("seconds"));
  if (!Number.isInteger(seconds) || seconds < 3 || seconds > 15) return { ok: false, message: "Los segundos van de 3 a 15." };

  let items: { product: string; color: string }[];
  try {
    const raw: unknown = JSON.parse(String(formData.get("items") ?? "[]"));
    if (!Array.isArray(raw)) throw new Error();
    items = raw.map((i) => ({ product: String(i?.product ?? ""), color: String(i?.color ?? "").slice(0, 40) }));
  } catch {
    return { ok: false, message: "No se pudieron leer las prendas." };
  }
  if (items.some((i) => !isId(i.product))) return { ok: false, message: "Hay una prenda no válida." };
  if (items.length > 100) return { ok: false, message: "Máximo 100 prendas por catálogo." };

  await connectDB();
  const doc = await Showcase.findByIdAndUpdate(
    id,
    {
      title,
      seconds,
      transition: formData.get("transition") === "fade" ? "fade" : "zoom",
      orientation: formData.get("orientation") === "vertical" ? "vertical" : "horizontal",
      showPrice: formData.get("showPrice") === "on",
      items,
    },
    { new: true, runValidators: true }
  );
  if (!doc) return { ok: false, message: "El catálogo ya no existe." };
  refresh(doc.slug);
  return { ok: true, message: "Catálogo guardado." };
}

// Pausar / activar el link
export async function toggleShowcase(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = str(formData.get("id"), 24);
  if (!isId(id)) return;
  await connectDB();
  const doc = await Showcase.findById(id);
  if (!doc) return;
  doc.active = !doc.active;
  await doc.save();
  refresh(doc.slug);
}

// Eliminar (pide confirmación en la interfaz); no toca los productos
export async function deleteShowcase(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = str(formData.get("id"), 24);
  if (!isId(id)) return;
  await connectDB();
  const doc = await Showcase.findByIdAndDelete(id).lean();
  refresh(doc?.slug);
  redirect("/admin/catalogos?eliminado=1");
}
