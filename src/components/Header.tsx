import Link from "next/link";
import { connection } from "next/server";
import { CartButton } from "@/components/Cart";
import { MobileMenu } from "@/components/MobileMenu";
import { SearchOverlay } from "@/components/SearchOverlay";
import { CATEGORIES, PRODUCT_TYPES, catalogHref, type Category } from "@/lib/categories";
import { PALETTE } from "@/lib/colors";
import { getMenuFacets, getSearchSuggestions, type MenuFacets } from "@/lib/products";

const heading = "mb-3 text-xs font-semibold uppercase tracking-widest text-stone-900";
const item = "text-sm text-stone-600 hover:text-stone-900 hover:underline underline-offset-4";

// Contenido del menú de una categoría (escritorio). Se muestra con CSS al pasar el mouse
// o al llegar con el teclado (Tab); no necesita JavaScript.
function MegaMenu({ category, facets }: { category: Category; facets: MenuFacets[Category] }) {
  const colors = PALETTE.filter((c) => facets.colors.includes(c.name));
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-3 gap-10 px-6 py-8">
      <div>
        <p className={heading}>Explorar</p>
        <ul className="flex flex-col gap-2">
          <li>
            <Link href={catalogHref(category, { new: "1" })} className={item}>
              Lo nuevo
            </Link>
          </li>
          <li>
            <Link href={catalogHref(category)} className={item}>
              Todos los productos
            </Link>
          </li>
        </ul>
      </div>
      {facets.types.length > 0 && (
      <div>
        <p className={heading}>Por categoría</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
          {facets.types.map((type) => (
            <li key={type}>
              <Link href={catalogHref(category, { type })} className={item}>
                {PRODUCT_TYPES[type]}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      )}
      {colors.length > 0 && (
      <div>
        <p className={heading}>Color</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
          {colors.map((c) => (
            <li key={c.name}>
              <Link href={catalogHref(category, { color: c.name })} className={`${item} inline-flex items-center gap-2`}>
                <span className="size-3 rounded-full border border-stone-300" style={{ backgroundColor: c.hex }} />
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  );
}

function AccountLink({ className }: { className: string }) {
  return (
    <Link href="/login" aria-label="Mi cuenta" className={`rounded-full p-2 hover:bg-stone-100 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" strokeLinecap="round" />
      </svg>
    </Link>
  );
}

// Barra superior fija: categorías | logo | buscador, cuenta y carrito
export async function Header() {
  // El menú depende de los productos actuales: se arma en cada petición, no al compilar
  await connection();
  const [facets, suggestions] = await Promise.all([getMenuFacets(), getSearchSuggestions()]);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:gap-4 sm:px-6 lg:h-20">
        <div className="flex h-full items-center">
          <MobileMenu facets={facets} />
          <AccountLink className="md:hidden" />
          <nav aria-label="Categorías" className="hidden h-full lg:block">
            <ul className="flex h-full gap-8">
              {Object.entries(CATEGORIES).map(([key, label]) => (
                <li key={key} className="group flex h-full items-center">
                  <Link
                    href={catalogHref(key as Category)}
                    className="border-b-2 border-transparent py-1 text-sm font-medium uppercase tracking-widest group-hover:border-stone-900"
                  >
                    {label}
                  </Link>
                  <div className="invisible absolute inset-x-0 top-full border-b border-stone-200 bg-white opacity-0 shadow-lg transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100">
                    <MegaMenu category={key as Category} facets={facets[key as Category]} />
                  </div>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Link href="/" className="text-xl font-black uppercase tracking-[0.2em] sm:text-3xl sm:tracking-[0.25em] lg:text-4xl">
          LudyMar
        </Link>

        <div className="flex items-center justify-end gap-0.5 sm:gap-2">
          {/* /login redirige a /perfil o /admin si ya hay sesión */}
          <AccountLink className="hidden md:block" />
          <SearchOverlay {...suggestions} />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
