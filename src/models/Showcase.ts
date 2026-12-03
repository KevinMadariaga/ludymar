import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Catálogo animado para mostrar en un televisor. Se abre con /catalogo/<slug> (código al azar).
const showcaseSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    items: {
      type: [{ _id: false, product: { type: Schema.Types.ObjectId, ref: "Product", required: true }, color: { type: String, default: "" } }],
      validate: { validator: (v: unknown[]) => v.length <= 100, message: "Máximo 100 prendas por catálogo" },
    },
    seconds: { type: Number, min: 3, max: 15, default: 6 }, // segundos por foto
    transition: { type: String, enum: ["zoom", "fade"], default: "zoom" },
    orientation: { type: String, enum: ["horizontal", "vertical"], default: "horizontal" }, // por defecto; el TV puede cambiarla
    showPrice: { type: Boolean, default: true },
    active: { type: Boolean, default: true }, // pausado = el link muestra "no disponible"
  },
  { timestamps: true }
);

export type ShowcaseDoc = InferSchemaType<typeof showcaseSchema>;

export const Showcase: Model<ShowcaseDoc> = (models.Showcase as Model<ShowcaseDoc>) ?? model<ShowcaseDoc>("Showcase", showcaseSchema);
