"use server";

import { revalidatePath } from "next/cache";
import { Error as MongooseError } from "mongoose";
import { isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { isCategory, isProductType, type Category } from "@/lib/categories";
import { checkImages, deleteImages, filesFrom, saveImage } from "@/lib/images";
import { HomeSection } from "@/models/HomeSection";

export type HomeActionState = { ok: boolean; message: string } | null;

const NOT_ADMIN = { ok: false, message: "Debes ingresar como administrador." } as const;
const TAB_ORDER: Category[] = ["women", "men", "girl", "boy"];
const isId = (id: string) => /^[a-f0-9]{24}$/i.test(id);
const str = (v: FormDataEntryValue | null) => String(v ?? "").trim();

function revalidateHome() {
  revalidatePath("/");
  revalidatePath("/admin/inicio");
}

// Server Action: agrega una sección vacía al final de la portada
export async function createSection(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const kind = str(formData.get("kind"));
  if (kind !== "hero" && kind !== "products") return;
  await connectDB();
  const last = await HomeSection.findOne().sort({ order: -1 }).select("order").lean();
  await HomeSection.create({
    kind,
    order: (last?.order ?? 0) + 1,
    title: kind === "products" ? "Lo nuevo" : "",
  });
  revalidateHome();
}

// Server Action: guarda textos, fotos o filtros de una sección
export async function saveSection(_prev: HomeActionState, formData: FormData): Promise<HomeActionState> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const id = str(formData.get("id"));
  if (!isId(id)) return { ok: false, message: "Sección no válida" };

  // PhotoInput permite varias: se usa la primera
  const [image] = filesFrom(formData.getAll("image"));
  const [imageMobile] = filesFrom(formData.getAll("imageMobile"));
  const fileError = checkImages([image, imageMobile].filter(Boolean));
  if (fileError) return { ok: false, message: fileError };

  let removed: string[] = [];
  try {
    await connectDB();
    const section = await HomeSection.findById(id);
    if (!section) return { ok: false, message: "La sección ya no existe" };
    section.set({ eyebrow: str(formData.get("eyebrow")), title: str(formData.get("title")) });

    if (section.kind === "products") {
      // Orden fijo de las pestañas: Mujer, Hombre, Niña, Niño
      const picked = formData.getAll("categories").map(str).filter(isCategory);
      const categories = TAB_ORDER.filter((c) => picked.includes(c));
      if (categories.length === 0) return { ok: false, message: "Marca al menos una categoría" };
      const type = str(formData.get("type"));
      if (type && !isProductType(type)) return { ok: false, message: "Tipo de prenda no válido" };
      section.set({ categories, type, source: str(formData.get("source")) === "latest" ? "latest" : "new" });
    }
    await section.validate();

    if (section.kind === "hero") {
      if (image) {
        removed.push(section.image);
        section.image = await saveImage(image);
      }
      if (imageMobile) {
        removed.push(section.imageMobile);
        section.imageMobile = await saveImage(imageMobile);
      } else if (formData.get("removeMobile") === "on") {
        removed.push(section.imageMobile);
        section.imageMobile = "";
      }
    }
    await section.save();
  } catch (err) {
    removed = [];
    if (err instanceof MongooseError.ValidationError) {
      return { ok: false, message: Object.values(err.errors).map((e) => e.message).join(". ") };
    }
    console.error(err);
    return { ok: false, message: "No se pudo guardar la sección. Inténtalo de nuevo." };
  }

  await deleteImages(removed.filter(Boolean)).catch(console.error); // ya se guardó: no fallar por esto
  revalidateHome();
  return { ok: true, message: "Sección guardada." };
}

// Server Action: sube o baja una sección (intercambia su orden con la vecina)
export async function moveSection(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = str(formData.get("id"));
  const dir = str(formData.get("dir"));
  if (!isId(id) || (dir !== "up" && dir !== "down")) return;
  await connectDB();
  // Se renumera toda la lista: así un orden repetido o con huecos se corrige solo
  const list = await HomeSection.find().sort({ order: 1, createdAt: 1 }).select("_id").lean();
  const i = list.findIndex((s) => String(s._id) === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await HomeSection.bulkWrite(
    list.map((s, order) => ({ updateOne: { filter: { _id: s._id }, update: { $set: { order } } } }))
  );
  revalidateHome();
}

// Server Action: elimina una sección y sus fotos (pide confirmación en la interfaz)
export async function deleteSection(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = str(formData.get("id"));
  if (!isId(id)) return;
  await connectDB();
  const section = await HomeSection.findByIdAndDelete(id).lean();
  if (section) await deleteImages([section.image ?? "", section.imageMobile ?? ""]).catch(console.error);
  revalidateHome();
}
