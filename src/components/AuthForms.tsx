"use client";

import { useActionState } from "react";
import { login, register } from "@/app/actions/auth";

const input =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-stone-900 focus:outline-none";
const label = "flex flex-col gap-1 text-sm font-medium";
const submit =
  "rounded-lg bg-stone-900 px-4 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-50";

function FormError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
      {message}
    </p>
  ) : null;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={label}>
        Correo o usuario
        <input name="identifier" required autoComplete="username" autoCapitalize="none" className={input} />
      </label>
      <label className={label}>
        Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      <FormError message={state?.message} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={label}>
        Nombre
        <input name="name" required autoComplete="name" className={input} />
      </label>
      <label className={label}>
        Correo
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className={label}>
        Contraseña
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <span className="text-xs font-normal text-stone-500">Mínimo 8 caracteres.</span>
      </label>
      <FormError message={state?.message} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? "Creando cuenta..." : "Crear cuenta"}
      </button>
    </form>
  );
}
