import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm, RegisterForm } from "@/components/AuthForms";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Ingresar | LudyMar" };

// Pestañas con ?tab=registro: funcionan sin JavaScript
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/perfil");

  const isRegister = (await searchParams).tab === "registro";
  const tab = (active: boolean) =>
    `flex-1 border-b-2 py-3 text-center text-sm font-medium uppercase tracking-widest ${
      active ? "border-stone-900 text-stone-900" : "border-stone-200 text-stone-500 hover:text-stone-900"
    }`;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
      <nav className="flex" aria-label="Ingresar o crear cuenta">
        <Link href="/login" replace aria-current={!isRegister ? "page" : undefined} className={tab(!isRegister)}>
          Ingresar
        </Link>
        <Link href="/login?tab=registro" replace aria-current={isRegister ? "page" : undefined} className={tab(isRegister)}>
          Crear cuenta
        </Link>
      </nav>
      <h1 className="sr-only">{isRegister ? "Crear cuenta" : "Ingresar"}</h1>
      {isRegister ? <RegisterForm /> : <LoginForm />}
    </div>
  );
}
