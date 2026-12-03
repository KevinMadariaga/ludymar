// Inserta productos de prueba en la BD (precios en COP). Uso: npm run seed
// Inserta directo en la colección (sin el modelo TS), por eso fija createdAt/updatedAt a mano.
// Las fotos de prueba son URLs externas; las subidas desde /admin se guardan en GridFS.
import mongoose from "mongoose";

const img = (seed) => `https://picsum.photos/seed/${seed}/900/1200`;
const imgs = (seed, n = 3) => Array.from({ length: n }, (_, i) => img(`${seed}-${i + 1}`));
const now = new Date();
const DAY = 24 * 60 * 60 * 1000;
// Oferta relámpago de prueba: vigente desde ayer hasta dentro de 6 días
const flash = { flashStartsAt: new Date(now.getTime() - DAY), flashEndsAt: new Date(now.getTime() + 6 * DAY) };

const products = [
  {
    name: "Camisa de lino", type: "shirts", tag: "new", description: "Camisa manga larga, fresca para clima cálido.", category: "men", size: ["S", "M", "L", "XL"],
    images: [], colors: [
      { name: "Blanco", hex: "#f5f5f0", images: imgs("ludymar-camisa-blanco") },
      { name: "Azul", hex: "#3b5b8c", images: imgs("ludymar-camisa-azul") },
    ],
    purchasePrice: 72000, salePrice: 139900, isOnSale: true, discountPercentage: 25, stock: 12, ...flash,
  },
  { name: "Jean slim azul", type: "jeans", tag: "", description: "Denim elástico de corte ajustado.", category: "men", size: ["30", "32", "34", "36"], images: imgs("ludymar-jean"), colors: [], purchasePrice: 88000, salePrice: 179900, isOnSale: true, discountPercentage: 20, stock: 8 },
  {
    name: "Vestido floral", type: "dresses", tag: "collection", description: "Vestido midi con estampado de flores.", category: "women", size: ["XS", "S", "M", "L"],
    images: [], colors: [
      { name: "Rosa", hex: "#e8a0b4", images: imgs("ludymar-vestido-rosa") },
      { name: "Verde", hex: "#6b8f71", images: imgs("ludymar-vestido-verde") },
      { name: "Negro", hex: "#1c1917", images: imgs("ludymar-vestido-negro") },
    ],
    purchasePrice: 80000, salePrice: 189900, isOnSale: true, discountPercentage: 15, stock: 6, ...flash,
  },
  { name: "Bolso de cuero", type: "accessories", tag: "", description: "Bolso de mano en cuero sintético.", category: "women", size: [], images: imgs("ludymar-bolso"), colors: [], purchasePrice: 100000, salePrice: 209900, isOnSale: false, discountPercentage: 0, stock: 0 },
  { name: "Camiseta dinosaurio", type: "tshirts", tag: "new", description: "Camiseta de algodón con estampado.", category: "boy", size: ["4", "6", "8", "10"], images: imgs("ludymar-dino"), colors: [], purchasePrice: 24000, salePrice: 49900, isOnSale: false, discountPercentage: 0, stock: 20 },
  { name: "Sudadera deportiva", type: "hoodies", tag: "", description: "Sudadera con capucha y bolsillo canguro.", category: "boy", size: ["6", "8", "10", "12"], images: imgs("ludymar-sudadera"), colors: [], purchasePrice: 48000, salePrice: 99900, isOnSale: true, discountPercentage: 30, stock: 5, ...flash },
  { name: "Falda de tul", type: "skirts", tag: "", description: "Falda con capas de tul y cintura elástica.", category: "girl", size: ["4", "6", "8"], images: imgs("ludymar-tul"), colors: [], purchasePrice: 32000, salePrice: 69900, isOnSale: false, discountPercentage: 0, stock: 10 },
  { name: "Conjunto de verano", type: "", tag: "", description: "Blusa y short de algodón.", category: "girl", size: ["2", "4", "6", "8"], images: imgs("ludymar-verano"), colors: [], purchasePrice: 40000, salePrice: 89900, isOnSale: true, discountPercentage: 10, stock: 7 },
].map((p) => ({
  ...p,
  // Stock repartido entre las tallas (el total queda igual a `stock`)
  sizeStock: p.size.map((size, i) => ({ size, qty: Math.floor(p.stock / p.size.length) + (i < p.stock % p.size.length ? 1 : 0) })),
  imageUrl: "",
  createdAt: now,
  updatedAt: now,
}));

await mongoose.connect(process.env.MONGODB_URI);
const { insertedCount } = await mongoose.connection.collection("products").insertMany(products);
console.log(`Insertados ${insertedCount} productos de prueba (3 en oferta relámpago)`);
await mongoose.disconnect();
