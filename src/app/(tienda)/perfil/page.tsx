import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { ChangePasswordForm, DeleteAccountForm } from "@/components/AuthForms";
import { StatusBadge } from "@/components/OrderView";
import { requireUser } from "@/lib/auth";
import { formatStoreDate } from "@/lib/dates";
import { money } from "@/lib/format";
import { getMyOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mi cuenta | LudyMar" };

const TABS = {
  perfil: "Mi perfil",
  pedidos: "Mis pedidos",
  contrasena: "Cambiar contraseña",
} as const;
type Tab = keyof typeof TABS;

const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";
const card = "rounded-xl border border-stone-200 bg-white p-4 sm:p-6";

// Botón de formularios que aún no guardan (solo visual por ahora)
function SoonButton({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50">
        {children}
      </button>
      <span className="text-xs text-stone-500">Próximamente</span>
    </div>
  );
}

// Mi cuenta: menú (perfil, pedidos, contraseña) + contenido de la opción elegida (?tab=)
export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string; activada?: string; clave?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const raw = sp.tab;
  const tab: Tab = raw && Object.hasOwn(TABS, raw) ? (raw as Tab) : "perfil";
  const orders = await getMyOrders(user.id);
  const active = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length;
  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      {(sp.activada || sp.clave) && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800 md:col-span-2">
          {sp.activada ? "¡Tu cuenta quedó activada! Ya puedes hacer pedidos." : "Contraseña nueva guardada."}
        </p>
      )}
      {/* Menú de la cuenta */}
      <aside className="flex min-w-0 flex-col gap-4">
        <div className={`${card} flex items-center gap-3`}>
          <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-stone-900 text-lg font-semibold text-white">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-sm text-stone-500">{user.email || user.username}</p>
          </div>
        </div>
        <nav aria-label="Mi cuenta" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0">
          <ul className="flex gap-2 md:flex-col md:gap-1 md:rounded-xl md:border md:border-stone-200 md:bg-white md:p-2">
            {(Object.keys(TABS) as Tab[]).map((t) => (
              <li key={t} className="shrink-0">
                <Link
                  href={t === "perfil" ? "/perfil" : `/perfil?tab=${t}`}
                  aria-current={t === tab ? "page" : undefined}
                  className={`flex items-center justify-between gap-2 rounded-full border px-4 py-1.5 text-sm md:rounded-lg md:border-0 md:px-3 md:py-2.5 ${
                    t === tab ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {TABS[t]}
                  {t === "pedidos" && orders.length > 0 && <span className="text-xs tabular-nums opacity-70">{orders.length}</span>}
                </Link>
              </li>
            ))}
            {user.role === "admin" && (
              <li className="shrink-0">
                <Link href="/admin" className="flex rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm text-stone-700 hover:bg-stone-100 md:rounded-lg md:border-0 md:px-3 md:py-2.5">
                  Ir al admin
                </Link>
              </li>
            )}
            <li className="shrink-0 md:mt-1 md:border-t md:border-stone-200 md:pt-1">
              <form action={logout}>
                <button type="submit" className="w-full rounded-full border border-stone-300 bg-white px-4 py-1.5 text-left text-sm text-red-700 hover:bg-red-50 md:rounded-lg md:border-0 md:px-3 md:py-2.5">
                  Cerrar sesión
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Contenido */}
      <div className="flex min-w-0 flex-col gap-6">
        <h1 className="text-xl font-bold sm:text-2xl">{tab === "perfil" ? `Hola, ${user.name.split(" ")[0]}` : TABS[tab]}</h1>

        {tab === "perfil" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/perfil?tab=pedidos" className={`${card} hover:border-stone-400`}>
                <p className="text-sm text-stone-500">Pedidos</p>
                <p className="text-2xl font-bold tabular-nums">{orders.length}</p>
              </Link>
              <Link href="/perfil?tab=pedidos" className={`${card} hover:border-stone-400`}>
                <p className="text-sm text-stone-500">En proceso</p>
                <p className="text-2xl font-bold tabular-nums">{active}</p>
              </Link>
            </div>

            <section className={`${card} flex flex-col gap-4`}>
              <h2 className="font-semibold">Datos personales</h2>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  Nombre
                  <input defaultValue={user.name} autoComplete="name" className={field} />
                </label>
                <label className="flex flex-col gap-1">
                  {user.email ? "Correo" : "Usuario"}
                  <input defaultValue={user.email || user.username} readOnly className={`${field} bg-stone-50 text-stone-500`} />
                </label>
                <label className="flex flex-col gap-1">
                  Celular
                  <input type="tel" placeholder="300 123 4567" autoComplete="tel" className={field} />
                </label>
                <label className="flex flex-col gap-1">
                  Ciudad
                  <input autoComplete="address-level2" className={field} />
                </label>
              </div>
              <SoonButton>Guardar cambios</SoonButton>
            </section>

            <section className={`${card} flex flex-col gap-4`}>
              <h2 className="font-semibold">Dirección de envío</h2>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  Barrio
                  <input className={field} />
                </label>
                <label className="flex flex-col gap-1">
                  Dirección
                  <input autoComplete="street-address" placeholder="Calle 10 # 20-30, apto 401" className={field} />
                </label>
              </div>
              <SoonButton>Guardar dirección</SoonButton>
            </section>
            {user.role === "customer" && (
              <section className="flex flex-col gap-3 rounded-xl border border-red-200 bg-white p-4 sm:p-6">
                <div>
                  <h2 className="font-semibold text-red-800">Eliminar mi cuenta</h2>
                  <p className="text-sm text-stone-600">Borra tu cuenta y tus datos personales. No se puede deshacer.</p>
                </div>
                <DeleteAccountForm />
              </section>
            )}
          </>
        )}

        {tab === "pedidos" &&
          (orders.length === 0 ? (
            <div className={`${card} flex flex-col items-center gap-3 py-12 text-center`}>
              <p className="text-stone-500">Aún no tienes pedidos.</p>
              <Link href="/" className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
                Ir a la tienda
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {orders.map((o) => (
                <li key={o.number} className={`${card} flex flex-col gap-3`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3 text-sm">
                    <div className="flex flex-wrap gap-x-6 gap-y-1">
                      <span>
                        <span className="block text-xs text-stone-500">Pedido</span>
                        <span className="font-semibold">{o.number}</span>
                      </span>
                      <span>
                        <span className="block text-xs text-stone-500">Fecha</span>
                        {formatStoreDate(new Date(o.createdAt))}
                      </span>
                      <span>
                        <span className="block text-xs text-stone-500">Total</span>
                        <span className="font-semibold tabular-nums">{money.format(o.total)}</span>
                      </span>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="flex gap-1.5">
                    {o.items.slice(0, 5).map((i, n) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={n} src={i.image || undefined} alt="" className="h-16 w-12 rounded bg-stone-100 object-cover" />
                    ))}
                    {o.items.length > 5 && <span className="self-center text-xs text-stone-500">+{o.items.length - 5}</span>}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-stone-600">
                      {o.estimatedAt && o.status !== "delivered" && o.status !== "cancelled"
                        ? `Llega aprox. el ${formatStoreDate(new Date(o.estimatedAt))}`
                        : `${o.items.reduce((n, i) => n + i.qty, 0)} prendas`}
                    </span>
                    <Link href={`/pedido/${o.number}`} className="rounded-lg border border-stone-300 px-4 py-2 font-medium hover:border-stone-500">
                      Ver detalle
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        {tab === "contrasena" && (
          <section className={`${card} max-w-md`}>
            <ChangePasswordForm />
          </section>
        )}
      </div>
    </div>
  );
}
