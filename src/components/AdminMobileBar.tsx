"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";

// Barra superior del panel en el celular: ☰ abre las opciones (el mismo contenido de la barra lateral)
export function AdminMobileBar({ children, title = "Panel" }: { children: ReactNode; title?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 lg:hidden">
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`Abrir menú: ${title}`} className="rounded-full p-2 hover:bg-stone-100">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
        </svg>
      </button>
      <p className="text-sm font-black uppercase tracking-[0.2em]">
        LudyMar <span className="font-medium tracking-normal text-stone-500 normal-case">· {title}</span>
      </p>
      <Link href="/" className="rounded-lg px-2 py-1.5 text-sm text-stone-600 hover:bg-stone-100">
        Tienda ↗
      </Link>

      <dialog
        ref={dialog}
        aria-label={`Menú: ${title}`}
        // Cerrar al tocar fuera o al elegir una opción
        onClick={(e) => (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) && close()}
        className="m-0 h-dvh max-h-none w-[80%] max-w-xs overflow-y-auto overscroll-contain bg-white p-0 backdrop:bg-black/40"
      >
        {children}
      </dialog>
    </header>
  );
}
