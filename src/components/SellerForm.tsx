"use client";

import { useActionState } from "react";
import { createSeller } from "@/app/actions/users";

export function SellerForm() {
  const [state, action, pending] = useActionState(createSeller, null);
  const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";
  return (
    <details className="rounded-xl border border-stone-200 bg-white" open={state ? !state.ok : undefined}>
      <summary className="cursor-pointer px-4 py-3 font-medium">+ Crear usuario (administrador o vendedor)</summary>
      <form action={action} className="grid gap-3 border-t border-stone-200 p-4 text-sm sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          Tipo de cuenta
          <select name="role" defaultValue="pos" className={field}>
            <option value="pos">Vendedor (punto de venta)</option>
            <option value="admin">Administrador (todo el panel)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Nombre
          <input name="name" required maxLength={80} className={field} />
        </label>
        <label className="flex flex-col gap-1">
          Usuario
          <input name="username" required minLength={3} maxLength={30} autoCapitalize="none" autoComplete="off" className={field} />
        </label>
        <label className="flex flex-col gap-1">
          Contraseña (mín. 8)
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-5 py-2 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
            {pending ? "Creando..." : "Crear usuario"}
          </button>
          {state && (
            <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-green-700" : "text-red-700"}>
              {state.message}
            </p>
          )}
        </div>
      </form>
    </details>
  );
}
