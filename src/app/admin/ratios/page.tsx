import { getSettings } from "@/lib/settings";
import { ConfigSection, IllustrativeNote, SettingRows, hasIllustrative, settingRows } from "../_lib/config";

export const dynamic = "force-dynamic";

// Ratio values are placeholders until confirmed; maximum group sizes 12 / 26 come from Regulation 18.
const SECTIONS: { title: string; description?: string }[] = [
  { title: "Staff to child ratio", description: "Most children per adult, by age." },
  { title: "Maximum group size" },
  { title: "Space" },
  { title: "Licence and penalty" },
];

export default async function LicensingRulesPage() {
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Licensing rules</h1>
      {hasIllustrative(settings, "rules") && <IllustrativeNote />}
      <div className="grid gap-6 xl:grid-cols-2">
        {SECTIONS.map((s) => (
          <ConfigSection key={s.title} title={s.title} description={s.description}>
            <SettingRows rows={settingRows(settings, "rules", s.title)} />
          </ConfigSection>
        ))}
      </div>
    </div>
  );
}
