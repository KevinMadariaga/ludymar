import "server-only";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

// Fotos guardadas en MongoDB con GridFS (bucket "images"). El producto guarda la ruta
// "/api/images/<id>", así conviven con URLs externas antiguas (imageUrl, seed).

// SVG excluido a propósito: servido desde nuestro dominio podría ejecutar scripts
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const MAX_FILE_BYTES = 3 * 1024 * 1024; // el navegador ya las comprime a ~300 KB
const MAX_FILES = 20;

async function bucket() {
  await connectDB();
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: "images" });
}

// Archivos reales de un campo del formulario (el navegador manda uno vacío si no se eligió nada)
export function filesFrom(entries: FormDataEntryValue[]): File[] {
  return entries.filter((e): e is File => e instanceof File && e.size > 0);
}

// Devuelve un mensaje de error en español, o null si todas las fotos son válidas
export function checkImages(files: File[]): string | null {
  if (files.length > MAX_FILES) return `Máximo ${MAX_FILES} fotos por producto`;
  for (const f of files) {
    if (!ALLOWED_TYPES.includes(f.type)) return `"${f.name}" no es una foto válida (JPG, PNG o WebP)`;
    if (f.size > MAX_FILE_BYTES) return `"${f.name}" pesa más de 3 MB`;
  }
  return null;
}

export async function saveImage(file: File): Promise<string> {
  const upload = (await bucket()).openUploadStream(file.name || "foto", {
    metadata: { contentType: file.type },
  });
  const data = Buffer.from(await file.arrayBuffer());
  await new Promise<void>((resolve, reject) => {
    upload.once("finish", () => resolve());
    upload.once("error", reject);
    upload.end(data);
  });
  return `/api/images/${upload.id}`;
}

export async function openImage(id: string) {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  const b = await bucket();
  const _id = new mongoose.Types.ObjectId(id);
  const [file] = await b.find({ _id }).limit(1).toArray();
  if (!file) return null;
  return {
    stream: b.openDownloadStream(_id),
    contentType: String(file.metadata?.contentType ?? "application/octet-stream"),
    length: file.length,
  };
}

// Borra de GridFS las fotos propias (/api/images/<id>); las URLs externas se ignoran.
// Si alguna ya no existe, se sigue con las demás.
export async function deleteImages(urls: string[]) {
  const ids = urls
    .map((u) => /^\/api\/images\/([a-f0-9]{24})$/i.exec(u)?.[1])
    .filter((id): id is string => Boolean(id));
  if (ids.length === 0) return;
  const b = await bucket();
  await Promise.all(ids.map((id) => b.delete(new mongoose.Types.ObjectId(id)).catch(() => {})));
}
