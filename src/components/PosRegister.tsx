"use client";
import { BackLink } from "@/components/BackLink";

import {
  startTransition,
  useActionState,
  useMemo,
  useRef,
  useState,
} from "react";
import { lookupCredit, submitPos } from "@/app/actions/pos";
import { PriceInput } from "@/components/ProductForm";
import { CATEGORIES, type Category } from "@/lib/categories";
import { money } from "@/lib/format";
import {
  PAYMENT_METHODS,
  discountAmount,
  type DiscountType,
  type PaymentMethod,
} from "@/lib/posConfig";
import type { PublicProduct } from "@/lib/products";

type Line = {
  key: string;
  productId: string;
  name: string;
  image: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: number;
  maxQty: number;
};

const field =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base sm:text-sm";
const normalize = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

// Pantalla de venta: buscar prendas, armar el ticket y cobrar
const TITLES = {
  sale: "Vender",
  layaway: "Nuevo apartado",
  loan: "Nuevo préstamo",
  exchange: "Cambio: elige la prenda nueva",
} as const;
const BACK = {
  layaway: ["/pos/apartados", "Apartados"],
  loan: ["/pos/prestamos", "Préstamos"],
} as const;

// Prenda que el cliente devuelve en un cambio
export type ReturnedLine = {
  doc: string;
  line: number;
  name: string;
  color: string;
  size: string;
  image: string;
  unitPaid: number;
  remaining: number;
};

// mode fijo: Vender (venta), Apartados (?crear=1) o Préstamos (?crear=1) usan esta misma pantalla
export function PosRegister({
  products,
  today,
  mode = "sale",
  returned,
  canChangeDate = false,
}: {
  products: PublicProduct[];
  today: string;
  mode?: Mode;
  returned?: ReturnedLine;
  canChangeDate?: boolean; // solo el admin registra ventas de días pasados
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [lines, setLines] = useState<Line[]>([]);
  const [picking, setPicking] = useState<{
    p: PublicProduct;
    color: string;
  } | null>(null);
  const picker = useRef<HTMLDialogElement>(null);
  // Celular: el ticket es la pantalla principal y las prendas se eligen en una pantalla aparte
  const [browsing, setBrowsing] = useState(false);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((t, l) => t + l.unitPrice * l.qty, 0);
  const header = (
    <div>
      {(mode === "layaway" || mode === "loan") && <BackLink href={BACK[mode][0]}>{BACK[mode][1]}</BackLink>}
      {mode === "exchange" && returned && <BackLink href={`/pos/cambios?doc=${returned.doc}`}>{returned.doc}</BackLink>}
      <h1 className="text-xl font-bold sm:text-2xl">{TITLES[mode]}</h1>
    </div>
  );

  const shown = useMemo(() => {
    const q = normalize(query.trim());
    return products
      .filter(
        (p) =>
          (!category || p.category === category) &&
          (!q || normalize(p.name).includes(q)) &&
          // Cambio: solo prendas de igual o mayor valor que la devuelta
          (!returned || p.finalPrice >= returned.unitPaid),
      )
      .flatMap((p) =>
        (p.colors.length ? p.colors : [undefined]).map((color) => ({
          p,
          color,
        })),
      ); // una tarjeta por color
  }, [products, query, category, returned]);

  function pick(p: PublicProduct, color = "") {
    setPicking({ p, color });
    picker.current?.showModal();
  }

  function add(line: Omit<Line, "key">) {
    const key = [line.productId, line.color, line.size].join("|");
    // Cambio: una prenda por una; elegir otra reemplaza la anterior
    if (mode === "exchange") {
      setLines([{ ...line, key, qty: 1, maxQty: 1 }]);
      picker.current?.close();
      setBrowsing(false);
      return;
    }
    setLines((prev) =>
      prev.some((l) => l.key === key)
        ? prev.map((l) =>
            l.key === key
              ? { ...l, qty: Math.min(l.qty + line.qty, l.maxQty) }
              : l,
          )
        : [...prev, { ...line, key }],
    );
    picker.current?.close();
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6">
      <div className="lg:hidden">{header}</div>
      {/* Productos: en computador a la izquierda; en el celular, pantalla completa al tocar "Agregar prendas" */}
      <section
        className={`min-w-0 flex-col gap-4 lg:flex ${
          browsing ? "fixed inset-0 z-40 flex overflow-y-auto *:shrink-0 bg-stone-50 p-4 pb-24 lg:static lg:z-auto lg:overflow-visible lg:bg-transparent lg:p-0" : "hidden"
        }`}
      >
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <h2 className="text-lg font-bold">Elegir prendas</h2>
          <button type="button" onClick={() => setBrowsing(false)} aria-label="Cerrar" className="rounded-full p-2 text-xl leading-none hover:bg-stone-200">
            ×
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="hidden lg:block">{header}</div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar prenda por nombre"
            aria-label="Buscar prenda"
            className={`${field} sm:max-w-xs`}
          />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {(
            [["", "Todas"], ...Object.entries(CATEGORIES)] as [
              Category | "",
              string,
            ][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              aria-pressed={category === key}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${category === key ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 py-12 text-center text-stone-500">
            No hay prendas con stock con ese nombre.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {shown.map(({ p, color }) => (
              <li key={`${p.id}-${color?.name ?? ""}`}>
                <button
                  type="button"
                  onClick={() => pick(p, color?.name)}
                  className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white text-left hover:border-stone-500"
                >
                  <div className="aspect-[4/5] w-full shrink-0 overflow-hidden bg-stone-100">
                    {(color?.images[0] ?? p.images[0]) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={color?.images[0] ?? p.images[0]}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  {/* Alto fijo: el nombre ocupa máximo 2 líneas con letra más pequeña si es largo */}
                  <div className="flex flex-1 flex-col gap-0.5 p-2.5">
                    <span
                      className={`line-clamp-2 h-[2.25rem] font-medium leading-[1.125rem] ${p.name.length > 28 ? "text-xs" : "text-sm"}`}
                      title={p.name}
                    >
                      {p.name}
                    </span>
                    <span className="flex h-4 items-center gap-1.5 truncate text-xs text-stone-600">
                      {color && (
                        <>
                          <span
                            className="size-3 shrink-0 rounded-full border border-stone-300"
                            style={{ background: color.hex }}
                          />
                          {color.name}
                        </>
                      )}
                    </span>
                    <span className="mt-auto pt-1 text-sm font-semibold tabular-nums">
                      {money.format(p.finalPrice)}
                    </span>
                    {returned && (
                      <span
                        className={`text-xs font-medium ${p.finalPrice === returned.unitPaid ? "text-green-700" : "text-amber-800"}`}
                      >
                        {p.finalPrice === returned.unitPaid
                          ? "Mismo valor"
                          : `+ ${money.format(p.finalPrice - returned.unitPaid)}`}
                      </span>
                    )}
                    <span className="text-xs text-stone-500">
                      Stock: {p.stock}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Ticket
        lines={lines}
        setLines={setLines}
        today={today}
        mode={mode}
        returned={returned}
        canChangeDate={canChangeDate}
        onBrowse={() => setBrowsing(true)}
      />

      {/* Celular, eligiendo prendas: barra fija que vuelve al ticket */}
      {browsing && (
        <button
          type="button"
          onClick={() => setBrowsing(false)}
          className="fixed inset-x-3 bottom-3 z-50 flex items-center justify-between rounded-xl bg-stone-900 px-4 py-3 text-white shadow-lg transition-transform duration-150 ease-out active:scale-[0.98] lg:hidden"
        >
          <span className="text-sm">{count > 0 ? `Ver ticket · ${count} ${count === 1 ? "prenda" : "prendas"}` : "Volver al ticket"}</span>
          {count > 0 && <span className="font-semibold tabular-nums">{money.format(subtotal)} →</span>}
        </button>
      )}

      <dialog
        ref={picker}
        aria-label="Elegir talla y color"
        onClick={(e) => e.target === e.currentTarget && picker.current?.close()}
        onClose={() => setPicking(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 backdrop:bg-black/40"
      >
        {picking && (
          <Picker
            key={`${picking.p.id}-${picking.color}`}
            p={picking.p}
            initialColor={picking.color}
            lines={lines}
            onAdd={add}
            onCancel={() => picker.current?.close()}
          />
        )}
      </dialog>
    </div>
  );
}

// Elegir color, talla y cantidad de una prenda
function Picker({
  p,
  initialColor,
  lines,
  onAdd,
  onCancel,
}: {
  p: PublicProduct;
  initialColor: string;
  lines: Line[];
  onAdd: (l: Omit<Line, "key">) => void;
  onCancel: () => void;
}) {
  const sizes = p.sizeStock.filter((s) => s.qty > 0);
  const [color, setColor] = useState(initialColor || p.colors[0]?.name || "");
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0].size : "");
  const [qty, setQty] = useState(1);
  // Lo que ya está en el ticket de esta talla (cualquier color) cuenta contra el stock
  const inTicket = lines
    .filter((l) => l.productId === p.id && l.size === size)
    .reduce((n, l) => n + l.qty, 0);
  const available =
    (p.sizeStock.length
      ? (p.sizeStock.find((s) => s.size === size)?.qty ?? 0)
      : p.stock) - inTicket;
  const image =
    p.colors.find((c) => c.name === color)?.images[0] ?? p.images[0] ?? "";
  const ready = (!p.sizeStock.length || size) && available >= qty && qty > 0;

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <div className="h-24 w-18 shrink-0 overflow-hidden rounded-lg bg-stone-100">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div>
          <p className="font-semibold leading-snug">{p.name}</p>
          <p className="tabular-nums">{money.format(p.finalPrice)}</p>
          {p.finalPrice < p.salePrice && (
            <p className="text-xs text-stone-400 line-through">
              {money.format(p.salePrice)}
            </p>
          )}
        </div>
      </div>

      {p.colors.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Color</legend>
          <div className="flex flex-wrap gap-2">
            {p.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColor(c.name)}
                aria-pressed={color === c.name}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${color === c.name ? "border-stone-900 ring-1 ring-stone-900" : "border-stone-300"}`}
              >
                <span
                  className="size-4 rounded-full border border-stone-300"
                  style={{ background: c.hex }}
                />
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {p.sizeStock.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Talla</legend>
          <div className="flex flex-wrap gap-2">
            {p.sizeStock.map((s) => (
              <button
                key={s.size}
                type="button"
                disabled={s.qty <= 0}
                onClick={() => {
                  setSize(s.size);
                  setQty(1);
                }}
                aria-pressed={size === s.size}
                className={`min-w-12 rounded-lg border px-3 py-2 text-sm disabled:opacity-30 ${size === s.size ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300"}`}
              >
                {s.size}
                <span className="block text-[10px] opacity-70">{s.qty} u.</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Cantidad</span>
        <div className="flex items-center rounded-lg border border-stone-300">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Quitar uno"
            className="px-3 py-1.5"
          >
            −
          </button>
          <span className="min-w-8 text-center tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => q + 1)}
            disabled={qty >= available}
            aria-label="Agregar uno"
            className="px-3 py-1.5 disabled:opacity-30"
          >
            +
          </button>
        </div>
      </div>
      {(size || !p.sizeStock.length) && available <= 0 && (
        <p className="text-sm text-red-700">
          Ya está todo el stock de esta talla en el ticket.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-stone-300 py-2.5 text-sm font-medium"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() =>
            onAdd({
              productId: p.id,
              name: p.name,
              image,
              color,
              size,
              qty,
              unitPrice: p.finalPrice,
              maxQty: qty + Math.max(available - qty, 0) + inTicket,
            })
          }
          className="rounded-lg bg-stone-900 py-2.5 text-sm font-medium text-white disabled:opacity-40"
        >
          {p.sizeStock.length && !size ? "Elige una talla" : "Agregar"}
        </button>
      </div>
    </div>
  );
}

type Mode = "sale" | "layaway" | "loan" | "exchange";

// Ticket: prendas y, según el modo, cobro (venta), abono y plazo (apartado) o quién se las lleva (préstamo)
function Ticket({
  lines,
  setLines,
  today,
  mode,
  returned,
  canChangeDate,
  onBrowse,
}: {
  lines: Line[];
  setLines: React.Dispatch<React.SetStateAction<Line[]>>;
  today: string;
  mode: Mode;
  returned?: ReturnedLine;
  canChangeDate: boolean;
  onBrowse: () => void;
}) {
  const [state, action, pending] = useActionState(submitPos, null);
  const [discountType, setDiscountType] = useState<DiscountType>("");
  const [discountValue, setDiscountValue] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [received, setReceived] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [delivery, setDelivery] = useState(false);
  const [credit, setCredit] = useState<{
    number: string;
    amount: number;
    name: string;
  } | null>(null);
  const [creditInput, setCreditInput] = useState("");
  const [creditMsg, setCreditMsg] = useState("");

  const subtotal = lines.reduce((t, l) => t + l.unitPrice * l.qty, 0);
  const discount =
    mode === "sale" ? discountAmount(subtotal, discountType, discountValue) : 0;
  const total = subtotal - discount;
  const creditUsed =
    mode === "sale" && credit ? Math.min(credit.amount, total) : 0;
  const toPay = total - creditUsed;
  const items = JSON.stringify(
    lines.map(({ productId, color, size, qty }) => ({
      productId,
      color,
      size,
      qty,
    })),
  );
  const setQty = (key: string, qty: number) =>
    setLines((ls) =>
      ls.map((l) =>
        l.key === key ? { ...l, qty: Math.max(1, Math.min(qty, l.maxQty)) } : l,
      ),
    );
  const needsPerson = mode !== "sale" || delivery;
  // Cambio: se paga solo la diferencia (las nuevas deben valer igual o más)
  const returnedValue = returned ? returned.unitPaid : 0; // una prenda por una
  const difference = total - returnedValue;

  async function applyCredit() {
    setCreditMsg("");
    const res = await lookupCredit(creditInput);
    if (res.ok && res.amount)
      setCredit({
        number: creditInput.trim().toUpperCase(),
        amount: res.amount,
        name: res.name ?? "",
      });
    else setCreditMsg(res.message);
  }

  const submitLabel =
    mode === "sale"
      ? `Cobrar ${money.format(toPay)}`
      : mode === "layaway"
        ? `Apartar (abono ${money.format(deposit)})`
        : mode === "loan"
          ? "Registrar préstamo"
          : difference > 0
            ? `Hacer cambio (cobrar ${money.format(difference)})`
            : "Hacer cambio";

  return (
    <form
      id="ticket"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex scroll-mt-20 flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
    >
      <input type="hidden" name="items" value={items} />
      <input type="hidden" name="mode" value={mode} />
      <h2 className="text-lg font-bold">
        {
          {
            sale: "Ticket",
            layaway: "Apartado",
            loan: "Préstamo",
            exchange: "Cambio",
          }[mode]
        }
      </h2>
      {mode === "exchange" && returned && (
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
          <input type="hidden" name="doc" value={returned.doc} />
          <input type="hidden" name="line" value={returned.line} />
          <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-white">
            {returned.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={returned.image}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-xs font-semibold uppercase text-amber-900">
              Devuelve
            </p>
            <p className="truncate font-medium">{returned.name}</p>
            <p className="text-xs text-stone-600">
              {[returned.color, returned.size && `Talla ${returned.size}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-600">1 unidad</span>
              <span className="font-semibold tabular-nums">
                {money.format(returnedValue)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Celular: abre la pantalla para elegir prendas */}
      <button
        type="button"
        onClick={onBrowse}
        className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 py-4 font-medium text-stone-700 transition-transform duration-150 ease-out active:scale-[0.98] lg:hidden"
      >
        <span className="text-xl leading-none">+</span>
        {mode === "exchange" ? (lines.length ? "Cambiar prenda nueva" : "Elegir prenda nueva") : "Agregar prendas"}
      </button>
      {lines.length === 0 ? (
        <p className="hidden rounded-lg bg-stone-50 py-8 text-center text-sm text-stone-500 lg:block">
          Toca una prenda para agregarla.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-3 py-3">
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded bg-stone-100">
                {l.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <p className="truncate font-medium">{l.name}</p>
                <p className="text-xs text-stone-500">
                  {[l.color, l.size && `Talla ${l.size}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center rounded border border-stone-300 text-xs">
                    <button
                      type="button"
                      onClick={() => setQty(l.key, l.qty - 1)}
                      disabled={l.qty <= 1}
                      aria-label="Quitar uno"
                      className="px-2 py-0.5 disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="min-w-5 text-center tabular-nums">
                      {l.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(l.key, l.qty + 1)}
                      disabled={l.qty >= l.maxQty}
                      aria-label="Agregar uno"
                      className="px-2 py-0.5 disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                  <span className="font-semibold tabular-nums">
                    {money.format(l.unitPrice * l.qty)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLines((ls) => ls.filter((x) => x.key !== l.key))
                }
                aria-label={`Quitar ${l.name}`}
                className="self-start px-1 text-stone-400 hover:text-red-700"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Descuento (solo venta) */}
      {mode === "sale" && (
        <fieldset className="flex flex-col gap-2 border-t border-stone-200 pt-3 text-sm">
          <legend className="sr-only">Descuento</legend>
          <span className="font-medium">Descuento</span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1">
            {(
              [
                ["", "Sin"],
                ["amount", "Valor $"],
                ["percent", "%"],
              ] as [DiscountType, string][]
            ).map(([t, label]) => (
              <label
                key={t}
                className={`cursor-pointer rounded-md py-1.5 text-center ${discountType === t ? "bg-white font-medium shadow-sm" : "text-stone-600"}`}
              >
                <input
                  type="radio"
                  name="discountType"
                  value={t}
                  checked={discountType === t}
                  onChange={() => setDiscountType(t)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          {discountType === "amount" && (
            <PriceInput
              key="amount"
              name="discountValue"
              onValue={setDiscountValue}
              label="Valor del descuento"
            />
          )}
          {discountType === "percent" && (
            <input
              key="percent"
              name="discountValue"
              type="number"
              min={1}
              max={100}
              inputMode="numeric"
              onChange={(e) => setDiscountValue(Number(e.target.value || 0))}
              placeholder="Porcentaje, ej. 10"
              aria-label="Porcentaje de descuento"
              className={field}
            />
          )}
        </fieldset>
      )}

      {/* Totales */}
      <dl className="flex flex-col gap-1 border-t border-stone-200 pt-3 text-sm">
        {discount > 0 && (
          <>
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd className="tabular-nums">{money.format(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-green-700">
              <dt>
                Descuento
                {discountType === "percent" ? ` (${discountValue} %)` : ""}
              </dt>
              <dd className="tabular-nums">− {money.format(discount)}</dd>
            </div>
          </>
        )}
        <div className="flex items-baseline justify-between">
          <dt className="font-semibold">
            {mode === "loan"
              ? "Valor prestado"
              : mode === "exchange"
                ? "Prenda nueva"
                : "Total"}
          </dt>
          <dd
            className={`${mode === "exchange" ? "text-base" : "text-2xl"} font-bold tabular-nums`}
          >
            {money.format(total)}
          </dd>
        </div>
        {mode === "exchange" && (
          <>
            <div className="flex justify-between text-amber-900">
              <dt>Valor de la devuelta</dt>
              <dd className="tabular-nums">− {money.format(returnedValue)}</dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="font-semibold">Diferencia a pagar</dt>
              <dd
                className={`text-2xl font-bold tabular-nums ${lines.length > 0 && difference < 0 ? "text-red-700" : ""}`}
              >
                {money.format(Math.max(difference, 0))}
              </dd>
            </div>
            {lines.length > 0 && difference < 0 && (
              <p className="rounded-lg bg-red-50 p-2 text-xs text-red-800">
                La prenda nueva debe valer igual o más que la devuelta.
              </p>
            )}
          </>
        )}
        {creditUsed > 0 && (
          <>
            <div className="flex justify-between text-violet-800">
              <dt>Saldo a favor {credit?.number}</dt>
              <dd className="tabular-nums">− {money.format(creditUsed)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Por pagar</dt>
              <dd className="tabular-nums">{money.format(toPay)}</dd>
            </div>
          </>
        )}
      </dl>

      {/* Saldo a favor (solo venta) */}
      {mode === "sale" && (
        <div className="flex flex-col gap-1 text-sm">
          {credit ? (
            <div className="flex items-center justify-between rounded-lg bg-violet-50 px-3 py-2 text-violet-900">
              <span>
                Saldo a favor {credit.number}
                {credit.name && ` · ${credit.name}`} (
                {money.format(credit.amount)})
              </span>
              <button
                type="button"
                onClick={() => setCredit(null)}
                className="text-xs underline"
              >
                Quitar
              </button>
              <input type="hidden" name="credit" value={credit.number} />
            </div>
          ) : (
            <details>
              <summary className="cursor-pointer text-stone-600">
                Usar saldo a favor de un apartado
              </summary>
              <div className="mt-2 flex gap-2">
                <input
                  value={creditInput}
                  onChange={(e) => setCreditInput(e.target.value)}
                  placeholder="A-0001"
                  aria-label="Número del apartado con saldo a favor"
                  className={field}
                />
                <button
                  type="button"
                  onClick={applyCredit}
                  className="shrink-0 rounded-lg border border-stone-300 px-3 text-sm font-medium"
                >
                  Aplicar
                </button>
              </div>
              {creditMsg && (
                <p className="mt-1 text-xs text-red-700">{creditMsg}</p>
              )}
            </details>
          )}
        </div>
      )}

      {/* Pago (venta, abono del apartado o diferencia del cambio) */}
      {(mode === "sale" ||
        mode === "layaway" ||
        (mode === "exchange" && difference > 0)) && (
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-2 font-medium">
            {mode === "layaway"
              ? "Abono inicial"
              : mode === "exchange"
                ? "Cómo paga la diferencia"
                : "Método de pago"}
          </legend>
          {mode === "layaway" && (
            <div className="grid grid-cols-2 items-center gap-2">
              <PriceInput
                key="deposit"
                name="deposit"
                required
                onValue={setDeposit}
                label="Valor del abono"
              />
              <span
                className={`text-right tabular-nums ${deposit > total ? "text-red-700" : "text-stone-600"}`}
              >
                {deposit > total
                  ? "Mayor que el total"
                  : `Saldo ${money.format(Math.max(total - deposit, 0))}`}
              </span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            {(Object.entries(PAYMENT_METHODS) as [PaymentMethod, string][]).map(
              ([m, label]) => (
                <label
                  key={m}
                  className={`min-w-0 cursor-pointer truncate rounded-lg border px-1 py-2 text-center text-[13px] sm:text-sm ${method === m ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300"}`}
                >
                  <input
                    type="radio"
                    name="method"
                    value={m}
                    checked={method === m}
                    onChange={() => setMethod(m)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ),
            )}
          </div>
          {(mode === "sale" || mode === "exchange") && method === "cash" && (
            <div className="grid grid-cols-2 items-center gap-2">
              <PriceInput
                key="received"
                name="received"
                onValue={setReceived}
                label="Efectivo recibido"
              />
              <span
                className={`text-right tabular-nums ${received && received < (mode === "exchange" ? difference : toPay) ? "text-red-700" : "text-stone-600"}`}
              >
                {received
                  ? received >= (mode === "exchange" ? difference : toPay)
                    ? `Vuelto ${money.format(received - (mode === "exchange" ? difference : toPay))}`
                    : "Falta dinero"
                  : "Recibido (opcional)"}
              </span>
            </div>
          )}
        </fieldset>
      )}

      {/* Cliente (no aplica al cambio: ya viene de la venta o el pedido) */}
      {mode !== "exchange" && (
        <fieldset className="flex flex-col gap-2 border-t border-stone-200 pt-3 text-sm">
          <legend className="sr-only">Cliente</legend>
          {mode === "sale" ? (
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                name="delivery"
                checked={delivery}
                onChange={(e) => setDelivery(e.target.checked)}
                className="size-4"
              />
              Es un domicilio
            </label>
          ) : (
            <span className="font-medium">
              {mode === "layaway"
                ? "Cliente que aparta"
                : "Quién se lleva las prendas"}
            </span>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              name="customerName"
              required={needsPerson}
              maxLength={80}
              placeholder={needsPerson ? "Nombre *" : "Nombre"}
              aria-label="Nombre"
              className={field}
            />
            <input
              name="customerPhone"
              type="tel"
              required={needsPerson}
              maxLength={20}
              placeholder={needsPerson ? "Celular *" : "Celular"}
              aria-label="Celular"
              className={field}
            />
          </div>
          {mode === "sale" && delivery && (
            <>
              <input
                name="address"
                required
                maxLength={120}
                placeholder="Dirección *"
                aria-label="Dirección"
                className={field}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="neighborhood"
                  maxLength={60}
                  placeholder="Barrio"
                  aria-label="Barrio"
                  className={field}
                />
                <input
                  name="city"
                  maxLength={60}
                  placeholder="Ciudad"
                  aria-label="Ciudad"
                  className={field}
                />
              </div>
            </>
          )}
          {mode === "layaway" && (
            <label className="flex items-center justify-between gap-2">
              Días para recogerlo
              <input
                name="days"
                type="number"
                min={1}
                max={180}
                defaultValue={30}
                required
                className={`${field} w-24`}
              />
            </label>
          )}
          {(mode !== "sale" || delivery) && (
            <textarea
              name="notes"
              rows={2}
              maxLength={300}
              placeholder="Notas"
              aria-label="Notas"
              className={field}
            />
          )}
        </fieldset>
      )}

      {mode === "sale" && (
        <div className="grid grid-cols-2 items-end gap-3 border-t border-stone-200 pt-3 text-sm">
          <label className="flex flex-col gap-1">
            Fecha de la venta
            {canChangeDate ? (
              <input type="date" name="day" defaultValue={today} max={today} required className={field} />
            ) : (
              // Vendedor: siempre la fecha de hoy (el servidor también la fija)
              <span className="rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-stone-700">
                Hoy · {today.split("-").reverse().join("/")}
              </span>
            )}
          </label>
          <label className="flex items-center gap-2 pb-2">
            <input type="checkbox" name="ticket" className="size-4" />
            Imprimir ticket
          </label>
        </div>
      )}

      {state && !state.ok && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={
          pending ||
          lines.length === 0 ||
          (mode === "exchange" && difference < 0)
        }
        className="rounded-lg bg-stone-900 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-40"
      >
        {pending ? "Guardando..." : submitLabel}
      </button>
    </form>
  );
}
