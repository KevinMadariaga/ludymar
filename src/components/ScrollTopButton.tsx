"use client";

import { useEffect, useState } from "react";

// Burbuja para volver arriba: aparece al bajar más de una pantalla (solo en la tienda)
export function ScrollTopButton({ raised = false }: { raised?: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Volver arriba"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed ${raised ? "bottom-22" : "bottom-5"} right-6 z-30 flex size-12 items-center justify-center rounded-full bg-stone-900 text-xl text-white shadow-lg transition-[opacity,transform] duration-200 hover:bg-stone-700 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      ↑
    </button>
  );
}
