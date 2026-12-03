"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const LINKS = [
  { href: "/admin", label: "Resumen", icon: icon("M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 4v3h6V4z") },
  { href: "/admin/pedidos", label: "Pedidos", icon: icon("M6 7h12l-1 13H7L6 7zM9 7a3 3 0 0 1 6 0") },
  { href: "/admin/inicio", label: "Portada", icon: icon("M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5") },
  { href: "/admin/productos", label: "Productos", icon: icon("M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3c-1 1.5-2.5 2-4 2S9 5.5 8 4z") },
  { href: "/admin/catalogos", label: "Catálogos TV", icon: icon("M3 5h18v12H3zM8 21h8M12 17v4M10 9l4 2-4 2z") },
  { href: "/admin/ofertas", label: "Ofertas relámpago", icon: icon("M13 3 5 14h6l-1 7 8-11h-6z") },
  { href: "/admin/usuarios", label: "Usuarios", icon: icon("M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6") },
  { href: "/admin/ajustes", label: "Ajustes", icon: icon("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2.3L6 8.8 4 8.5 3 11.5l2 1v1l-2 1 1 3 2-.3 1.5 1.5L7 20l3 1 1-2h2l1 2 3-1-.5-2.3 1.5-1.5 2 .3 1-3-2-1z") },
];

const POS_LINKS = [
  { href: "/pos", label: "Vender", icon: icon("M6 7h12l-1 13H7L6 7zM9 7a3 3 0 0 1 6 0") },
  { href: "/pos/ventas", label: "Ventas", icon: icon("M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21zM10 8h4M10 12h4") },
  { href: "/pos/cambios", label: "Cambios", icon: icon("M4 9h13l-4-4M20 15H7l4 4") },
  { href: "/pos/apartados", label: "Apartados", icon: icon("M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z") },
  { href: "/pos/prestamos", label: "Préstamos", icon: icon("M7 7h11l-3-3M17 17H6l3 3") },
  { href: "/pos/inventario", label: "Inventario", icon: icon("M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10") },
  { href: "/pos/resumen", label: "Resumen del día", icon: icon("M4 20V10M10 20V4M16 20v-7M22 20H2") },
];

type NavLink = { href: string; label: string; icon: React.ReactNode };

function NavList({ links, root, label }: { links: NavLink[]; root: string; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-1">
        {links.map(({ href, label, icon }) => {
          const active = href === root ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                {icon}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Opciones del panel (barra lateral en computador y panel ☰ en el celular)
export const AdminNav = () => <NavList links={LINKS} root="/admin" label="Panel de administración" />;

// Opciones del punto de venta
export const PosNav = () => <NavList links={POS_LINKS} root="/pos" label="Punto de venta" />;
