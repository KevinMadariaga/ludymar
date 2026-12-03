// Paleta fija para filtrar por color en el menú. El filtro compara por nombre
// (sin distinguir mayúsculas), así que los productos deben usar estos nombres.
export const PALETTE = [
  { name: "Negro", hex: "#1c1917" },
  { name: "Blanco", hex: "#f5f5f4" },
  { name: "Gris", hex: "#9ca3af" },
  { name: "Beige", hex: "#e7dcc8" },
  { name: "Café", hex: "#7c4a2d" },
  { name: "Azul", hex: "#2f5d9e" },
  { name: "Verde", hex: "#4d7c4f" },
  { name: "Rojo", hex: "#b91c1c" },
  { name: "Rosado", hex: "#f0a6bf" },
  { name: "Amarillo", hex: "#eab308" },
] as const;
