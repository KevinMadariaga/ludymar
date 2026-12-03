import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Ajustes | LudyMar" };
export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  await requireAdmin();
  const settings = await getSettings();
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-xl font-bold sm:text-2xl">Ajustes</h1>
      <SettingsForm {...settings} />
    </div>
  );
}
