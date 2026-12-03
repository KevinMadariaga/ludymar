import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CATEGORIES, PRODUCT_TYPES, TAGS } from "@/lib/categories";

// Variante de color con sus propias fotos (rutas /api/images/<id> o URLs)
const colorSchema = new Schema(
  {
    name: { type: String, required: [true, "Cada color necesita un nombre"], trim: true },
    hex: { type: String, match: [/^#[0-9a-f]{6}$/i, "Color no válido"], default: "#000000" },
    images: { type: [String], default: [] },
  },
  { _id: false }
);

// Stock de una talla. `size` y `stock` del producto se calculan a partir de esta lista
const sizeStockSchema = new Schema(
  {
    size: { type: String, required: [true, "Cada talla necesita un nombre"], trim: true },
    qty: {
      type: Number,
      min: [0, "La cantidad no puede ser negativa"],
      validate: { validator: Number.isInteger, message: "La cantidad debe ser un número entero" },
      default: 0,
    },
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    name: { type: String, required: [true, "El nombre es obligatorio"], trim: true },
    description: { type: String, trim: true, default: "" },
    category: {
      type: String,
      required: [true, "La categoría es obligatoria"],
      enum: { values: Object.keys(CATEGORIES), message: "Categoría no válida" },
      index: true,
    },
    // Tipo de prenda (opcional): "" = sin tipo
    type: {
      type: String,
      enum: { values: ["", ...Object.keys(PRODUCT_TYPES)], message: "Tipo de prenda no válido" },
      default: "",
    },
    // Estilo dentro del tipo (p. ej. "Cargo", "Rectos"): pestañas de la colección. "" = sin estilo
    subtype: { type: String, trim: true, maxlength: [40, "El estilo admite hasta 40 caracteres"], default: "" },
    // Etiqueta sobre la foto que pone el admin: "" | new | collection
    tag: {
      type: String,
      enum: { values: ["", ...Object.keys(TAGS)], message: "Etiqueta no válida" },
      default: "",
    },
    size: { type: [String], default: [] },
    sizeStock: { type: [sizeStockSchema], default: [] },
    // Solo por compatibilidad con productos antiguos; las fotos nuevas van en `images`
    imageUrl: { type: String, trim: true, default: "" },
    images: { type: [String], default: [] },
    colors: { type: [colorSchema], default: [] },
    // Oferta relámpago vigente en [flashStartsAt, flashEndsAt) — ver src/lib/dates.ts
    flashStartsAt: { type: Date },
    flashEndsAt: { type: Date },
    // Precio de compra (costo interno): nunca debe enviarse al catálogo público
    purchasePrice: { type: Number, min: [0, "El precio de compra no puede ser negativo"], default: 0 },
    salePrice: {
      type: Number,
      required: [true, "El precio de venta es obligatorio"],
      min: [0, "El precio de venta no puede ser negativo"],
    },
    isOnSale: { type: Boolean, default: false },
    discountPercentage: {
      type: Number,
      min: [0, "El descuento mínimo es 0%"],
      max: [100, "El descuento máximo es 100%"],
      default: 0,
    },
    stock: {
      type: Number,
      min: [0, "El stock no puede ser negativo"],
      validate: { validator: Number.isInteger, message: "El stock debe ser un número entero" },
      default: 0,
    },
  },
  { timestamps: true }
);

export type ProductDoc = InferSchemaType<typeof productSchema>;

// Reutilizamos el modelo si ya existe (evita error "OverwriteModelError" en hot reload)
export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) ?? model<ProductDoc>("Product", productSchema);
