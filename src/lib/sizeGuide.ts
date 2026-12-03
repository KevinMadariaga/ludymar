import type { Category } from "@/lib/categories";

// ponytail: medidas estándar de referencia; reemplazar por las tablas reales de la tienda
export type SizeTable = { headers: string[]; rows: string[][]; note: string };

const adultNote = "Mide sobre la ropa interior, con la cinta ajustada pero sin apretar. Si estás entre dos tallas, elige la mayor.";
const kidsNote = "La talla corresponde aproximadamente a la edad. Si tu niño/a es alto/a para su edad, elige la talla siguiente.";

export const SIZE_GUIDE: Record<Category, SizeTable> = {
  men: {
    headers: ["Talla", "Pecho (cm)", "Cintura (cm)", "Jean (talla)"],
    rows: [
      ["S", "88–96", "73–81", "30"],
      ["M", "96–104", "81–89", "32"],
      ["L", "104–112", "89–97", "34"],
      ["XL", "112–120", "97–105", "36"],
    ],
    note: adultNote,
  },
  women: {
    headers: ["Talla", "Busto (cm)", "Cintura (cm)", "Cadera (cm)"],
    rows: [
      ["XS", "78–82", "60–64", "86–90"],
      ["S", "82–86", "64–68", "90–94"],
      ["M", "86–92", "68–74", "94–100"],
      ["L", "92–98", "74–80", "100–106"],
    ],
    note: adultNote,
  },
  boy: {
    headers: ["Talla", "Edad", "Estatura (cm)"],
    rows: [
      ["4", "3–4 años", "98–104"],
      ["6", "5–6 años", "110–116"],
      ["8", "7–8 años", "122–128"],
      ["10", "9–10 años", "134–140"],
      ["12", "11–12 años", "146–152"],
    ],
    note: kidsNote,
  },
  girl: {
    headers: ["Talla", "Edad", "Estatura (cm)"],
    rows: [
      ["2", "1–2 años", "86–92"],
      ["4", "3–4 años", "98–104"],
      ["6", "5–6 años", "110–116"],
      ["8", "7–8 años", "122–128"],
    ],
    note: kidsNote,
  },
};
