import Link from "next/link";
import { CATEGORIES, catalogHref, type Category } from "@/lib/categories";

// Pie de página de la tienda
export function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 text-center sm:px-6">
        <Link href="/" className="text-2xl font-black uppercase tracking-[0.2em] sm:text-3xl">
          LudyMar
        </Link>
        <nav aria-label="Categorías">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm uppercase tracking-[0.15em] text-stone-600">
            {(Object.entries(CATEGORIES) as [Category, string][]).map(([key, label]) => (
              <li key={key}>
                <Link href={catalogHref(key)} className="hover:text-stone-900">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-xs text-stone-500">© {new Date().getFullYear()} LudyMar</p>
      </div>
    </footer>
  );
}
