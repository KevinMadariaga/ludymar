import type { Metadata } from "next";
import { setUserRole } from "@/app/actions/users";
import { SellerForm } from "@/components/SellerForm";
import { listUsers, requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Usuarios | Panel LudyMar" };
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" });
const ROLES = { admin: "Admin", pos: "Vendedor", customer: "Cliente" } as const;
const TONE = { admin: "bg-stone-900 text-white", pos: "bg-violet-100 text-violet-900", customer: "bg-stone-100 text-stone-700" } as const;

export default async function AdminUsers() {
  const me = await requireAdmin();
  // Solo cuentas del equipo: los clientes que se registran en la tienda no se listan
  const users = (await listUsers()).filter((u) => u.role === "admin" || u.role === "pos");
  const sellers = users.filter((u) => u.role === "pos").length;

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Usuarios ({users.length})</h1>
        <p className="text-sm text-stone-500">
          {users.length - sellers} administradores · {sellers} vendedores
        </p>
      </div>
      <SellerForm />
      <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {users.map((u) => {
          const role = u.role === "admin" || u.role === "pos" ? u.role : "customer";
          return (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {u.name} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${TONE[role]}`}>{ROLES[role]}</span>
                </p>
                <p className="truncate text-sm text-stone-500">
                  {u.login} · {dateFmt.format(u.createdAt)}
                </p>
              </div>
              {role !== "admin" && u.id !== me.id && (
                <form action={setUserRole}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="role" value="customer" />
                  <button type="submit" className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium hover:border-stone-500">
                    Quitar acceso
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
