import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteProductButton } from "@/components/DeleteProductButton";
import { ProductForm } from "@/components/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getAdminProduct, getSubtypes } from "@/lib/products";

export const metadata: Metadata = { title: "Editar producto | Panel LudyMar" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ guardado?: string }> };

export default async function EditProductPage({ params, searchParams }: Props) {
  await requireAdmin();
  const [{ id }, { guardado }] = await Promise.all([params, searchParams]);
  // Incluye el costo: esta página solo la ve el admin (requireAdmin arriba)
  const [product, subtypes] = await Promise.all([getAdminProduct(id), getSubtypes()]);
  if (!product) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <BackLink href="/admin/productos">Productos</BackLink>
          <h1 className="text-xl font-bold sm:text-2xl">{product.name}</h1>
        </div>
        <a href={`/producto/${product.id}`} target="_blank" rel="noopener" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium hover:border-stone-500">
          Ver en tienda ↗
        </a>
      </div>
      {guardado && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Cambios guardados.
        </p>
      )}
      {/* key: tras guardar llegan datos nuevos y el formulario se vuelve a montar con ellos */}
      <ProductForm key={product.updatedAt} product={product} subtypes={subtypes} />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 sm:p-6">
        <div>
          <h2 className="font-semibold text-red-700">Eliminar producto</h2>
          <p className="text-sm text-stone-600">Se borran el producto y sus fotos. No se puede deshacer.</p>
        </div>
        <DeleteProductButton id={product.id} name={product.name} />
      </section>
    </div>
  );
}
