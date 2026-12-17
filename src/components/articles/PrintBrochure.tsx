import type { ComponentType, ReactNode } from "react";
import { BRAND } from "@/components/brand/brand";
import { getBrandAssets } from "@/components/brand/assets";
import { SITE_CONTENT } from "@/components/brand/site-content";

export type BrochureGroup = {
  id: string;
  title: string;
  icon: ComponentType<{ className?: string }>;
  items: ReactNode[];
};

/*
 * Print-only brochure for the safe day care checklist. Colours are fixed hex
 * values (not theme variables) so it always prints light, whatever the site
 * theme. Nothing here is shown on screen.
 */
const PRINT_CSS = `
/* Zero page margin stops the browser printing its own header and footer
   (date, title, address, page number); the brochure carries its own margin. */
@page { size: A4; margin: 0; }
@media print {
  html, body { color-scheme: light !important; background: #fff !important; color: #1a1f1c !important; }
  .brochure, .brochure * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .brochure a { color: inherit !important; text-decoration: none !important; }
  .brochure { padding: 11mm 12mm; }
}
`;

const GREEN = "#036640";
const GREEN_DARK = "#04452C";
const ORANGE = "#EB3D01";

export function PrintBrochure({ groups, subtitle, note }: { groups: BrochureGroup[]; subtitle: string; note: ReactNode }) {
  const { logo, ministryLogo } = getBrandAssets();
  const { hotlines } = SITE_CONTENT.contact;
  const email = SITE_CONTENT.contact.headOffice?.emails?.[0];

  const half = Math.ceil(groups.length / 2);
  const left = groups.slice(0, half);
  const right = groups.slice(half);

  const renderGroup = (group: BrochureGroup) => (
    <section key={group.id} className="break-inside-avoid overflow-hidden rounded-[2mm] border border-[#d5ebe2]">
      <h2 className="flex items-center gap-2 px-3 py-1.5 text-[10.5pt] font-bold text-white" style={{ background: GREEN }}>
        <group.icon className="h-[4mm] w-[4mm] shrink-0" />
        {group.title}
      </h2>
      <ul className="px-3 py-1">
        {group.items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 border-b border-[#eef2f0] py-[1.5mm] last:border-b-0">
            <span className="mt-[0.3mm] h-[3.6mm] w-[3.6mm] shrink-0 rounded-[0.6mm] border-[1.3px]" style={{ borderColor: GREEN }} />
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="brochure hidden bg-paper font-sans text-[10pt] leading-snug text-[#1a1f1c] print:block" aria-hidden="true">
      <style>{PRINT_CSS}</style>

      {/* Masthead */}
      <header className="flex items-center gap-4">
        <div className="flex shrink-0 items-center gap-3">
          {ministryLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ministryLogo} alt="" className="h-[15mm] w-auto" />
          ) : null}
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-[15mm] w-auto" />
          ) : null}
        </div>
        <div className="min-w-0 border-l-2 pl-4" style={{ borderColor: ORANGE }}>
          <p className="text-[9pt] font-semibold uppercase tracking-wide" style={{ color: GREEN }}>
            {BRAND.ministry}
          </p>
          <p className="text-[14pt] font-bold leading-tight" style={{ color: GREEN_DARK }}>
            {BRAND.agency}
          </p>
          <p className="text-[9pt] text-[#4a524d]">{BRAND.country}</p>
        </div>
      </header>

      {/* Guyana flag stripe, same colours as the site header rule */}
      <div
        className="mt-3 h-[2mm] w-full"
        style={{
          background:
            "linear-gradient(90deg, #009E49 0 calc(33.333% - 1px), #fff calc(33.333% - 1px) calc(33.333% + 1px), #EDB61F calc(33.333% + 1px) calc(66.667% - 1px), #fff calc(66.667% - 1px) calc(66.667% + 1px), #C41E3A calc(66.667% + 1px) 100%)",
        }}
      />

      {/* Title */}
      <div className="mt-3">
        <p className="text-[9pt] font-semibold uppercase tracking-wider" style={{ color: ORANGE }}>
          Parent checklist
        </p>
        <h1 className="mt-0.5 text-[21pt] font-bold leading-tight" style={{ color: GREEN_DARK }}>
          What to look for in a safe day care
        </h1>
        <p className="mt-1 text-[11pt] text-[#4a524d]">{subtitle}</p>
      </div>

      {/* Fill-in lines */}
      <div className="mt-3 grid grid-cols-[2fr_1fr] gap-6 text-[9.5pt] font-semibold" style={{ color: GREEN_DARK }}>
        <div className="flex items-end gap-2">
          <span className="shrink-0">Centre name</span>
          <span className="h-[6mm] flex-1 border-b border-[#9aa39e]" />
        </div>
        <div className="flex items-end gap-2">
          <span className="shrink-0">Date of visit</span>
          <span className="h-[6mm] flex-1 border-b border-[#9aa39e]" />
        </div>
      </div>

      {/* Checklist: two columns; notes fill the foot of the right column */}
      <div className="mt-4 grid grid-cols-2 items-stretch gap-5">
        <div className="flex flex-col gap-4">{left.map(renderGroup)}</div>
        <div className="flex flex-col gap-4">
          {right.map(renderGroup)}
          <section className="flex min-h-[34mm] flex-1 flex-col rounded-[2mm] border border-[#d5ebe2] px-3 pb-2 pt-1.5">
            <h2 className="text-[10.5pt] font-bold" style={{ color: GREEN_DARK }}>
              Notes from my visit
            </h2>
            <div className="flex flex-1 flex-col">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="min-h-[6.5mm] flex-1 border-b border-[#c3cbc6]" />
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Footer band */}
      <footer className="mt-4 break-inside-avoid overflow-hidden rounded-[2mm]" style={{ background: GREEN_DARK }}>
        <div className="grid grid-cols-3 divide-x divide-white/25 px-2 py-2 text-center text-white">
          <div>
            <p className="text-[8pt] uppercase tracking-wide text-white/80">CPA hotline</p>
            <p className="text-[14pt] font-bold">{hotlines.cpa}</p>
          </div>
          <div>
            <p className="text-[8pt] uppercase tracking-wide text-white/80">MHSSS 24-hour hotline</p>
            <p className="text-[14pt] font-bold">{hotlines.mhsss}</p>
          </div>
          <div>
            <p className="text-[8pt] uppercase tracking-wide text-white/80">Police</p>
            <p className="text-[14pt] font-bold">{hotlines.police}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 bg-white/10 px-4 py-1.5 text-[8.5pt] text-white">
          <span>Check a centre&rsquo;s licence: Find a day care, on the {BRAND.agencyShort} Childcare Portal</span>
          {email ? <span className="shrink-0">{email}</span> : null}
        </div>
      </footer>
      <p className="mt-2 text-[8pt] text-[#4a524d]">{note}</p>
    </div>
  );
}
