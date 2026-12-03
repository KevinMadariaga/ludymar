import "server-only";
import { Product } from "@/models/Product";

// Único lugar que mueve stock (pedidos web, ventas, apartados, préstamos, cambios).
// Descuenta (sign = -1) o devuelve (sign = 1) el stock de las prendas del pedido.
// Al descontar, cada prenda solo baja si alcanza; si una falla, se devuelve lo ya descontado.
export async function moveStock(items: { product: unknown; size?: string | null; qty: number; name: string }[], sign: 1 | -1): Promise<string | null> {
  const done: typeof items = [];
  for (const item of items) {
    const product = await Product.findById(item.product).select("sizeStock").lean();
    if (!product) continue; // producto borrado: no hay stock que mover
    const bySize = Boolean(item.size) && (product.sizeStock ?? []).some((s) => s.size === item.size);
    const filter: Record<string, unknown> = { _id: item.product };
    if (bySize) filter.sizeStock = sign < 0 ? { $elemMatch: { size: item.size, qty: { $gte: item.qty } } } : { $elemMatch: { size: item.size } };
    else if (sign < 0) filter.stock = { $gte: item.qty };
    const inc = bySize ? { "sizeStock.$.qty": sign * item.qty, stock: sign * item.qty } : { stock: sign * item.qty };
    const res = await Product.updateOne(filter, { $inc: inc });
    if (res.modifiedCount === 0 && sign < 0) {
      if (done.length) await moveStock(done, 1);
      return `No hay stock suficiente de "${item.name}"${item.size ? ` talla ${item.size}` : ""}`;
    }
    done.push(item);
  }
  return null;
}
