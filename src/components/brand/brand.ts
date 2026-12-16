/** Names used in the wordmark and page titles. Text only: no crest or logo is recreated here. */
export const BRAND = {
  product: "Childcare Portal",
  agency: "Childcare and Protection Agency",
  agencyShort: "CPA",
  ministry: "Ministry of Human Services and Social Security",
  ministryShort: "MHSSS",
  country: "Guyana",
} as const;

export interface BrandAssets {
  /** `/brand/logo.(svg|png|webp)`: full-colour logo for light backgrounds. */
  logo: string | null;
  /** `/brand/logo-reversed.(svg|png|webp)`: white / reversed logo for the green masthead. */
  logoReversed: string | null;
  /** `/brand/favicon.(svg|png|ico)`: browser tab icon. */
  favicon: string | null;
  /** `/brand/ministry-logo.(svg|png|webp)`: MHSSS seal shown beside the agency logo. */
  ministryLogo: string | null;
}
