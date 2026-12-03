import { BackLink } from "@/components/BackLink";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/OrderStatusForm";
import { OrderItems, OrderTimeline, ShippingInfo, StatusBadge } from "@/components/OrderView";
import { requireAdmin } from "@/lib/auth";
import { formatStoreDate, storeDay } from "@/lib/dates";
import { statusMessage } from "@/lib/orderStatus";
import { getOrder } from "@/lib/orders";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Pedido | LudyMar" };
export const dynamic = "force-dynamic";

export default async function AdminOrder({ params }: { params: Promise<{ number: string }> }) {
  await requireAdmin();
  const order = await getOrder((await params).number);
  if (!order) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <BackLink href="/admin/pedidos">Pedidos</BackLink>
          <h1 className="text-xl font-bold sm:text-2xl">Pedido {order.number}</h1>
          <p className="text-sm text-stone-500">Hecho el {formatStoreDate(new Date(order.createdAt))}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex flex-col gap-6">
          <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="mb-2 font-semibold">Prendas para empacar</h2>
            <OrderItems order={order} />
          </section>
          <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Cliente y envío</h2>
            <ShippingInfo order={order} />
          </section>
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
          <section className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="font-semibold">Estado del pedido</h2>
            <OrderStatusForm
              number={order.number}
              status={order.status}
              estimated={order.estimatedAt ? storeDay(new Date(order.estimatedAt)) : ""}
            />
            <a
              href={waLink(order.customer.phone, statusMessage(order))}
              target="_blank"
              rel="noopener"
              className="rounded-lg bg-[#25D366] px-4 py-3 text-center font-medium text-white hover:brightness-95"
            >
              Avisar al cliente por WhatsApp
            </a>
            <p className="text-xs text-stone-500">Abre WhatsApp con un mensaje del estado actual; revísalo antes de enviarlo.</p>
          </section>
          <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Línea de tiempo</h2>
            <OrderTimeline order={order} />
          </section>
        </div>
      </div>
    </div>
  );
}
