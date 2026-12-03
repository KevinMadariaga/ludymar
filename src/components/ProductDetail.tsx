"use client";

import { useRef, useState } from "react";
import { useCart } from "@/components/Cart";
import { CATEGORIES } from "@/lib/categories";
import { money } from "@/lib/format";
import type { PublicProduct } from "@/lib/products";
import { SIZE_GUIDE } from "@/lib/sizeGuide";

const dialogBase = "backdrop:bg-black/60";

export function ProductDetail({
  product: p,
  initialColor,
  flashEndsLabel,
}: {
  product: PublicProduct;
  initialColor?: string;
  flashEndsLabel: string | null;
}) {
  const { add } = useCart();
  const [colorIdx, setColorIdx] = useState(() => Math.max(0, p.colors.findIndex((c) => c.name === initialColor)));
  const [imgIdx, setImgIdx] = useState(0);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [zoomSrc, setZoomSrc] = useState("");
  const [zoomed, setZoomed] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const zoomDialog = useRef<HTMLDialogElement>(null);
  const guideDialog = useRef<HTMLDialogElement>(null);

  const color = p.colors[colorIdx];
  // Si el color no tiene fotos propias, se muestran las generales
  const images = color?.images.length ? color.images : p.images;
  const soldOut = p.stock <= 0;
  const needsSize = p.size.length > 0;
  const guide = SIZE_GUIDE[p.category];
  // Con stock por talla, el tope es el de la talla elegida
  const sizeQty = (s: string) => p.sizeStock.find((x) => x.size === s)?.qty ?? p.stock;
  const maxQty = p.sizeStock.length && size ? sizeQty(size) : p.stock;

  function goTo(i: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setImgIdx(i);
  }

  function chooseColor(i: number) {
    setColorIdx(i);
    setImgIdx(0);
    track.current?.scrollTo({ left: 0 });
    // URL compartible con el color elegido, sin recargar la página
    window.history.replaceState(null, "", `?color=${encodeURIComponent(p.colors[i].name)}`);
  }

  function openZoom(src: string) {
    setZoomSrc(src);
    setZoomed(false);
    zoomDialog.current?.showModal();
  }

  function addToCart() {
    const from = track.current?.children[imgIdx]?.querySelector("img");
    add(
      {
        productId: p.id,
        name: p.name,
        image: images[imgIdx] ?? images[0],
        color: color?.name,
        size: size || undefined,
        price: p.finalPrice,
        maxQty,
      },
      from,
      qty
    );
  }

  const buttonLabel = soldOut ? "Agotado" : needsSize && !size ? "Elige una talla" : "Agregar al carrito";

  return (
    <article className="grid gap-6 md:grid-cols-2 md:gap-10">
      {/* Galería: deslizable en el móvil, miniaturas a la izquierda en escritorio */}
      <div className="flex flex-col gap-3 md:flex-row-reverse">
        <div className="relative flex-1">
          <div
            ref={track}
            onScroll={(e) => setImgIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            className="flex snap-x snap-mandatory overflow-x-auto rounded-xl bg-stone-100 [scrollbar-width:none]"
          >
            {images.length === 0 ? (
              <div className="flex aspect-[3/4] w-full items-center justify-center text-stone-400">Sin imagen</div>
            ) : (
              images.map((src, i) => (
                <div key={src} className="aspect-[3/4] w-full shrink-0 snap-center overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${p.name}${color ? ` en ${color.name}` : ""}, foto ${i + 1} de ${images.length}`}
                    onClick={() => openZoom(src)}
                    className="h-full w-full cursor-zoom-in object-cover"
                  />
                </div>
              ))
            )}
          </div>
          {p.finalPrice < p.salePrice && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-red-600 px-2 py-1 text-sm font-semibold text-white">
              -{p.discountPercentage}%
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto md:w-16 md:flex-col md:overflow-visible">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === imgIdx}
                className={`aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-lg border-2 md:w-full ${
                  i === imgIdx ? "border-stone-900" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Información y compra */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{p.name}</h1>
          {flashEndsLabel && (
            <p className="self-start rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900">
              <span aria-hidden="true">⚡</span> Oferta relámpago · termina el {flashEndsLabel}
            </p>
          )}
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold">{money.format(p.finalPrice)}</span>
            {p.finalPrice < p.salePrice && (
              <span className="text-stone-400 line-through">{money.format(p.salePrice)}</span>
            )}
          </div>
        </div>

        {p.colors.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">
              Color: <span className="font-normal text-stone-600">{color?.name}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {p.colors.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => chooseColor(i)}
                  aria-label={c.name}
                  aria-pressed={i === colorIdx}
                  title={c.name}
                  className={`size-10 rounded-full border border-stone-300 ring-offset-2 transition-shadow ${
                    i === colorIdx ? "ring-2 ring-stone-900" : "hover:ring-2 hover:ring-stone-300"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div role="group" aria-labelledby="size-label" className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <p id="size-label" className="text-sm font-medium">
              Talla{size && <span className="font-normal text-stone-600">: {size}</span>}
            </p>
            <button type="button" onClick={() => guideDialog.current?.showModal()} className="text-sm text-stone-600 underline underline-offset-2 hover:text-stone-900">
              Guía de tallas
            </button>
          </div>
          {needsSize ? (
            <div className="flex flex-wrap gap-2">
              {p.size.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={soldOut || sizeQty(s) <= 0}
                  onClick={() => {
                    setSize(s);
                    setQty((n) => Math.max(1, Math.min(n, sizeQty(s))));
                  }}
                  aria-pressed={s === size}
                  className={`min-w-12 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:opacity-40 ${
                    s === size ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white hover:border-stone-500"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-600">Talla única</p>
          )}
        </div>

        {!soldOut && (
          <div className="flex items-center gap-3">
            <p id="qty-label" className="text-sm font-medium">
              Cantidad
            </p>
            <div role="group" aria-labelledby="qty-label" className="flex items-center rounded-lg border border-stone-300">
              <button type="button" onClick={() => setQty((n) => n - 1)} disabled={qty <= 1} aria-label="Quitar uno" className="px-4 py-2 text-lg disabled:opacity-30">
                −
              </button>
              <span className="min-w-8 text-center tabular-nums" aria-live="polite">
                {qty}
              </span>
              <button type="button" onClick={() => setQty((n) => n + 1)} disabled={qty >= maxQty} aria-label="Agregar uno" className="px-4 py-2 text-lg disabled:opacity-30">
                +
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={addToCart}
            disabled={soldOut || (needsSize && !size)}
            className="rounded-xl bg-stone-900 px-6 py-4 text-base font-semibold text-white transition-[background-color,transform] hover:bg-stone-700 active:scale-[0.98] disabled:bg-stone-300 disabled:text-stone-600"
          >
            {buttonLabel}
          </button>
          <p className={`text-sm ${soldOut ? "text-red-600" : "text-stone-500"}`}>
            {soldOut ? "Sin stock por ahora" : `${maxQty} disponibles${size && p.sizeStock.length ? ` en talla ${size}` : ""}`}
          </p>
        </div>

        {p.description && (
          <div className="flex flex-col gap-1 border-t border-stone-200 pt-4">
            <h2 className="text-sm font-medium">Descripción</h2>
            <p className="whitespace-pre-line text-stone-700">{p.description}</p>
          </div>
        )}
      </div>

      {/* Zoom a pantalla completa: tocar para ampliar 2×, o pellizcar en el celular */}
      <dialog
        ref={zoomDialog}
        aria-label="Foto ampliada"
        className={`m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 ${dialogBase}`}
      >
        <div className="h-full w-full overflow-auto" style={{ touchAction: "pinch-zoom pan-x pan-y" }}>
          {zoomSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={zoomSrc}
              alt={p.name}
              onClick={() => setZoomed((z) => !z)}
              className={zoomed ? "w-[200%] max-w-none cursor-zoom-out" : "h-full w-full cursor-zoom-in object-contain"}
            />
          )}
        </div>
        <button
          type="button"
          onClick={() => zoomDialog.current?.close()}
          aria-label="Cerrar foto"
          className="fixed right-4 top-4 flex size-11 items-center justify-center rounded-full bg-white/90 text-2xl leading-none text-stone-900 shadow"
        >
          ×
        </button>
      </dialog>

      {/* Guía de tallas de la categoría */}
      <dialog
        ref={guideDialog}
        aria-labelledby="size-guide-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className={`m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white p-0 ${dialogBase}`}
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h2 id="size-guide-title" className="text-lg font-bold">
              Guía de tallas · {CATEGORIES[p.category]}
            </h2>
            <button type="button" onClick={() => guideDialog.current?.close()} aria-label="Cerrar guía" className="rounded-full p-2 text-xl leading-none hover:bg-stone-100">
              ×
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200">
                  {guide.headers.map((h) => (
                    <th key={h} scope="col" className="py-2 pr-3 font-medium text-stone-600">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {guide.rows.map((row) => (
                  <tr
                    key={row[0]}
                    className={`border-b border-stone-100 ${p.size.includes(row[0]) ? "" : "text-stone-400"}`}
                  >
                    {row.map((cell, i) =>
                      i === 0 ? (
                        <th key={i} scope="row" className="py-2 pr-3 font-semibold">
                          {cell}
                        </th>
                      ) : (
                        <td key={i} className="py-2 pr-3 tabular-nums">
                          {cell}
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-stone-500">{guide.note} En gris, las tallas que este producto no tiene.</p>
        </div>
      </dialog>
    </article>
  );
}
