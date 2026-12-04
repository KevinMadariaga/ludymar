import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivateForm, ForgotForm, LoginForm, RegisterForm, ResetForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

// no-referrer: el token del enlace del correo no sale de la página
export const metadata: Metadata = { title: "Ingresar | LudyMar", referrer: "no-referrer", robots: { index: false } };

const TITLES = {
  ingresar: "Inicia sesión",
  registro: "Crea tu cuenta",
  recuperar: "¿Olvidaste tu contraseña?",
  activar: "Activa tu cuenta",
  nueva: "Crea una contraseña nueva",
} as const;
type Tab = keyof typeof TITLES;

// Pestañas con ?tab= (funcionan sin JavaScript): ingresar, registro, recuperar; activar y nueva llegan desde el correo con ?token=
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ tab?: string; token?: string; eliminada?: string }> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab && sp.tab in TITLES ? (sp.tab as Tab) : "ingresar";
  const token = (sp.token ?? "").slice(0, 100);

  const user = await getCurrentUser();
  if (user && tab !== "nueva") redirect(user.role === "admin" ? "/admin" : user.role === "pos" ? "/pos" : "/perfil");

  const tabClass = (active: boolean) =>
    `flex-1 border-b-2 py-3 text-center text-sm font-medium uppercase tracking-widest ${
      active ? "border-stone-900 text-stone-900" : "border-stone-200 text-stone-500 hover:text-stone-900"
    }`;
  const missingToken = (tab === "activar" || tab === "nueva") && !token;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
      {(tab === "ingresar" || tab === "registro") && (
        <nav className="flex" aria-label="Ingresar o crear cuenta">
          <Link href="/login" replace aria-current={tab === "ingresar" ? "page" : undefined} className={tabClass(tab === "ingresar")}>
            Ingresar
          </Link>
          <Link href="/login?tab=registro" replace aria-current={tab === "registro" ? "page" : undefined} className={tabClass(tab === "registro")}>
            Crear cuenta
          </Link>
        </nav>
      )}
      {sp.eliminada && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-center text-sm text-green-800">
          Tu cuenta fue eliminada. Gracias por haber comprado en LudyMar.
        </p>
      )}
      <h1 className="text-center text-xl font-bold">{TITLES[tab]}</h1>
      {missingToken ? (
        <p className="rounded-lg bg-red-50 p-3 text-center text-sm text-red-800">
          El enlace está incompleto. Ábrelo de nuevo desde el correo o{" "}
          <Link href="/login" className="font-semibold underline">
            inicia sesión
          </Link>
          .
        </p>
      ) : tab === "registro" ? (
        <RegisterForm />
      ) : tab === "recuperar" ? (
        <ForgotForm />
      ) : tab === "activar" ? (
        <ActivateForm token={token} />
      ) : tab === "nueva" ? (
        <ResetForm token={token} />
      ) : (
        <LoginForm />
      )}
    </div>
  );
}
