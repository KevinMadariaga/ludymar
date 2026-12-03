import mongoose from "mongoose";

// Cacheamos la conexión en globalThis para no abrir una nueva en cada
// recarga del servidor de desarrollo (hot reload) ni en cada petición.
const cached = globalThis as unknown as { mongoosePromise?: Promise<typeof mongoose> };

export function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Falta la variable de entorno MONGODB_URI (ver .env.example)");

  cached.mongoosePromise ??= mongoose.connect(uri).catch((err) => {
    // Si falla, limpiamos la caché para reintentar en la próxima petición
    cached.mongoosePromise = undefined;
    throw err;
  });
  return cached.mongoosePromise;
}
