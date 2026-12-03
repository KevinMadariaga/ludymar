import "server-only";
import { cache } from "react";
import { connectDB } from "@/lib/db";
import { Setting } from "@/models/Setting";

export type StoreSettings = { whatsapp: string; deliveryDays: number };

export const getSettings = cache(async (): Promise<StoreSettings> => {
  try {
    await connectDB();
    const s = await Setting.findById("store").lean();
    return { whatsapp: s?.whatsapp ?? "", deliveryDays: s?.deliveryDays ?? 5 };
  } catch (err) {
    console.error(err);
    return { whatsapp: "", deliveryDays: 5 };
  }
});
