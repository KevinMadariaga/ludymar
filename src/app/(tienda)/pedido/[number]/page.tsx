import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClearCart } from "@/components/Cart";
import { OrderItems, OrderTimeline, ShippingInfo, StatusBadge } from "@/components/OrderView";
import { requireUser } from "@/lib/auth";
import { formatStoreDate } from "@/lib/dates";
import { getOrderFor } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mi pedido | LudyMar" };

// Pedido del cliente: solo su dueño (o el admin) lo puede ver
export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const user = await requireUser();
  const [{ number }, { nuevo }] = await Promise.all([params, searchParams]);
  const order = await getOrderFor(number, user);
  if (!order) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {nuevo && (
        <>
          <ClearCart />
          <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">
            ¡Recibimos tu pedido! Te escribiremos por WhatsApp para confirmar el pago y el envío.
          </p>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <BackLink href="/perfil?tab=pedidos">Mis pedidos</BackLink>
          <h1 className="text-xl font-bold sm:text-2xl">Pedido {order.number}</h1>
          <p className="text-sm text-stone-500">Hecho el {formatStoreDate(new Date(order.createdAt))}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
          <h2 className="mb-2 font-semibold">Prendas</h2>
          <OrderItems order={order} />
        </section>
        <div className="flex flex-col gap-6">
          <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Seguimiento</h2>
            <OrderTimeline order={order} />
          </section>
          <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Envío</h2>
            <ShippingInfo order={order} />
          </section>
        </div>
      </div>
    </div>
  );
}
