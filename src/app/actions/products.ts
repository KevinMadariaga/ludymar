"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Error as MongooseError } from "mongoose";
import { isAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { addDays, isYmd, startOfStoreDay } from "@/lib/dates";
import { TYPES_BY_CATEGORY, isCategory, isProductType } from "@/lib/categories";
import { checkImages, deleteImages, filesFrom, saveImage } from "@/lib/images";
import { Product } from "@/models/Product";

export type ActionState = { ok: boolean; message: string } | null;

// Lee un campo de texto del formulario (siempre string, nunca null)
function str(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

// Convierte un campo numérico del formulario; vacío = undefined (usa el default del esquema)
function num(value: FormDataEntryValue | null) {
  const s = str(value);
  return s === "" ? undefined : Number(s);
}

function validationMessage(err: unknown): string | null {
  // Errores de validación de Mongoose ya vienen con mensajes en español
  if (err instanceof MongooseError.ValidationError) {
    return Object.values(err.errors).map((e) => e.message).join(". ");
  }
  return null;
}

type ParsedForm = {
  fields: Record<string, unknown>;
  generalFiles: File[];
  keepImages: string[];
  colors: { name: string; hex: string | undefined; keep: string[]; files: File[] }[];
};

// Lee el formulario de producto (alta y edición usan el mismo). Devuelve un mensaje si algo no es válido.
function parseProductForm(formData: FormData): ParsedForm | string {
  // Stock por talla: filas paralelas sizeName/sizeQty. Sin filas = talla única con "stock".
  const sizeNames = formData.getAll("sizeName").map(str);
  const sizeQtys = formData.getAll("sizeQty").map((v) => num(v) ?? 0);
  if (sizeNames.some((s) => !s)) return "Cada talla necesita un nombre";
  if (new Set(sizeNames.map((s) => s.toLowerCase())).size !== sizeNames.length) return "Hay tallas repetidas";
  if (sizeQtys.some((q) => !Number.isInteger(q) || q < 0)) return "Las cantidades deben ser enteros de 0 o más";
  const sizeStock = sizeNames.map((size, i) => ({ size, qty: sizeQtys[i] }));

  const colorNames = formData.getAll("colorName").map(str);
  const colorHexes = formData.getAll("colorHex").map(str);
  const colors = colorNames.map((name, i) => ({
    name,
    hex: colorHexes[i] || undefined,
    keep: formData.getAll(`colorKeep-${i}`).map(str),
    files: filesFrom(formData.getAll(`colorImages-${i}`)),
  }));
  const generalFiles = filesFrom(formData.getAll("images"));

  const category = str(formData.get("category"));
  const type = str(formData.get("type"));
  if (type && (!isCategory(category) || !isProductType(type) || !TYPES_BY_CATEGORY[category].includes(type))) {
    return "Ese tipo de prenda no corresponde a la categoría";
  }

  const fileError = checkImages([...generalFiles, ...colors.flatMap((c) => c.files)]);
  if (fileError) return fileError;

  return {
    fields: {
      name: str(formData.get("name")),
      description: str(formData.get("description")),
      category,
      type,
      subtype: str(formData.get("subtype")),
      tag: str(formData.get("tag")),
      sizeStock,
      size: sizeNames,
      stock: sizeStock.length ? sizeStock.reduce((n, s) => n + s.qty, 0) : num(formData.get("stock")),
      purchasePrice: num(formData.get("purchasePrice")),
      salePrice: num(formData.get("salePrice")),
      isOnSale: formData.get("isOnSale") === "on",
      discountPercentage: num(formData.get("discountPercentage")),
    },
    generalFiles,
    keepImages: formData.getAll("keepImages").map(str),
    colors,
  };
}

// Todas las fotos de un producto (generales, antigua imageUrl y de cada color)
function allImages(p: { images?: string[]; imageUrl?: string | null; colors?: { images?: string[] }[] }) {
  return [...(p.images ?? []), ...(p.imageUrl ? [p.imageUrl] : []), ...(p.colors ?? []).flatMap((c) => c.images ?? [])];
}

function revalidateStore(id?: string) {
  revalidatePath("/");
  if (id) revalidatePath(`/producto/${id}`);
  revalidatePath("/admin", "layout");
}

const NOT_ADMIN = { ok: false, message: "Debes ingresar como administrador." } as const;

// Server Action: crea un producto y abre su página de edición
export async function createProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  // El proxy no basta: cada acción comprueba el rol (se puede llamar directo con POST)
  if (!(await isAdmin())) return NOT_ADMIN;
  const parsed = parseProductForm(formData);
  if (typeof parsed === "string") return { ok: false, message: parsed };

  let id;
  try {
    await connectDB();
    const product = new Product({
      ...parsed.fields,
      colors: parsed.colors.map((c) => ({ name: c.name, hex: c.hex })),
    });
    // Validar antes de subir fotos para no dejar archivos huérfanos en la BD
    await product.validate();
    product.images = await Promise.all(parsed.generalFiles.map(saveImage));
    for (const [i, color] of product.colors.entries()) {
      color.images = await Promise.all(parsed.colors[i].files.map(saveImage));
    }
    await product.save();
    id = String(product._id);
  } catch (err) {
    const message = validationMessage(err);
    if (message) return { ok: false, message };
    console.error(err);
    return { ok: false, message: "No se pudo guardar el producto. Inténtalo de nuevo." };
  }

  revalidateStore();
  redirect(`/admin/productos/${id}?guardado=1`);
}

// Server Action: guarda los cambios de un producto (fotos quitadas se borran después de guardar)
export async function updateProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const id = str(formData.get("id"));
  if (!/^[a-f0-9]{24}$/i.test(id)) return { ok: false, message: "Producto no válido" };
  const parsed = parseProductForm(formData);
  if (typeof parsed === "string") return { ok: false, message: parsed };

  let removed: string[] = [];
  try {
    await connectDB();
    const product = await Product.findById(id);
    if (!product) return { ok: false, message: "El producto ya no existe" };

    // Solo se conservan fotos que de verdad eran de este producto
    const before = allImages(product);
    const owned = (urls: string[]) => urls.filter((u) => before.includes(u));

    product.set({
      ...parsed.fields,
      imageUrl: "",
      colors: parsed.colors.map((c) => ({ name: c.name, hex: c.hex, images: owned(c.keep) })),
    });
    product.images = owned(parsed.keepImages);
    await product.validate();

    const newGeneral = await Promise.all(parsed.generalFiles.map(saveImage));
    product.images = [...product.images, ...newGeneral];
    for (const [i, color] of product.colors.entries()) {
      color.images = [...color.images, ...(await Promise.all(parsed.colors[i].files.map(saveImage)))];
    }
    await product.save();

    const after = allImages(product);
    removed = before.filter((u) => !after.includes(u));
  } catch (err) {
    const message = validationMessage(err);
    if (message) return { ok: false, message };
    console.error(err);
    return { ok: false, message: "No se pudieron guardar los cambios. Inténtalo de nuevo." };
  }

  await deleteImages(removed).catch(console.error); // el producto ya se guardó: no fallar por esto
  revalidateStore(id);
  redirect(`/admin/productos/${id}?guardado=1`);
}

// Server Action: elimina un producto y sus fotos propias (pide confirmación en la interfaz) y vuelve a la lista
export async function deleteProduct(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = str(formData.get("id"));
  if (!/^[a-f0-9]{24}$/i.test(id)) return;
  await connectDB();
  const product = await Product.findByIdAndDelete(id).lean();
  if (product) await deleteImages(allImages(product)).catch(console.error);
  revalidateStore(id);
  redirect("/admin/productos?eliminado=1");
}

// Server Action: programa o quita la oferta relámpago de un producto
export async function setFlashSale(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isAdmin())) return NOT_ADMIN;
  const id = str(formData.get("id"));
  if (!/^[a-f0-9]{24}$/i.test(id)) return { ok: false, message: "Producto no válido" };

  let update;
  if (formData.get("intent") === "clear") {
    update = { isOnSale: false, $unset: { flashStartsAt: 1, flashEndsAt: 1 } };
  } else {
    const from = str(formData.get("from"));
    const to = str(formData.get("to"));
    const discount = num(formData.get("discountPercentage"));
    if (!isYmd(from) || !isYmd(to)) return { ok: false, message: "Elige las fechas de inicio y fin" };
    if (to < from) return { ok: false, message: "La fecha de fin no puede ser anterior a la de inicio" };
    if (!discount || discount < 1 || discount > 100) return { ok: false, message: "El descuento debe estar entre 1% y 100%" };

    // Desde las 00:00 del primer día hasta las 00:00 del día siguiente al último (hora de la tienda)
    update = {
      isOnSale: true,
      discountPercentage: discount,
      flashStartsAt: startOfStoreDay(from),
      flashEndsAt: startOfStoreDay(addDays(to, 1)),
    };
  }

  try {
    await connectDB();
    const res = await Product.updateOne({ _id: id }, update, { runValidators: true });
    if (res.matchedCount === 0) return { ok: false, message: "El producto ya no existe" };
  } catch (err) {
    const message = validationMessage(err);
    if (message) return { ok: false, message };
    console.error(err);
    return { ok: false, message: "No se pudo guardar la oferta. Inténtalo de nuevo." };
  }

  revalidateStore(id);
  return {
    ok: true,
    message: formData.get("intent") === "clear" ? "Oferta relámpago quitada." : "Oferta relámpago guardada.",
  };
}
