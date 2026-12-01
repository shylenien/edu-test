import { SettingsManager } from "@/components/admin/SettingsManager";
import { getSystemSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSystemSettings();
  return <SettingsManager initialSettings={settings} />;
}
