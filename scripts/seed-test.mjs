// Productos de PRUEBA para probar la colección y los filtros (hombre, mujer, niño, niña).
// Cada color lleva 3 fotos ilustradas (frente, espalda, detalle) generadas aquí y guardadas en GridFS.
// Todos quedan marcados con `testData: true`.
//   npm run seed:test            → inserta (si ya hay productos de prueba, no hace nada)
//   npm run seed:test -- --remove → borra SOLO los productos de prueba y sus fotos
// sharp viene instalado con Next.js (no es dependencia directa).
import mongoose from "mongoose";
import sharp from "sharp";

const HEX = {
  Negro: "#1c1917", Blanco: "#f5f5f4", Gris: "#9ca3af", Beige: "#e7dcc8", Café: "#7c4a2d",
  Azul: "#2f5d9e", Verde: "#4d7c4f", Rojo: "#b91c1c", Rosado: "#f0a6bf", Amarillo: "#eab308",
};

// ---------- Ilustraciones (600x800) ----------
const LONG = "L470 175 L555 520 L490 535 L440 330 L440 650 L160 650 L160 330 L110 535 L45 520 L130 175 Z";
const SHAPES = {
  tshirts: { d: "M230 140 Q300 185 370 140 L470 175 L540 300 L465 335 L440 290 L440 640 L160 640 L160 290 L135 335 L60 300 L130 175 Z" },
  shirts: { d: `M230 140 L300 175 L370 140 ${LONG}`, front: `<path d="M230 140 L300 200 L270 225 Z M370 140 L300 200 L330 225 Z" fill="#000" opacity=".18"/><line x1="300" y1="200" x2="300" y2="650" stroke="#000" stroke-opacity=".2" stroke-width="3"/>${[260, 330, 400, 470, 540].map((y) => `<circle cx="300" cy="${y}" r="6" fill="#fff" opacity=".7"/>`).join("")}` },
  hoodies: { d: `M230 140 Q300 185 370 140 ${LONG}`, back: `<path d="M215 160 Q300 20 385 160 Q300 120 215 160 Z" fill="#000" opacity=".18"/>`, front: `<path d="M225 150 Q300 230 375 150" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="6"/><rect x="215" y="470" width="170" height="100" rx="14" fill="#000" opacity=".13"/><rect x="160" y="615" width="280" height="35" fill="#000" opacity=".12"/>` },
  jackets: { d: `M230 140 L300 165 L370 140 ${LONG}`, front: `<line x1="300" y1="165" x2="300" y2="650" stroke="#000" stroke-opacity=".35" stroke-width="5"/><path d="M230 140 L300 165 L280 230 Z M370 140 L300 165 L320 230 Z" fill="#000" opacity=".2"/><rect x="190" y="430" width="70" height="8" fill="#000" opacity=".25"/><rect x="340" y="430" width="70" height="8" fill="#000" opacity=".25"/>` },
  pants: { d: "M180 120 L420 120 L445 700 L330 700 L300 300 L270 700 L155 700 Z", front: `<rect x="180" y="120" width="240" height="32" fill="#000" opacity=".15"/><line x1="300" y1="152" x2="300" y2="260" stroke="#000" stroke-opacity=".25" stroke-width="3"/>` },
  jeans: { d: "M180 120 L420 120 L440 700 L330 700 L300 300 L270 700 L160 700 Z", front: `<rect x="180" y="120" width="240" height="32" fill="#000" opacity=".15"/><path d="M190 160 Q230 230 270 160 M330 160 Q370 230 410 160" fill="none" stroke="#e0b45a" stroke-width="3" stroke-dasharray="8 6"/><path d="M265 700 L285 320 M335 700 L315 320" stroke="#e0b45a" stroke-width="2" stroke-dasharray="8 6" fill="none"/>` },
  joggers: { d: "M180 120 L420 120 L440 640 L425 700 L335 700 L330 640 L300 300 L270 640 L265 700 L175 700 L160 640 Z", front: `<rect x="180" y="120" width="240" height="38" fill="#000" opacity=".15"/><path d="M290 158 L280 220 M310 158 L320 220" stroke="#fff" stroke-opacity=".8" stroke-width="4"/><rect x="170" y="650" width="100" height="50" fill="#000" opacity=".15"/><rect x="330" y="650" width="100" height="50" fill="#000" opacity=".15"/>` },
  shorts: { d: "M175 150 L425 150 L450 470 L315 480 L300 360 L285 480 L150 470 Z", front: `<rect x="175" y="150" width="250" height="34" fill="#000" opacity=".15"/>` },
  dresses: { d: "M240 120 L265 120 L300 170 L335 120 L360 120 L380 330 L470 700 L130 700 L220 330 Z", front: `<path d="M220 330 L380 330" stroke="#000" stroke-opacity=".22" stroke-width="8"/>` },
  skirts: { d: "M200 230 L400 230 L475 640 L125 640 Z", front: `<rect x="200" y="230" width="200" height="36" fill="#000" opacity=".15"/>${[230, 300, 370].map((x) => `<line x1="${x + 5}" y1="266" x2="${x * 1.35 - 105}" y2="640" stroke="#000" stroke-opacity=".12" stroke-width="3"/>`).join("")}` },
};

function svg(type, hex, view) {
  const s = SHAPES[type];
  const details = view === "back" ? s.back ?? "" : s.front ?? ""; // el detalle es un acercamiento del frente
  const zoom = view === "detail" ? `transform="translate(-300 -160) scale(2)"` : "";
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eceef2"/><stop offset="1" stop-color="#d9dce3"/></linearGradient>
    <linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    <pattern id="tx" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#000" stroke-opacity=".06" stroke-width="2"/></pattern>
    <filter id="blur"><feGaussianBlur stdDeviation="16"/></filter>
  </defs>
  <rect width="600" height="800" fill="url(#bg)"/>
  <g ${zoom}>
    <ellipse cx="300" cy="735" rx="200" ry="22" fill="#000" opacity=".18" filter="url(#blur)"/>
    <path d="${s.d}" fill="#000" opacity=".25" filter="url(#blur)" transform="translate(10 16)"/>
    <path d="${s.d}" fill="${hex}" stroke="#000" stroke-opacity=".15" stroke-width="2"/>
    <path d="${s.d}" fill="url(#tx)"/>
    ${details}
    <path d="${s.d}" fill="url(#sh)"/>
  </g>
</svg>`);
}

// ---------- Catálogo de prueba ----------
const ADULT = ["S", "M", "L", "XL"];
const KIDS = ["4", "6", "8", "10", "12"];
const WAIST = ["28", "30", "32", "34", "36"];

// [nombre, tipo, estilo, precio COP, colores, etiqueta, descuento%]
const CATALOG = {
  men: [
    ["Buzo oversize esencial", "hoodies", "Oversize", 149900, ["Negro", "Gris", "Café"], "new", 0],
    ["Buzo con capucha gráfico", "hoodies", "Gráfico", 159900, ["Negro", "Rojo"], "collection", 0],
    ["Buzo cuello redondo", "hoodies", "Básico", 119900, ["Beige", "Verde", "Azul"], "", 15],
    ["Jogger cargo utilitario", "joggers", "Cargo", 139900, ["Verde", "Negro", "Beige"], "new", 0],
    ["Jogger pierna recta", "joggers", "Rectos", 129900, ["Gris", "Negro", "Azul"], "", 0],
    ["Jogger oversize pesado", "joggers", "Oversize", 144900, ["Café", "Gris"], "collection", 0],
    ["Jogger técnico slim", "joggers", "Slim", 124900, ["Negro", "Azul"], "", 20],
    ["Pantalón chino", "pants", "Chino", 139900, ["Beige", "Azul", "Verde"], "", 0],
    ["Pantalón de lino", "pants", "Lino", 159900, ["Blanco", "Beige"], "new", 0],
    ["Jean recto clásico", "jeans", "Recto", 169900, ["Azul", "Negro"], "", 0],
    ["Jean slim stretch", "jeans", "Slim", 159900, ["Azul", "Gris"], "new", 10],
    ["Chaqueta bomber", "jackets", "Bomber", 249900, ["Negro", "Verde"], "collection", 0],
    ["Chaqueta rompevientos", "jackets", "Rompevientos", 199900, ["Azul", "Amarillo", "Negro"], "new", 0],
    ["Chaqueta de jean", "jackets", "Denim", 229900, ["Azul"], "", 25],
    ["Camiseta básica", "tshirts", "Básica", 59900, ["Blanco", "Negro", "Gris", "Verde"], "", 0],
    ["Camiseta oversize", "tshirts", "Oversize", 69900, ["Beige", "Negro", "Café"], "new", 0],
    ["Camisa de lino", "shirts", "", 129900, ["Blanco", "Azul"], "", 0],
    ["Short deportivo", "shorts", "", 69900, ["Negro", "Gris", "Azul"], "", 0],
  ],
  women: [
    ["Buzo crop", "hoodies", "Crop", 139900, ["Rosado", "Gris", "Negro"], "new", 0],
    ["Buzo oversize", "hoodies", "Oversize", 149900, ["Beige", "Verde"], "", 0],
    ["Jogger wide leg", "joggers", "Wide leg", 134900, ["Gris", "Negro", "Beige"], "new", 0],
    ["Jogger cargo", "joggers", "Cargo", 139900, ["Verde", "Café"], "collection", 0],
    ["Pantalón palazzo", "pants", "Palazzo", 149900, ["Negro", "Beige", "Rojo"], "", 15],
    ["Jean mom", "jeans", "Mom", 159900, ["Azul", "Blanco"], "new", 0],
    ["Jean skinny", "jeans", "Skinny", 149900, ["Azul", "Negro"], "", 0],
    ["Chaqueta puffer", "jackets", "Puffer", 259900, ["Negro", "Beige", "Rosado"], "collection", 0],
    ["Blazer oversize", "jackets", "Blazer", 239900, ["Negro", "Beige"], "", 20],
    ["Camiseta ajustada", "tshirts", "Ajustada", 54900, ["Blanco", "Negro", "Rosado", "Rojo"], "new", 0],
    ["Vestido midi", "dresses", "Midi", 179900, ["Rojo", "Negro", "Verde"], "collection", 0],
    ["Vestido corto", "dresses", "Corto", 149900, ["Amarillo", "Rosado"], "", 0],
    ["Falda plisada", "skirts", "Plisada", 109900, ["Negro", "Beige"], "new", 0],
    ["Falda de jean", "skirts", "Denim", 99900, ["Azul"], "", 10],
  ],
  boy: [
    ["Buzo niño con capucha", "hoodies", "", 89900, ["Azul", "Gris", "Rojo"], "new", 0],
    ["Jogger niño", "joggers", "Cargo", 79900, ["Negro", "Verde"], "", 0],
    ["Jogger niño básico", "joggers", "Básico", 69900, ["Gris", "Azul"], "", 0],
    ["Jean niño", "jeans", "", 89900, ["Azul"], "", 15],
    ["Chaqueta niño", "jackets", "", 129900, ["Azul", "Amarillo"], "collection", 0],
    ["Camiseta niño", "tshirts", "", 39900, ["Blanco", "Verde", "Rojo"], "", 0],
    ["Short niño", "shorts", "", 44900, ["Azul", "Beige"], "new", 0],
  ],
  girl: [
    ["Buzo niña", "hoodies", "", 89900, ["Rosado", "Gris", "Blanco"], "new", 0],
    ["Jogger niña", "joggers", "", 74900, ["Rosado", "Negro"], "", 0],
    ["Jean niña", "jeans", "", 84900, ["Azul"], "", 0],
    ["Chaqueta niña", "jackets", "", 129900, ["Rosado", "Beige"], "collection", 10],
    ["Camiseta niña", "tshirts", "", 39900, ["Blanco", "Rosado", "Amarillo"], "", 0],
    ["Vestido niña", "dresses", "", 99900, ["Rosado", "Amarillo", "Azul"], "new", 0],
    ["Falda niña", "skirts", "", 59900, ["Negro", "Rosado"], "", 0],
  ],
};

// Pseudoaleatorio fijo: cada ejecución da el mismo stock
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function saveImage(bucket, buffer, name) {
  const upload = bucket.openUploadStream(name, { metadata: { contentType: "image/jpeg" } });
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
  let n = 0;
  let photos = 0;
  for (const [category, list] of Object.entries(CATALOG)) {
    for (const [name, type, subtype, salePrice, colorNames, tag, discount] of list) {
      const sizes = category === "boy" || category === "girl" ? KIDS : type === "jeans" ? WAIST : ADULT;
      const sizeStock = sizes.map((size) => ({ size, qty: Math.floor(rand() * 7) }));
      if (sizeStock.every((s) => s.qty === 0)) sizeStock[1].qty = 3;
      const colors = [];
      for (const c of colorNames) {
        const images = [];
        for (const view of ["front", "back", "detail"]) {
          const jpg = await sharp(svg(type, HEX[c], view)).jpeg({ quality: 80 }).toBuffer();
          images.push(await saveImage(bucket, jpg, `prueba-${type}-${c}-${view}.jpg`));
          photos++;
        }
        colors.push({ name: c, hex: HEX[c], images });
      }
      // Fechas escalonadas: así "Más nuevos" tiene un orden visible
      const createdAt = new Date(now - n * 3_600_000);
      await products.insertOne({
        name,
        description: `Producto de prueba (${name.toLowerCase()}).`,
        category,
        type,
        subtype,
        tag,
        size: sizes,
        sizeStock,
        stock: sizeStock.reduce((t, s) => t + s.qty, 0),
        images: colors[0].images,
        colors,
        imageUrl: "",
        purchasePrice: Math.round(salePrice * 0.45),
        salePrice,
        isOnSale: discount > 0,
        discountPercentage: discount,
        testData: true,
        createdAt,
        updatedAt: createdAt,
      });
      n++;
    }
  }
  console.log(`Insertados ${n} productos de prueba con ${photos} fotos`);
}
await mongoose.disconnect();
