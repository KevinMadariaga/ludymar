import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

import { CATEGORIES, PRODUCT_TYPES } from "@/lib/categories";

// Bloque de la portada que arma la admin en /admin/inicio:
// - hero: imagen grande de presentación (computador + vertical opcional para celular)
// - products: carrusel de prendas con pestañas por categoría
const homeSectionSchema = new Schema(
  {
    kind: { type: String, required: true, enum: ["hero", "products"] },
    order: { type: Number, default: 0, index: true },
    eyebrow: { type: String, trim: true, maxlength: [60, "El texto pequeño admite hasta 60 caracteres"], default: "" },
    title: { type: String, trim: true, maxlength: [80, "El título admite hasta 80 caracteres"], default: "" },
    // Solo hero (rutas /api/images/<id>)
    image: { type: String, default: "" },
    imageMobile: { type: String, default: "" },
    // Solo products
    categories: {
      type: [{ type: String, enum: { values: Object.keys(CATEGORIES), message: "Categoría no válida" } }],
      default: ["women", "men"],
    },
    source: { type: String, enum: { values: ["new", "latest"], message: "Origen no válido" }, default: "new" },
    type: {
      type: String,
      enum: { values: ["", ...Object.keys(PRODUCT_TYPES)], message: "Tipo de prenda no válido" },
      default: "",
    },
  },
  { timestamps: true }
);

export type HomeSectionDoc = InferSchemaType<typeof homeSectionSchema>;

export const HomeSection: Model<HomeSectionDoc> =
  (models.HomeSection as Model<HomeSectionDoc>) ?? model<HomeSectionDoc>("HomeSection", homeSectionSchema);
