import { getSettings } from "@/lib/settings";
import { ConfigSection, IllustrativeNote, SettingRows, hasIllustrative, settingRows } from "../_lib/config";

export const dynamic = "force-dynamic";

export default async function FeesPage() {
  // ILLUSTRATIVE until confirmed: the licence fee amounts are not published (see src/lib/guyana.ts).
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Licence fees</h1>
      {hasIllustrative(settings, "fees") && <IllustrativeNote />}
      <ConfigSection title="Annual licence fee" description="By licence type, in Guyana dollars.">
        <SettingRows rows={settingRows(settings, "fees", "Annual licence fee")} />
      </ConfigSection>
    </div>
  );
}
