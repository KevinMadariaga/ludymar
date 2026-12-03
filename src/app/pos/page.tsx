import { PosRegister } from "@/components/PosRegister";
import { requirePos } from "@/lib/auth";
import { storeDay } from "@/lib/dates";
import { getProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

// Vender: buscador de productos con stock + ticket
export default async function PosSell() {
  await requirePos();
  const products = await getProducts();
  return <PosRegister products={products} today={storeDay()} />;
}
