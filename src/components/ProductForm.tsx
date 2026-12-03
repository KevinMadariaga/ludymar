"use client";

import { startTransition, useActionState, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createProduct, updateProduct } from "@/app/actions/products";
import { PhotoInput } from "@/components/PhotoInput";
import { CATEGORIES, PRODUCT_TYPES, TAGS, TYPES_BY_CATEGORY, isCategory } from "@/lib/categories";
import { PALETTE } from "@/lib/colors";
import type { AdminProduct } from "@/lib/products";

const input =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-stone-900 focus:outline-none";
const label = "flex flex-col gap-1 text-sm font-medium";
const smallButton = "rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium hover:border-stone-500";
const OTHER = "__other";

type SizeRow = { key: number; size: string; qty: number };
type SizeKind = "letter" | "number";

// Tallas sugeridas (solo interfaz: se guardan como texto en sizeStock)
const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const ADULT_NUMBERS = ["28", "30", "32", "34", "36", "38", "40"];
const KID_NUMBERS = ["2", "4", "6", "8", "10", "12", "14", "16"];
const sizePreset = (kind: SizeKind, category: string) =>
  kind === "letter" ? LETTER_SIZES : category === "boy" || category === "girl" ? KID_NUMBERS : ADULT_NUMBERS;
type ColorRow = { key: number; choice: string; name: string; hex: string; keep: string[] };

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-xs text-stone-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

// Precio en COP con punto de mil mientras se escribe (10.000). Al servidor llega solo el número.
export function PriceInput({
  name,
  defaultValue,
  required,
  onValue,
  label,
}: {
  name: string;
  defaultValue?: number;
  required?: boolean;
  onValue?: (value: number) => void;
  label?: string;
}) {
  const format = (digits: string) => (digits ? Number(digits).toLocaleString("es-CO") : "");
  const [digits, setDigits] = useState(defaultValue != null ? String(Math.round(defaultValue)) : "");
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">$</span>
      <input
        type="text"
        inputMode="numeric"
        required={required}
        value={format(digits)}
        aria-label={label}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10);
          setDigits(next);
          onValue?.(Number(next || 0));
        }}
        className={`${input} pl-7 tabular-nums`}
        placeholder="0"
      />
      <input type="hidden" name={name} value={digits} />
    </div>
  );
}

// Fotos ya guardadas: se envían como campos ocultos; "Quitar" las saca de la lista
function KeptPhotos({ name, urls, onRemove }: { name: string; urls: string[]; onRemove: (url: string) => void }) {
  if (urls.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {urls.map((url) => (
        <div key={url} className="relative">
          <input type="hidden" name={name} value={url} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="size-20 rounded-lg object-cover" />
          <button
            type="button"
            onClick={() => onRemove(url)}
            aria-label="Quitar foto"
            className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-red-600 text-sm leading-none text-white shadow"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

// Formulario de alta y edición. Con `product` edita; sin él crea.
export function ProductForm({ product, subtypes = [] }: { product?: AdminProduct; subtypes?: string[] }) {
  const [state, formAction, pending] = useActionState(product ? updateProduct : createProduct, null);

  // Productos antiguos sin stock por talla: se arma una fila por talla y el stock va a la primera
  const initialSizes: SizeRow[] = product?.sizeStock.length
    ? product.sizeStock.map((s, i) => ({ key: i, ...s }))
    : (product?.size ?? []).map((size, i) => ({ key: i, size, qty: i === 0 ? product!.stock : 0 }));

  const keyCounter = useRef(1000);
  const newKey = () => keyCounter.current++;
  const [keep, setKeep] = useState(product?.images ?? []);
  // Los tipos de prenda dependen de la categoría elegida
  const [category, setCategory] = useState<string>(product?.category ?? "");
  const typeOptions = isCategory(category) ? TYPES_BY_CATEGORY[category] : [];
  const [sizes, setSizes] = useState<SizeRow[]>(initialSizes);
  const [sizeKind, setSizeKind] = useState<SizeKind>(
    initialSizes.length > 0 && initialSizes.every((r) => /^\d+$/.test(r.size)) ? "number" : "letter"
  );
  const [customSize, setCustomSize] = useState("");
  const [colors, setColors] = useState<ColorRow[]>(
    (product?.colors ?? []).map((c, i) => {
      const inPalette = PALETTE.find((p) => p.name.toLowerCase() === c.name.toLowerCase());
      return { key: i, choice: inPalette ? inPalette.name : OTHER, name: c.name, hex: c.hex, keep: c.images };
    })
  );
  const updateColor = (key: number, patch: Partial<ColorRow>) =>
    setColors((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  // Enviar sin que React 19 limpie el formulario (así un error no borra lo escrito)
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      {product && <input type="hidden" name="id" value={product.id} />}

      {/* Computador: datos a la izquierda; precio y guardar fijos a la derecha */}
      <div className="flex min-w-0 flex-col gap-6">
        <Section title="Información">
          <label className={label}>
            Nombre *
            <input name="name" required defaultValue={product?.name} className={input} placeholder="Ej. Camisa de lino" />
          </label>
          <label className={label}>
            Descripción
            <textarea name="description" rows={3} defaultValue={product?.description} className={input} placeholder="Detalles del producto" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Categoría *
              <select name="category" required value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
                <option value="" disabled>
                  Selecciona
                </option>
                {Object.entries(CATEGORIES).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Tipo de prenda
              <select name="type" defaultValue={product?.type ?? ""} disabled={!typeOptions.length} className={input}>
                <option value="">{typeOptions.length ? "Sin tipo" : "Elige la categoría"}</option>
                {typeOptions.map((value) => (
                  <option key={value} value={value}>
                    {PRODUCT_TYPES[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Estilo
              <input name="subtype" maxLength={40} list="subtype-options" defaultValue={product?.subtype} className={input} placeholder="Ej. Cargo, Rectos, Oversize" />
              <datalist id="subtype-options">
                {subtypes.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <span className="text-xs font-normal text-stone-500">Opcional. Crea pestañas dentro del tipo (Joggers › Cargo).</span>
            </label>
            <label className={label}>
              Etiqueta en la foto
              <select name="tag" defaultValue={product?.tag ?? ""} className={input}>
                <option value="">Ninguna</option>
                {Object.entries(TAGS).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Section>
        <Section title="Fotos" hint="La primera es la portada; la segunda aparece al pasar el mouse en la tienda.">
          <KeptPhotos name="keepImages" urls={keep} onRemove={(url) => setKeep((k) => k.filter((u) => u !== url))} />
          <PhotoInput name="images" label={keep.length ? "Agregar fotos" : "Fotos del producto"} />
        </Section>
        <Section title="Colores" hint="Cada color puede tener sus propias fotos; se muestran al elegirlo en la tienda.">
          {colors.map((row, i) => {
            const palette = PALETTE.find((p) => p.name === row.choice);
            return (
              <div key={row.key} className="flex flex-col gap-3 rounded-lg bg-stone-50 p-3">
                {/* Lo que llega al servidor: nombre y color finales */}
                <input type="hidden" name="colorName" value={palette ? palette.name : row.name} />
                <input type="hidden" name="colorHex" value={palette ? palette.hex : row.hex} />
                <div className="flex flex-wrap items-end gap-2">
                  <label className={`${label} min-w-40 flex-1`}>
                    Color
                    <select value={row.choice} onChange={(e) => updateColor(row.key, { choice: e.target.value })} className={input}>
                      {PALETTE.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                      <option value={OTHER}>Otro color…</option>
                    </select>
                  </label>
                  {!palette && (
                    <>
                      <label className={`${label} min-w-32 flex-1`}>
                        Nombre *
                        <input required value={row.name} onChange={(e) => updateColor(row.key, { name: e.target.value })} className={input} placeholder="Ej. Vino tinto" />
                      </label>
                      <label className={label}>
                        Tono
                        <input type="color" value={row.hex} onChange={(e) => updateColor(row.key, { hex: e.target.value })} className="h-11 w-14 rounded-lg border border-stone-300" />
                      </label>
                    </>
                  )}
                  <span className="mb-2 size-7 rounded-full border border-stone-300" style={{ backgroundColor: palette ? palette.hex : row.hex }} />
                  <button
                    type="button"
                    onClick={() => setColors((rows) => rows.filter((r) => r.key !== row.key))}
                    className="h-11 rounded-lg px-3 text-sm text-red-700 hover:bg-red-50"
                  >
                    Quitar
                  </button>
                </div>
                <KeptPhotos name={`colorKeep-${i}`} urls={row.keep} onRemove={(url) => updateColor(row.key, { keep: row.keep.filter((u) => u !== url) })} />
                <PhotoInput name={`colorImages-${i}`} label="Fotos de este color" />
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setColors((rows) => [...rows, { key: newKey(), choice: PALETTE[0].name, name: "", hex: "#000000", keep: [] }])}
            className={`${smallButton} self-start`}
          >
            + Agregar color
          </button>
        </Section>
        <Section title="Tallas y stock" hint="Toca una talla para activarla y escribe su cantidad. Sin tallas = talla única.">
          <div className="grid grid-cols-2 gap-1 self-start rounded-lg bg-stone-100 p-1 text-sm" role="radiogroup" aria-label="Tipo de talla">
            {(
              [
                ["letter", "Por letra"],
                ["number", "Por número"],
              ] as const
            ).map(([k, text]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={sizeKind === k}
                onClick={() => setSizeKind(k)}
                className={`rounded-md px-4 py-1.5 font-medium ${sizeKind === k ? "bg-white shadow-sm" : "text-stone-600 hover:text-stone-900"}`}
              >
                {text}
              </button>
            ))}
          </div>

          {(() => {
            const preset = sizePreset(sizeKind, category);
            const lower = (v: string) => v.toLowerCase();
            // Las del tipo elegido + las ya activas de otro tipo o personalizadas (no se pierden al cambiar)
            const boxes = [...preset, ...sizes.map((r) => r.size).filter((sz) => !preset.some((p) => lower(p) === lower(sz)))];
            const find = (sz: string) => sizes.find((r) => lower(r.size) === lower(sz));
            const toggle = (sz: string) =>
              setSizes((rows) => (find(sz) ? rows.filter((r) => lower(r.size) !== lower(sz)) : [...rows, { key: newKey(), size: sz, qty: 0 }]));
            return (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
                {boxes.map((sz) => {
                  const row = find(sz);
                  return (
                    <li key={sz}>
                      <div
                        className={`flex h-full flex-col overflow-hidden rounded-lg border text-center ${
                          row ? "border-stone-900 bg-white" : "border-dashed border-stone-300 bg-stone-50"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggle(sz)}
                          aria-pressed={Boolean(row)}
                          aria-label={row ? `Quitar talla ${sz}` : `Agregar talla ${sz}`}
                          className={`py-2 text-sm font-semibold ${row ? "bg-stone-900 text-white" : "text-stone-500 hover:text-stone-900"}`}
                        >
                          {sz}
                        </button>
                        {row ? (
                          <>
                            <input type="hidden" name="sizeName" value={row.size} />
                            <input
                              name="sizeQty"
                              type="number"
                              min="0"
                              step="1"
                              required
                              value={row.qty}
                              onChange={(e) =>
                                setSizes((rows) => rows.map((x) => (x.key === row.key ? { ...x, qty: Math.max(0, Math.floor(Number(e.target.value) || 0)) } : x)))
                              }
                              aria-label={`Cantidad talla ${sz}`}
                              className="w-full border-0 py-2 text-center text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-inset focus:ring-stone-900"
                            />
                          </>
                        ) : (
                          <span className="py-2 text-xs text-stone-400">—</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            );
          })()}

          <div className="flex flex-wrap items-end gap-2">
            <label className={`${label} w-36`}>
              Otra talla
              <input
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value.slice(0, 10))}
                className={input}
                placeholder="Ej. Única, 42"
              />
            </label>
            <button
              type="button"
              disabled={!customSize.trim() || sizes.some((r) => r.size.toLowerCase() === customSize.trim().toLowerCase())}
              onClick={() => {
                setSizes((rows) => [...rows, { key: newKey(), size: customSize.trim(), qty: 0 }]);
                setCustomSize("");
              }}
              className={`${smallButton} disabled:opacity-40`}
            >
              + Agregar
            </button>
          </div>

          {sizes.length === 0 && (
            <label className={`${label} sm:max-w-48`}>
              Stock (talla única)
              <input name="stock" type="number" min="0" step="1" defaultValue={product?.stock ?? 0} className={input} />
            </label>
          )}
          {sizes.length > 0 && (
            <p className="text-sm text-stone-600">
              Total: <span className="font-semibold tabular-nums">{sizes.reduce((t, r) => t + r.qty, 0)}</span> unidades en {sizes.length}{" "}
              {sizes.length === 1 ? "talla" : "tallas"}
            </p>
          )}
        </Section>
      </div>
      <div className="flex flex-col gap-6 lg:sticky lg:top-6">
        <Section title="Precio (COP)" hint="Escribe solo números; el punto de mil se pone solo.">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <label className={label}>
              Precio de venta *
              <PriceInput name="salePrice" required defaultValue={product?.salePrice} />
            </label>
            <label className={label}>
              Precio de compra
              <PriceInput name="purchasePrice" defaultValue={product?.purchasePrice} />
              <span className="text-xs font-normal text-stone-500">Solo lo ves tú.</span>
            </label>
            <label className={label}>
              Descuento (%)
              <input name="discountPercentage" type="number" min="0" max="100" step="1" defaultValue={product?.discountPercentage} className={input} placeholder="0" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input name="isOnSale" type="checkbox" defaultChecked={product?.isOnSale} className="size-4" />
            Producto en promoción (aplica el descuento)
          </label>
        </Section>
        {state && !state.ok && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {state.message}
          </p>
        )}
        <div className="hidden flex-col gap-2 rounded-xl border border-stone-200 bg-white p-4 lg:flex">
          <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
            {pending ? "Guardando..." : product ? "Guardar cambios" : "Crear producto"}
          </button>
          <p className="text-center text-xs text-stone-500">Los cambios se ven en la tienda al guardar.</p>
        </div>
      </div>
      <div className="sticky bottom-0 -mx-4 flex lg:hidden justify-end gap-3 border-t border-stone-200 bg-stone-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-6 py-3 font-medium text-white hover:bg-stone-700 disabled:opacity-50">
          {pending ? "Guardando..." : product ? "Guardar cambios" : "Crear producto"}
        </button>
      </div>







    </form>
  );
}
