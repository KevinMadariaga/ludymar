"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { deleteProduct } from "@/app/actions/products";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
      {pending ? "Eliminando..." : "Sí, eliminar"}
    </button>
  );
}

// Eliminar pide confirmación: borra el producto y sus fotos para siempre
export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
        Eliminar
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`del-${id}`}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 backdrop:bg-black/50"
      >
        <form action={deleteProduct} className="flex flex-col gap-4 p-5 text-left">
          <input type="hidden" name="id" value={id} />
          <h2 id={`del-${id}`} className="text-lg font-bold">
            ¿Eliminar &quot;{name}&quot;?
          </h2>
          <p className="text-sm text-stone-600">Se borran el producto y sus fotos. No se puede deshacer.</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">
              Cancelar
            </button>
            <ConfirmButton />
          </div>
        </form>
      </dialog>
    </>
  );
}
