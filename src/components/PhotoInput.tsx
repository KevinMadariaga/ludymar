"use client";

import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/compressImage";

// Selector de fotos (cámara o galería en el celular, archivos en la PC).
// Comprime al elegir y reemplaza los archivos del input, así el formulario
// se envía normal. Mientras procesa, el input queda inválido y el form no se envía.
export function PhotoInput({ name, label }: { name: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [status, setStatus] = useState("");

  // React 19 resetea el formulario tras enviarlo: limpiar también las vistas previas
  useEffect(() => {
    const form = ref.current?.form;
    const clear = () => setPreviews([]);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  async function onChange() {
    const input = ref.current!;
    const files = [...(input.files ?? [])];
    if (files.length === 0) return setPreviews([]);

    input.setCustomValidity("Espera a que terminen de procesarse las fotos");
    setStatus("Procesando fotos…");
    try {
      const compressed = await Promise.all(files.map((f) => compressImage(f)));
      const dt = new DataTransfer();
      compressed.forEach((f) => dt.items.add(f));
      input.files = dt.files;
      input.setCustomValidity("");
      setPreviews(compressed.map((f) => URL.createObjectURL(f)));
      setStatus("");
    } catch {
      input.value = "";
      input.setCustomValidity("");
      setPreviews([]);
      setStatus("No se pudo leer alguna foto. Usa JPG o PNG (en iPhone: Ajustes › Cámara › Formatos › Más compatible).");
    }
  }

  return (
    <div className="flex flex-col gap-2 text-sm font-medium">
      <label className="flex flex-col gap-1">
        {label}
        <input
          ref={ref}
          name={name}
          type="file"
          accept="image/*"
          multiple
          onChange={onChange}
          className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-900 file:px-3 file:py-2 file:text-white"
        />
      </label>
      {status && <p className="text-xs font-normal text-stone-600" role="status">{status}</p>}
      {previews.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {previews.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
