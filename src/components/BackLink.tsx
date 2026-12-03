import Link from "next/link";

// Enlace "volver" igual en todas las secciones: arriba del título, en azul para distinguirlo
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="mb-3 inline-flex items-center gap-1.5 self-start rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-800 ring-1 ring-blue-200 transition-[background-color,transform] duration-150 ease-out hover:bg-blue-100 active:scale-[0.97]"
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
        <path d="M12.5 15 7.5 10l5-5" />
      </svg>
      {children}
    </Link>
  );
}
