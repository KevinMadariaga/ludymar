// Reduce una foto en el navegador antes de subirla (una foto de celular pesa 3–8 MB).
// Lado mayor máx. 1600 px, WebP (o JPEG si el navegador no sabe codificar WebP).
export async function compressImage(file: File, maxSide = 1600): Promise<File> {
  const bitmap = await createImageBitmap(file); // falla si el navegador no puede leerla (ej. HEIC en Chrome)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
  let blob = await encode("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error("No se pudo procesar la foto");

  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "foto"}.${ext}`, { type: blob.type });
}
