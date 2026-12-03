import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { saleItemSchema } from "@/models/Sale";

// Préstamo de prendas: al prestar salen del stock; "devuelto" las regresa; "vendido" crea la venta.
const loanSchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // P-0001
    seller: { id: { type: Schema.Types.ObjectId, ref: "User" }, name: String },
    person: {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
    },
    items: { type: [saleItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["lent", "returned", "sold"], default: "lent", index: true },
    lentDay: { type: String, required: true },
    closedAt: { type: Date },
    sale: { type: String, default: "" }, // número de la venta si se vendió
    notes: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true }
);

export type LoanDoc = InferSchemaType<typeof loanSchema>;

export const Loan: Model<LoanDoc> = (models.Loan as Model<LoanDoc>) ?? model<LoanDoc>("Loan", loanSchema);
