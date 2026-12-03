import { Readable } from "node:stream";
import { openImage } from "@/lib/images";

// Sirve una foto guardada en GridFS. Las fotos nunca cambian (reemplazar = id nueva),
// por eso se cachean para siempre en el navegador.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = await openImage(id);
  if (!image) return new Response("Imagen no encontrada", { status: 404 });

  return new Response(Readable.toWeb(image.stream) as ReadableStream, {
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
