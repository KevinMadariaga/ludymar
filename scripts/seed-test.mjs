// Productos de PRUEBA con las fotos de la carpeta "imagenes de prueba" (blusas de mujer).
// Las fotos se comprimen (WebP, 1600 px, como en el panel) y se guardan en GridFS.
// Todos quedan marcados con `testData: true`.
//   npm run seed:test             → inserta los productos de prueba
//   npm run seed:test -- --remove → borra SOLO los productos de prueba y sus fotos
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import sharp from "sharp";

const DIR = new URL("../imagenes de prueba/", import.meta.url);
const SIZES = ["XS", "S", "M", "L", "XL"];

// [archivo, nombre, color de la paleta, hex, precio, etiqueta, % descuento]
const CATALOG = [
  ["281bca6afb8aba78733f3190d7f6f662.jpg", "Blusa calada con boleros", "Amarillo", "#eab308", 89900, "new", 0],
  ["images (2).jpeg", "Blusa de lunares cuello en V", "Amarillo", "#eab308", 69900, "", 15],
  ["images (1).jpeg", "Blusa manga corta con pliegues", "Rosado", "#f0a6bf", 64900, "collection", 0],
  ["MUJER-BLUSA-10149558-ARENA-310_1.webp", "Blusa con volantes manga campana", "Beige", "#e7dcc8", 99900, "new", 0],
  ["e5472ea67142022372d70f0b884b4df7.jpg", "Blusa peplum con cinturón", "Café", "#7c4a2d", 94900, "", 0],
];

async function saveImage(bucket, buffer, name) {
  const upload = bucket.openUploadStream(name, { metadata: { contentType: "image/webp" } });
  await new Promise((resolve, reject) => {
    upload.once("finish", resolve);
    upload.once("error", reject);
    upload.end(buffer);
  });
  return `/api/images/${upload.id}`;
}

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const products = db.collection("products");
const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: "images" });

if (process.argv.includes("--remove")) {
  const list = await products.find({ testData: true }).toArray();
  const ids = list
    .flatMap((p) => [...(p.images ?? []), ...(p.colors ?? []).flatMap((c) => c.images ?? [])])
    .map((u) => /^\/api\/images\/([a-f0-9]{24})$/.exec(u)?.[1])
    .filter(Boolean);
  for (const id of new Set(ids)) await bucket.delete(new mongoose.Types.ObjectId(id)).catch(() => {});
  const { deletedCount } = await products.deleteMany({ testData: true });
  console.log(`Borrados ${deletedCount} productos de prueba y ${new Set(ids).size} fotos`);
} else if (await products.countDocuments({ testData: true })) {
  console.log("Ya hay productos de prueba. Bórralos primero con: npm run seed:test -- --remove");
} else {
  const now = Date.now();
  for (const [n, [file, name, color, hex, salePrice, tag, discount]] of CATALOG.entries()) {
    const webp = await sharp(await readFile(new URL(file, DIR)))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    const images = [await saveImage(bucket, webp, `prueba-${n + 1}.webp`)];
    const sizeStock = SIZES.map((size, i) => ({ size, qty: ((n + i) % 4) + 1 }));
    const createdAt = new Date(now - n * 3_600_000);
    await products.insertOne({
      name,
      description: `Producto de prueba (${name.toLowerCase()}).`,
      category: "women",
      type: "shirts",
      subtype: "Blusas",
      tag,
      size: SIZES,
      sizeStock,
      stock: sizeStock.reduce((t, s) => t + s.qty, 0),
      images,
      colors: [{ name: color, hex, images }],
      imageUrl: "",
      purchasePrice: Math.round(salePrice * 0.45),
      salePrice,
      isOnSale: discount > 0,
      discountPercentage: discount,
      testData: true,
      createdAt,
      updatedAt: createdAt,
    });
  }
  console.log(`Insertados ${CATALOG.length} productos de prueba`);
}
await mongoose.disconnect();
