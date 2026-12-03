import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { ProductForm } from "@/components/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getSubtypes } from "@/lib/products";

export const metadata: Metadata = { title: "Nuevo producto | Panel LudyMar" };

export default async function NewProductPage() {
  await requireAdmin();
  const subtypes = await getSubtypes();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <BackLink href="/admin/productos">Productos</BackLink>
        <h1 className="text-xl font-bold sm:text-2xl">Nuevo producto</h1>
      </div>
      <ProductForm subtypes={subtypes} />
    </div>
  );
}
