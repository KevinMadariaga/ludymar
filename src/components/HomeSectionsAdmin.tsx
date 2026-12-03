"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { createSection, deleteSection, moveSection, saveSection } from "@/app/actions/home";
import { HeroBanner } from "@/components/HeroBanner";
import { PhotoInput } from "@/components/PhotoInput";
import { ProductRail } from "@/components/ProductRail";
import { CATEGORIES, PRODUCT_TYPES, type Category } from "@/lib/categories";
import type { HeroBlock, HomeBlock, RailBlock } from "@/lib/home";

const input = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base focus:border-stone-900 focus:outline-none";
const label = "flex flex-col gap-1 text-sm font-medium";
const iconButton = "rounded-lg border border-stone-300 px-2.5 py-1 text-sm hover:border-stone-500 disabled:opacity-30";

function SubmitButton({ children, className }: { children: React.ReactNode; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-50`}>
      {pending ? "..." : children}
    </button>
  );
}

function Thumb({ src, text }: { src: string; text: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={text} className="h-24 w-auto max-w-full rounded-lg object-cover" />
  ) : (
    <p className="text-xs font-normal text-stone-500">{text}: sin foto</p>
  );
}

// Eliminar con confirmación: borra la sección y sus fotos
function DeleteSection({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg px-3 py-1 text-sm text-red-700 hover:bg-red-50">
        Eliminar
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`del-${id}`}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 backdrop:bg-black/50"
      >
        <form action={deleteSection} className="flex flex-col gap-4 p-5">
          <input type="hidden" name="id" value={id} />
          <h2 id={`del-${id}`} className="text-lg font-bold">
            ¿Eliminar esta sección?
          </h2>
          <p className="text-sm text-stone-600">Se quita de la portada junto con sus fotos. Los productos no se tocan.</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">
              Cancelar
            </button>
            <SubmitButton className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Sí, eliminar</SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}

function MoveButton({ id, dir, disabled }: { id: string; dir: "up" | "down"; disabled: boolean }) {
  return (
    <form action={moveSection}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} />
      <button type="submit" disabled={disabled} aria-label={dir === "up" ? "Subir" : "Bajar"} className={iconButton}>
        {dir === "up" ? "↑" : "↓"}
      </button>
    </form>
  );
}

function HeroFields({ block }: { block: HeroBlock }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <Thumb src={block.image} text="Foto para computador" />
        <PhotoInput name="image" label={block.image ? "Cambiar foto horizontal" : "Foto horizontal (computador) *"} />
      </div>
      <div className="flex flex-col gap-2">
        <Thumb src={block.imageMobile} text="Foto para celular" />
        <PhotoInput name="imageMobile" label={block.imageMobile ? "Cambiar foto vertical" : "Foto vertical (celular, opcional)"} />
        {block.imageMobile && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="removeMobile" className="size-4" /> Quitar la foto del celular
          </label>
        )}
      </div>
    </div>
  );
}

function RailFields({ block }: { block: RailBlock }) {
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Pestañas (categorías) *</legend>
        <div className="flex flex-wrap gap-4">
          {(["women", "men", "girl", "boy"] as Category[]).map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="categories" value={key} defaultChecked={block.categories.includes(key)} className="size-4" />
              {CATEGORIES[key]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Qué prendas mostrar
          <select name="source" defaultValue={block.source} className={input}>
            <option value="new">Lo nuevo (con etiqueta)</option>
            <option value="latest">Más recientes</option>
          </select>
        </label>
        <label className={label}>
          Tipo de prenda
          <select name="type" defaultValue={block.type} className={input}>
            <option value="">Todos los tipos</option>
            {Object.entries(PRODUCT_TYPES).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

// Vista previa: los mismos componentes que usa la tienda
function Preview({ block }: { block: HomeBlock }) {
  if (block.kind === "hero") {
    return block.image ? (
      <HeroBanner {...block} />
    ) : (
      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Sube la foto horizontal: sin ella no se muestra en la tienda.</p>
    );
  }
  const withProducts = block.tabs.filter((t) => t.products.length > 0);
  const empty = block.tabs.filter((t) => t.products.length === 0).map((t) => CATEGORIES[t.category]);
  return (
    <div className="flex flex-col gap-3">
      {empty.length > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Sin productos con estos filtros en: {empty.join(", ")}. {withProducts.length ? "Esa pestaña no se muestra." : "La sección no se muestra en la tienda."}
        </p>
      )}
      {withProducts.length > 0 && <ProductRail eyebrow={block.eyebrow} title={block.title} tabs={withProducts} />}
    </div>
  );
}

function SectionCard({ block, index, total }: { block: HomeBlock; index: number; total: number }) {
  const [state, formAction, pending] = useActionState(saveSection, null);

  // Enviar sin que React 19 limpie el formulario (así un error no borra lo escrito)
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <li className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          {index + 1}. {block.kind === "hero" ? "Imagen de presentación" : "Carrusel de prendas"}
        </h2>
        <div className="flex items-center gap-1">
          <MoveButton id={block.id} dir="up" disabled={index === 0} />
          <MoveButton id={block.id} dir="down" disabled={index === total - 1} />
          <DeleteSection id={block.id} />
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={block.id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Texto pequeño
            <input name="eyebrow" maxLength={60} defaultValue={block.eyebrow} className={input} placeholder="Ej. Encerrado, siempre." />
          </label>
          <label className={label}>
            Título
            <input name="title" maxLength={80} defaultValue={block.title} className={input} placeholder="Ej. No hay temporadas bajas" />
          </label>
        </div>
        {block.kind === "hero" ? <HeroFields block={block} /> : <RailFields block={block} />}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className="rounded-lg bg-stone-900 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50">
            {pending ? "Guardando..." : "Guardar"}
          </button>
          {state && (
            <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-green-700" : "text-red-700"}`}>
              {state.message}
            </p>
          )}
        </div>
      </form>

      <details open className="group rounded-lg bg-stone-50 p-3">
        <summary className="cursor-pointer text-sm font-medium text-stone-700">Vista previa</summary>
        <div className="mt-3">
          <Preview block={block} />
        </div>
      </details>
    </li>
  );
}

export function HomeSectionsAdmin({ sections }: { sections: HomeBlock[] }) {
  return (
    <div className="flex flex-col gap-6">
      {sections.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">
          La portada aún no tiene secciones: la tienda muestra solo las ofertas y todos los productos.
        </p>
      )}
      <ul className="flex flex-col gap-6">
        {sections.map((b, i) => (
          // key con updatedAt: tras guardar, la tarjeta se vuelve a montar con los datos nuevos
          <SectionCard key={`${b.id}-${b.updatedAt}`} block={b} index={i} total={sections.length} />
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        {(
          [
            ["hero", "+ Imagen de presentación"],
            ["products", "+ Carrusel de prendas"],
          ] as const
        ).map(([kind, text]) => (
          <form key={kind} action={createSection}>
            <input type="hidden" name="kind" value={kind} />
            <SubmitButton className="rounded-lg border-2 border-dashed border-stone-300 bg-white px-4 py-3 text-sm font-medium text-stone-600 hover:border-stone-500 hover:text-stone-900">
              {text}
            </SubmitButton>
          </form>
        ))}
      </div>
    </div>
  );
}
