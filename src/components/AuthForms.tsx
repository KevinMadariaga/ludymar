"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import {
  activateAccount,
  changePassword,
  deleteAccount,
  login,
  register,
  requestReset,
  resendActivation,
  resetPassword,
  type AuthState,
} from "@/app/actions/auth";

const input =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base focus:border-stone-900 focus:outline-none";
const label = "flex flex-col gap-1 text-sm font-medium";
const submit =
  "rounded-lg bg-stone-900 px-4 py-3 font-medium text-white transition-transform duration-150 ease-out hover:bg-stone-700 active:scale-[0.98] disabled:opacity-50";
const link = "font-semibold text-stone-900 underline underline-offset-4 hover:text-stone-600";

// Mensaje del servidor: verde si salió bien, rojo si no
function Message({ state }: { state: AuthState }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-lg p-3 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
      {state.message}
    </p>
  );
}

// "Enviar el enlace otra vez" (cuenta sin activar)
function ResendActivation({ email }: { email: string }) {
  const [state, action, pending] = useActionState(resendActivation, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="email" value={email} />
      <button type="submit" disabled={pending} className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-medium hover:border-stone-500 disabled:opacity-50">
        {pending ? "Enviando..." : "Enviar el enlace otra vez"}
      </button>
      <Message state={state} />
    </form>
  );
}

function Password({ name = "password", text, autoComplete }: { name?: string; text: string; autoComplete: string }) {
  return (
    <label className={label}>
      {text}
      <input name={name} type="password" required minLength={autoComplete === "new-password" ? 8 : undefined} autoComplete={autoComplete} className={input} />
    </label>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        <label className={label}>
          Correo o usuario
          <input name="identifier" required autoComplete="username" autoCapitalize="none" className={input} />
        </label>
        <Password text="Contraseña" autoComplete="current-password" />
        <Link href="/login?tab=recuperar" className="-mt-2 self-end text-sm text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <Message state={state} />
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
      {state?.resend && <ResendActivation email={state.resend} />}
      <p className="border-t border-stone-200 pt-4 text-center text-sm text-stone-600">
        ¿No tienes cuenta?{" "}
        <Link href="/login?tab=registro" className={link}>
          Regístrate
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, null);
  // Enviado: se muestra el aviso en lugar del formulario
  if (state?.ok) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-4xl" aria-hidden="true">✉️</p>
        <p className="text-lg font-semibold">Revisa tu correo</p>
        <Message state={state} />
        <p className="text-sm text-stone-600">
          ¿Ya activaste tu cuenta?{" "}
          <Link href="/login" className={link}>
            Inicia sesión
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        <label className={label}>
          Nombre
          <input name="name" required maxLength={80} autoComplete="name" className={input} />
        </label>
        <label className={label}>
          Correo
          <input name="email" type="email" required autoComplete="email" className={input} />
          <span className="text-xs font-normal text-stone-500">Te enviaremos un enlace para activar tu cuenta.</span>
        </label>
        <label className={label}>
          Contraseña
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
          <span className="text-xs font-normal text-stone-500">Mínimo 8 caracteres.</span>
        </label>
        <Password name="confirm" text="Confirmar contraseña" autoComplete="new-password" />
        <Message state={state} />
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Creando cuenta..." : "Crear cuenta"}
        </button>
      </form>
      {state?.resend && <ResendActivation email={state.resend} />}
      <p className="border-t border-stone-200 pt-4 text-center text-sm text-stone-600">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className={link}>
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}

// "¿Olvidaste tu contraseña?": pide el correo y envía el enlace
export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, null);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-stone-600">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
      <form action={action} className="flex flex-col gap-4">
        <label className={label}>
          Correo
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <Message state={state} />
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Enviando..." : "Enviar enlace"}
        </button>
      </form>
      <p className="border-t border-stone-200 pt-4 text-center text-sm text-stone-600">
        <Link href="/login" className={link}>
          Volver a iniciar sesión
        </Link>
      </p>
    </div>
  );
}

// Página del enlace de activación: se activa al tocar el botón (los lectores de correo que abren enlaces solos no la activan)
export function ActivateForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(activateAccount, null);
  return (
    <form action={action} className="flex flex-col gap-4 text-center">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-stone-600">Toca el botón para activar tu cuenta y empezar a comprar.</p>
      <Message state={state} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? "Activando..." : "Activar mi cuenta"}
      </button>
      <Link href="/login" className="text-sm text-stone-600 underline underline-offset-4">
        Ir a iniciar sesión
      </Link>
    </form>
  );
}

// Página del enlace de contraseña nueva
export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <label className={label}>
        Contraseña nueva
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <span className="text-xs font-normal text-stone-500">Mínimo 8 caracteres.</span>
      </label>
      <Password name="confirm" text="Confirmar contraseña" autoComplete="new-password" />
      <Message state={state} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? "Guardando..." : "Guardar contraseña"}
      </button>
    </form>
  );
}

// Mi cuenta → Cambiar contraseña
export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="flex flex-col gap-4 text-sm">
      <Password name="current" text="Contraseña actual" autoComplete="current-password" />
      <label className={label}>
        Nueva contraseña
        <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <span className="text-xs font-normal text-stone-500">Mínimo 8 caracteres.</span>
      </label>
      <Password name="confirm" text="Confirmar nueva contraseña" autoComplete="new-password" />
      <Message state={state} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "Guardando..." : "Cambiar contraseña"}
        </button>
        <Link href="/login?tab=recuperar" className="text-xs text-stone-500 underline underline-offset-4">
          ¿No recuerdas la actual?
        </Link>
      </div>
    </form>
  );
}

// Mi cuenta → Eliminar mi cuenta: panel de confirmación con la contraseña
export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="self-start rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-700 transition-transform duration-150 ease-out hover:bg-red-50 active:scale-[0.98]"
      >
        Eliminar mi cuenta
      </button>
      <dialog
        ref={dialog}
        aria-label="Eliminar mi cuenta"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 backdrop:bg-black/50"
      >
        <form action={action} className="flex flex-col gap-4 p-5 sm:p-6">
          <h2 className="text-lg font-bold">¿Eliminar tu cuenta?</h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-stone-600">
            <li>Se borran tu cuenta, tus datos y tus sesiones. No se puede deshacer.</li>
            <li>Tus pedidos anteriores quedan en la tienda sin tus datos personales.</li>
            <li>Podrás volver a registrarte con el mismo correo.</li>
          </ul>
          <Password text="Escribe tu contraseña para confirmar" autoComplete="current-password" />
          <Message state={state} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 py-2.5 text-sm font-medium hover:border-stone-500">
              Cancelar
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-red-700 py-2.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50">
              {pending ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
