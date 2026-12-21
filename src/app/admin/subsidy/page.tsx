import { getSettings } from "@/lib/settings";
import { ConfigSection, IllustrativeNote, SettingRows, hasIllustrative, settingRows } from "../_lib/config";

export const dynamic = "force-dynamic";

export default async function SubsidySettingsPage() {
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Subsidy</h1>
      {hasIllustrative(settings, "subsidy") && <IllustrativeNote />}
      <ConfigSection title="Childcare subsidy">
        <SettingRows rows={settingRows(settings, "subsidy", "Childcare subsidy")} />
      </ConfigSection>
    </div>
  );
}
