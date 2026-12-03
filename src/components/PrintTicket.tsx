"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const KEY = "ludymar-ticket-ancho";

// "Ver ticket" abre el ticket en un cuadro con "Imprimir". Al imprimir solo sale el ticket
// (la página usa print:hidden y el ticket oculto con print:block). Con auto, abre la impresión al cargar.
export function TicketButton({ children, auto = false }: { children: ReactNode; auto?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [width, setWidth] = useState<"80" | "58">("80");

  // Ancho del rollo guardado en este equipo (cada caja tiene su impresora)
  useEffect(() => {
    const saved = localStorage.getItem(KEY) === "58" ? "58" : "80";
    setWidth(saved);
    document.documentElement.dataset.ticket = saved;
    if (auto) window.print();
    return () => {
      delete document.documentElement.dataset.ticket;
    };
  }, [auto]);

  function choose(w: "80" | "58") {
    setWidth(w);
    document.documentElement.dataset.ticket = w;
    try {
      localStorage.setItem(KEY, w);
    } catch {
      // almacenamiento bloqueado: vale solo para esta vez
    }
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
        Ver ticket
      </button>
      <dialog
        ref={dialog}
        aria-label="Ticket"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[22rem] overflow-y-auto overscroll-contain rounded-2xl bg-stone-100 p-4 backdrop:bg-black/50 print:hidden"
      >
        <div className="mb-3 flex items-center justify-between gap-2 text-sm">
          <span className="text-stone-600">Rollo de la impresora</span>
          <div className="flex rounded-lg bg-white p-1">
            {(["80", "58"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => choose(w)}
                aria-pressed={width === w}
                className={`rounded-md px-3 py-1 ${width === w ? "bg-stone-900 text-white" : "text-stone-600"}`}
              >
                {w} mm
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-lg shadow">{children}</div>
        <div className="sticky bottom-0 mt-4 grid grid-cols-2 gap-2 bg-stone-100 pt-2">
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 bg-white py-2.5 text-sm font-medium">
            Cerrar
          </button>
          <button type="button" onClick={() => window.print()} className="rounded-lg bg-stone-900 py-2.5 text-sm font-medium text-white hover:bg-stone-700">
            Imprimir
          </button>
        </div>
      </dialog>
    </>
  );
}
