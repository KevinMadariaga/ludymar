import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LudyMar | Ropa y accesorios",
  description: "Tienda virtual de ropa y accesorios para hombre, mujer, niño y niña.",
};

// Común a la tienda (`(tienda)/layout.tsx`) y al panel (`admin/layout.tsx`)
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      {/* overflow-x-clip: la imagen de presentación ocupa todo el ancho sin barra horizontal */}
      <body className="flex min-h-dvh flex-col overflow-x-clip bg-stone-50 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
