import { CONFIG_DEFAULTS, LICENCE_TYPES, LICENCE_TYPE_LABEL } from "@/lib/guyana";
import { fmtMoney } from "@/lib/format";
import { loadConfig, ConfigList, ConfigSection, IllustrativeNote } from "../_lib/config";

export const dynamic = "force-dynamic";

export default async function FeesPage() {
  const cfg = await loadConfig(["FEE"]);
  // ILLUSTRATIVE: the licence fee amounts are not published (see src/lib/guyana.ts).
  const rows = LICENCE_TYPES.map((t) => {
    const key = `LICENCE_FEE_${t}` as const;
    const row = cfg.get(`FEE.${key}`);
    const amount = Number(row?.value ?? CONFIG_DEFAULTS.FEE[key]);
    return { label: LICENCE_TYPE_LABEL[t], value: fmtMoney(amount), illustrative: true, updatedAt: row?.updatedAt ?? null };
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Licence fees</h1>
      <IllustrativeNote />
      <ConfigSection title="Annual licence fee" description="By licence type, in Guyana dollars.">
        <ConfigList rows={rows} />
      </ConfigSection>
    </div>
  );
}
