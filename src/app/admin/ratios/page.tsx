import { CONFIG_DEFAULTS, RATIO_DEFAULTS } from "@/lib/guyana";
import { fmtMoney } from "@/lib/format";
import { loadConfig, ConfigList, ConfigSection, IllustrativeNote, type DisplayRow } from "../_lib/config";

export const dynamic = "force-dynamic";

const AGE_LABEL: Record<keyof typeof RATIO_DEFAULTS, string> = {
  UNDER_1: "Under 1 year",
  AGE_1: "1 to 2 years",
  AGE_2: "2 to 3 years",
  AGE_3_5: "3 to 5 years",
};

const SPACE_LABEL: Record<keyof typeof CONFIG_DEFAULTS.SPACE, string> = {
  INDOOR_SQFT: "Indoor space per child",
  INFANT_SQFT: "Indoor space per infant",
  OUTDOOR_SQFT: "Outdoor space per child",
};

export default async function LicensingRulesPage() {
  const cfg = await loadConfig(["RATIO", "SPACE", "LICENCE", "PENALTY"]);
  const num = (domain: string, key: string, fallback: number) => {
    const r = cfg.get(`${domain}.${key}`);
    const n = Number(r?.value);
    return { n: Number.isFinite(n) && r ? n : fallback, updatedAt: r?.updatedAt ?? null };
  };

  // Ratio values are placeholders (toConfirm); max group sizes 12 / 26 come from Regulation 18.
  const ratioRows: DisplayRow[] = [];
  const groupRows: DisplayRow[] = [];
  for (const k of Object.keys(RATIO_DEFAULTS) as (keyof typeof RATIO_DEFAULTS)[]) {
    const r = cfg.get(`RATIO.${k}`);
    const v = (r?.value as { ratio?: string; maxGroup?: number; toConfirm?: boolean } | undefined) ?? RATIO_DEFAULTS[k];
    const ratio = v.ratio ?? RATIO_DEFAULTS[k].ratio;
    ratioRows.push({
      label: AGE_LABEL[k],
      value: `1 adult : ${ratio.split(":")[1] ?? ratio} children`,
      illustrative: v.toConfirm ?? RATIO_DEFAULTS[k].toConfirm,
      updatedAt: r?.updatedAt ?? null,
    });
    groupRows.push({ label: AGE_LABEL[k], value: `${v.maxGroup ?? RATIO_DEFAULTS[k].maxGroup} children` });
  }

  const spaceRows: DisplayRow[] = (Object.keys(SPACE_LABEL) as (keyof typeof SPACE_LABEL)[]).map((k) => {
    const { n, updatedAt } = num("SPACE", k, CONFIG_DEFAULTS.SPACE[k]);
    return { label: SPACE_LABEL[k], value: `${n} sq ft`, updatedAt };
  });

  const validity = num("LICENCE", "VALIDITY_MONTHS", CONFIG_DEFAULTS.LICENCE.VALIDITY_MONTHS);
  const provisional = num("LICENCE", "PROVISIONAL_MAX_MONTHS", CONFIG_DEFAULTS.LICENCE.PROVISIONAL_MAX_MONTHS);
  const fine = num("PENALTY", "NONCOMPLIANCE_FINE_GYD", CONFIG_DEFAULTS.PENALTY.NONCOMPLIANCE_FINE_GYD);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Licensing rules</h1>
      <IllustrativeNote />

      <div className="grid gap-6 xl:grid-cols-2">
        <ConfigSection title="Staff to child ratio" description="Most children per adult, by age.">
          <ConfigList rows={ratioRows} />
        </ConfigSection>
        <ConfigSection title="Maximum group size">
          <ConfigList rows={groupRows} />
        </ConfigSection>
        <ConfigSection title="Space">
          <ConfigList rows={spaceRows} />
        </ConfigSection>
        <ConfigSection title="Licence and penalty">
          <ConfigList
            rows={[
              { label: "Full licence valid for", value: `${validity.n} months`, updatedAt: validity.updatedAt },
              { label: "Provisional licence, up to", value: `${provisional.n} months`, updatedAt: provisional.updatedAt },
              { label: "Fine for non-compliance", value: fmtMoney(fine.n), updatedAt: fine.updatedAt },
            ]}
          />
        </ConfigSection>
      </div>
    </div>
  );
}
