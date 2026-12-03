"use client";

import Link from "next/link";
import { createContext, startTransition, useActionState, useContext, useRef, useState, useEffect, type ReactNode, type RefObject } from "react";
import { createOrder } from "@/app/actions/orders";
import { money } from "@/lib/format";

// Carrito en el navegador (localStorage). Guarda una copia de nombre, foto y precio del momento
// en que se agregó; al hacer el pedido el servidor vuelve a calcular todo con los datos actuales.
export type CartLine = {
  key: string; // productId|color|talla
  productId: string;
  name: string;
  image?: string;
  color?: string;
  size?: string;
  price: number;
  qty: number;
  maxQty: number; // stock al agregarlo
};
type NewLine = Omit<CartLine, "key" | "qty">;

type CartApi = {
  lines: CartLine[];
  add: (line: NewLine, from?: HTMLElement | null, qty?: number) => Promise<void>;
  open: () => void;
  clear: () => void; // vacía y cierra (tras crear el pedido)
  iconRef: RefObject<HTMLSpanElement | null>;
};

// v2: precios en COP; los carritos guardados en USD se descartan
const STORAGE_KEY = "ludymar-carrito-v2";
const CartContext = createContext<CartApi | null>(null);

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useCart debe usarse dentro de <CartProvider>");
  return cart;
}

function save(lines: CartLine[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // modo privado o almacenamiento lleno: el carrito sigue funcionando en memoria
  }
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Una copia de la foto "vuela" hasta el ícono del carrito encogiéndose
function flyTo(from: HTMLElement, to: HTMLElement) {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const clone = from.cloneNode(true) as HTMLElement;
  Object.assign(clone.style, {
    position: "fixed",
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: "0",
    zIndex: "60",
    pointerEvents: "none",
    borderRadius: "16px",
    objectFit: "cover",
    transform: "none",
  });
  document.body.append(clone);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  return clone
    .animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.5 },
      ],
      { duration: 550, easing: "cubic-bezier(0.3, 0, 0.2, 1)" }
    )
    .finished.catch(() => {})
    .finally(() => clone.remove());
}

export function CartProvider({ children, customer }: { children: ReactNode; customer: { name: string } | null }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [checkout, setCheckout] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);

  // Cargar después de hidratar (el servidor no conoce localStorage)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw));
    } catch {
      // datos corruptos o almacenamiento bloqueado: empezar vacío
    }
  }, []);

  // Guardar en cada cambio hecho por el usuario (no en un efecto, para no pisar lo guardado al cargar)
  function update(fn: (prev: CartLine[]) => CartLine[]) {
    setLines((prev) => {
      const next = fn(prev);
      save(next);
      return next;
    });
  }

  async function add(line: NewLine, from?: HTMLElement | null, qty = 1) {
    const key = [line.productId, line.color ?? "", line.size ?? ""].join("|");
    update((prev) =>
      prev.some((l) => l.key === key)
        ? prev.map((l) => (l.key === key ? { ...l, ...line, qty: Math.min(l.qty + qty, line.maxQty) } : l))
        : [...prev, { ...line, key, qty: Math.min(qty, line.maxQty) }]
    );

    const icon = iconRef.current;
    if (icon && !prefersReducedMotion()) {
      if (from) await flyTo(from, icon);
      icon.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], {
        duration: 300,
        easing: "ease-out",
      });
    }
    dialog.current?.showModal();
  }

  const setQty = (key: string, qty: number) =>
    update((prev) => prev.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(qty, l.maxQty)) } : l)));
  const remove = (key: string) => update((prev) => prev.filter((l) => l.key !== key));
  const close = () => {
    dialog.current?.close();
    setCheckout(false);
  };
  const clear = () => {
    update(() => []);
    close();
  };
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  return (
    <CartContext value={{ lines, add, open: () => dialog.current?.showModal(), clear, iconRef }}>
      {children}

      <dialog
        ref={dialog}
        aria-label="Carrito de compras"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-none translate-x-full bg-white p-0 transition-[translate,display,overlay] transition-discrete duration-300 ease-out backdrop:bg-black/40 open:translate-x-0 sm:max-w-md starting:open:translate-x-full motion-reduce:transition-none"
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <h2 className="text-lg font-bold">{checkout ? "Datos de envío" : "Tu carrito"}</h2>
            <button type="button" onClick={close} aria-label="Cerrar carrito" className="rounded-full p-2 text-xl leading-none hover:bg-stone-100">
              ×
            </button>
          </header>

          {checkout && lines.length > 0 ? (
            <Checkout lines={lines} customer={customer} subtotal={subtotal} onBack={() => setCheckout(false)} update={update} />
          ) : lines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-stone-500">
              <p>Tu carrito está vacío.</p>
              <button type="button" onClick={close} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-800">
                Seguir comprando
              </button>
            </div>
          ) : (
            <>
              <ul className="flex-1 divide-y divide-stone-200 overflow-y-auto px-4">
                {lines.map((l) => (
                  <li key={l.key} className="flex gap-3 py-4">
                    <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      {l.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.image} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-1">
                      <p className="font-medium leading-snug">{l.name}</p>
                      <p className="text-xs text-stone-500">{[l.color, l.size && `Talla ${l.size}`].filter(Boolean).join(" · ")}</p>
                      <div className="mt-auto flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border border-stone-300">
                          <button
                            type="button"
                            onClick={() => setQty(l.key, l.qty - 1)}
                            disabled={l.qty <= 1}
                            aria-label="Quitar uno"
                            className="px-3 py-1 disabled:opacity-30"
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite">
                            {l.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQty(l.key, l.qty + 1)}
                            disabled={l.qty >= l.maxQty}
                            aria-label="Agregar uno"
                            className="px-3 py-1 disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-semibold tabular-nums">{money.format(l.price * l.qty)}</span>
                      </div>
                      <button type="button" onClick={() => remove(l.key)} className="self-start text-xs text-red-700 hover:underline">
                        Eliminar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <footer className="flex flex-col gap-3 border-t border-stone-200 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-stone-600">Subtotal</span>
                  <span className="text-xl font-bold tabular-nums">{money.format(subtotal)}</span>
                </div>
                {customer ? (
                  <button type="button" onClick={() => setCheckout(true)} className="rounded-lg bg-stone-900 px-4 py-3 font-medium text-white hover:bg-stone-700">
                    Realizar pedido
                  </button>
                ) : (
                  <Link href="/login" onClick={close} className="rounded-lg bg-stone-900 px-4 py-3 text-center font-medium text-white hover:bg-stone-700">
                    Ingresa para hacer tu pedido
                  </Link>
                )}
                <button type="button" onClick={close} className="rounded-lg border border-stone-300 px-4 py-3 font-medium hover:border-stone-500">
                  Seguir comprando
                </button>
              </footer>
            </>
          )}
        </div>
      </dialog>
    </CartContext>
  );
}

// Formulario del pedido: datos de envío. El servidor valida precios y stock; si algo cambió,
// actualiza el carrito (precio nuevo o quita lo agotado) y muestra el aviso.
function Checkout({
  lines,
  customer,
  subtotal,
  onBack,
  update,
}: {
  lines: CartLine[];
  customer: { name: string } | null;
  subtotal: number;
  onBack: () => void;
  update: (fn: (prev: CartLine[]) => CartLine[]) => void;
}) {
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof createOrder>>, fd: FormData) => {
    const result = await createOrder(prev, fd);
    if (result?.prices || result?.remove) {
      const prices = result.prices ?? {};
      const removed = result.remove ?? [];
      update((ls) => ls.filter((l) => !removed.includes(l.key)).map((l) => (l.key in prices ? { ...l, price: prices[l.key] } : l)));
    }
    return result;
  }, null);
  const items = JSON.stringify(lines.map(({ key, productId, color, size, qty, price }) => ({ key, productId, color, size, qty, price })));
  const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";

  return (
    <form
      onSubmit={(e) => {
        // Sin action={}: React 19 vaciaría el formulario aunque haya error
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <input type="hidden" name="items" value={items} />
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
        <p className="text-stone-600">Te escribiremos por WhatsApp para confirmar el pago y el envío.</p>
        <label className="flex flex-col gap-1">
          Nombre completo *
          <input name="name" required maxLength={80} defaultValue={customer?.name} autoComplete="name" className={field} />
        </label>
        <label className="flex flex-col gap-1">
          Celular (WhatsApp) *
          <input name="phone" type="tel" required maxLength={20} autoComplete="tel" inputMode="tel" placeholder="300 123 4567" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            Ciudad *
            <input name="city" required maxLength={60} autoComplete="address-level2" className={field} />
          </label>
          <label className="flex flex-col gap-1">
            Barrio *
            <input name="neighborhood" required maxLength={60} className={field} />
          </label>
        </div>
        <label className="flex flex-col gap-1">
          Dirección *
          <input name="address" required maxLength={120} autoComplete="street-address" placeholder="Calle 10 # 20-30, apto 401" className={field} />
        </label>
        <label className="flex flex-col gap-1">
          Notas
          <textarea name="notes" rows={2} maxLength={300} placeholder="Opcional: horario, referencias…" className={field} />
        </label>
        {state && !state.ok && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
            {state.message}
          </p>
        )}
      </div>
      <footer className="flex flex-col gap-3 border-t border-stone-200 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-stone-600">Total ({lines.reduce((n, l) => n + l.qty, 0)} prendas)</span>
          <span className="text-xl font-bold tabular-nums">{money.format(subtotal)}</span>
        </div>
        <p className="text-xs text-stone-500">El envío se acuerda por WhatsApp.</p>
        <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-4 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
          {pending ? "Enviando pedido..." : "Confirmar pedido"}
        </button>
        <button type="button" onClick={onBack} className="rounded-lg border border-stone-300 px-4 py-3 font-medium hover:border-stone-500">
          ← Volver al carrito
        </button>
      </footer>
    </form>
  );
}

// Al llegar a la página del pedido recién creado: vacía el carrito (y lo cierra)
export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => clear(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Botón del header con contador; el ícono es el destino de la animación "volar al carrito"
export function CartButton() {
  const { lines, open, iconRef } = useCart();
  const count = lines.reduce((n, l) => n + l.qty, 0);

  return (
    <button
      type="button"
      onClick={open}
      aria-label={`Abrir carrito (${count} ${count === 1 ? "producto" : "productos"})`}
      className="relative rounded-full p-2 hover:bg-stone-100"
    >
      <span ref={iconRef} className="inline-flex">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 7h12l-1 13H7L6 7Z" strokeLinejoin="round" />
          <path d="M9 7a3 3 0 0 1 6 0" strokeLinecap="round" />
        </svg>
      </span>
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white tabular-nums">
          {count}
        </span>
      )}
    </button>
  );
}
