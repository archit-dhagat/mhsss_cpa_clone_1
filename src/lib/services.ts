// Detail pages for the CPA's online services (/services/[slug]).
// Pure data, no Prisma: every rule, number and document comes from the
// constants the portal already uses (subsidy rules, licence config, the
// application forms and their status machines). Live config values are
// passed in by the page; the defaults below are the CONFIG_DEFAULTS.
//
// Public tools (find a day care, check a licence, safe day care checklist)
// have no detail page, and report a concern has its own page.

import { ADOPTION_STAGES, FOSTER_STAGES } from "./adoption-statuses";
import { MEDICAL_FITNESS_ACCEPTED, MEDICAL_FITNESS_LABEL, requiredDocs } from "./documents";
import { fmtMoney } from "./format";
import { CONFIG_DEFAULTS, LICENCE_TYPE_LABEL, LICENCE_TYPES, RATIO_DEFAULTS, type LicenceType } from "./guyana";
import { SUBSIDY_DOC_ACCEPTED, SUBSIDY_DOC_LABEL, SUBSIDY_RULES, SUBSIDY_STAGES } from "./subsidy";

export type ServiceSlug = "childcare-subsidy" | "day-care-licence" | "adoption" | "foster-care";

export const SERVICE_SLUGS: ServiceSlug[] = ["childcare-subsidy", "day-care-licence", "adoption", "foster-care"];

export type Fact = { label: string; value: string; line?: string };

export type Block =
  | { kind: "facts"; items: Fact[] }
  | { kind: "list"; items: string[] }
  | { kind: "stages"; stages: { label: string; line?: string }[] }
  | { kind: "table"; caption: string; columns: string[]; rows: string[][] }
  | { kind: "link"; text: string; label: string; href: string };

export type Section = { id: string; title: string; blocks: Block[] };

export type Action = { label: string; href: string };

/** A "What you'll need" item: what it proves, and the documents accepted for it (the "i" tip). */
export type DocNeed = { label: string; accepted?: string };


export interface ServiceDetail {
  slug: ServiceSlug;
  title: string;
  lead: string;
  photo: "celebration" | "earlyChildhood" | "reading" | "seatedTogether";
  tint: "green" | "orange";
  /** Left column (70%). The first section is the summary shown above the aside on phones. */
  sections: Section[];
  /** Right column (30%): headings and lists only. */
  eligibility: string[];
  /** Official criteria not yet supplied: show "To be confirmed by the CPA". */
  eligibilityToConfirm?: boolean;
  steps: string[];
  documents: DocNeed[];
  primary: Action;
  secondary: Action[];
  /** Shows "Demonstration rules, to be confirmed by the CPA." once on the page. */
  illustrative: boolean;
}

export interface ServiceValues {
  subsidyPerChild: number;
  subsidyMonths: number;
  licenceFees: Record<LicenceType, number>;
  validityMonths: number;
  provisionalMonths: number;
  /** Most children per adult and largest group, by age band. */
  ratios: Record<keyof typeof RATIO_DEFAULTS, { children: number; maxGroup: number }>;
}

export const DEFAULT_SERVICE_VALUES: ServiceValues = {
  subsidyPerChild: CONFIG_DEFAULTS.SUBSIDY.AMOUNT_PER_CHILD_GYD,
  subsidyMonths: CONFIG_DEFAULTS.SUBSIDY.PERIOD_MONTHS,
  licenceFees: {
    DAY_CARE: CONFIG_DEFAULTS.FEE.LICENCE_FEE_DAY_CARE,
    NIGHT_CARE: CONFIG_DEFAULTS.FEE.LICENCE_FEE_NIGHT_CARE,
    HOME_BASED: CONFIG_DEFAULTS.FEE.LICENCE_FEE_HOME_BASED,
  },
  validityMonths: CONFIG_DEFAULTS.LICENCE.VALIDITY_MONTHS,
  provisionalMonths: CONFIG_DEFAULTS.LICENCE.PROVISIONAL_MAX_MONTHS,
  ratios: Object.fromEntries(
    (Object.keys(RATIO_DEFAULTS) as (keyof typeof RATIO_DEFAULTS)[]).map((k) => [
      k,
      { children: Number(RATIO_DEFAULTS[k].ratio.split(":")[1]), maxGroup: RATIO_DEFAULTS[k].maxGroup },
    ])
  ) as ServiceValues["ratios"],
};

export function isServiceSlug(v: unknown): v is ServiceSlug {
  return typeof v === "string" && (SERVICE_SLUGS as string[]).includes(v);
}

const CONTACT: Action = { label: "Contact us", href: "/contact" };

const RATIO_AGE: Record<keyof typeof RATIO_DEFAULTS, string> = {
  UNDER_1: "Under 1 year",
  AGE_1: "1 year",
  AGE_2: "2 years",
  AGE_3_5: "3 to 5 years",
};

/** Adoption and foster care: what the application form asks for (adoption/apply/AdoptionWizard). */
function familySteps(foster: boolean): string[] {
  return [
    "Sign in or create a free family account",
    "Type of application and your region",
    "Your details, and your spouse or partner's",
    "Two references",
    foster ? "Children, if any" : "The child's details",
    "Birth parents, if known",
    "Medical certificates",
    "Declaration and submit",
  ];
}

function familyDocuments(foster: boolean): DocNeed[] {
  const medical = (who: string): DocNeed => ({ label: `${MEDICAL_FITNESS_LABEL} for ${who}`, accepted: MEDICAL_FITNESS_ACCEPTED });
  return [
    medical("each applicant"),
    { label: "Names and contact details of two references" },
    ...(foster ? [] : [{ label: "The child's details, as on the birth certificate" }, medical("each child")]),
  ];
}

const FAMILY_ELIGIBILITY = [
  "You apply alone, or jointly with your spouse or partner",
  "Two references who are not related to you",
];

/** Applicant-facing lines for the tracker stages (from the CPA's role and the case actions). */
const FAMILY_STAGE_LINE: Record<string, string> = {
  ASSESSMENT: "A CPA officer assesses you and your home.",
  BOARD_REVIEW: "The Adoption Board considers your case.",
  COURT_PENDING: "The CPA refers your case to the High Court.",
  ORDER_GRANTED: "The court grants the adoption order.",
  APPROVED: "The CPA approves you as a foster parent.",
  APPROVED_CARER: "You are registered as an approved foster carer.",
};

export function getService(slug: ServiceSlug, v: ServiceValues = DEFAULT_SERVICE_VALUES): ServiceDetail {
  switch (slug) {
    case "childcare-subsidy":
      return {
        slug,
        title: "Childcare subsidy",
        lead: "Help with day care fees for working parents.",
        photo: "celebration",
        tint: "orange",
        sections: [
          {
            id: "what-you-get",
            title: "What you get",
            blocks: [
              {
                kind: "facts",
                items: [
                  { label: "Per child", value: fmtMoney(v.subsidyPerChild) },
                  { label: "For", value: `${v.subsidyMonths} months` },
                  { label: "Children per application", value: `Up to ${SUBSIDY_RULES.MAX_CHILDREN}` },
                ],
              },
              {
                kind: "list",
                items: ["Paid for care at the licensed centre you choose."],
              },
            ],
          },
          {
            id: "how-it-works",
            title: "How it works",
            blocks: [
              {
                kind: "facts",
                items: [
                  {
                    label: "Choose a centre",
                    value: "Any centre with a current CPA licence",
                    line: "You pick it in the application.",
                  },
                  {
                    label: "One application at a time",
                    value: "Wait for a decision before applying again",
                    line: "You can't start a new application while one is waiting or an award is running.",
                  },
                  {
                    label: "Renewing",
                    value: `Apply again ${SUBSIDY_RULES.RENEWAL_WINDOW_DAYS} days before your award ends`,
                  },
                ],
              },
            ],
          },
          {
            id: "after-you-apply",
            title: "What happens after you apply",
            blocks: [
              {
                kind: "stages",
                stages: SUBSIDY_STAGES.map((s) => ({
                  label: s.label,
                  line:
                    s.id === "UNDER_REVIEW"
                      ? "A CPA officer checks your details, proof and chosen centre."
                      : s.id === "APPROVED"
                        ? `${fmtMoney(v.subsidyPerChild)} per child for ${v.subsidyMonths} months.`
                        : undefined,
                })),
              },
            ],
          },
        ],
        eligibility: [
          "You work, employed or self-employed",
          `Each child is under ${SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS}`,
          `${SUBSIDY_RULES.MAX_CHILDREN} children or fewer`,
          "Your chosen centre holds a current CPA licence",
          "No other subsidy award running",
        ],
        steps: [
          "Sign in or create a free family account",
          "About you: employer, job and hours",
          "Your children",
          "Choose a licensed centre",
          "Upload proof",
          "Check and submit",
        ],
        documents: [
          { label: SUBSIDY_DOC_LABEL.PARENT_ID, accepted: SUBSIDY_DOC_ACCEPTED.PARENT_ID },
          { label: SUBSIDY_DOC_LABEL.PROOF_OF_WORK, accepted: SUBSIDY_DOC_ACCEPTED.PROOF_OF_WORK },
          { label: "Proof of age for each child", accepted: SUBSIDY_DOC_ACCEPTED.BIRTH_CERTIFICATE },
        ],
        // Signed out: the middleware sends this to /login?role=PARENT&next=… .
        primary: { label: "Apply for the subsidy", href: "/parent/subsidy/apply" },
        secondary: [{ label: "My applications", href: "/parent/subsidy" }, CONTACT],
        illustrative: true,
      };

    case "day-care-licence": {
      const homeBased = new Set(requiredDocs("HOME_BASED").map((d) => d.code));
      return {
        slug,
        title: "Licence a day care centre",
        lead: "The CPA registers and licenses childcare centres. Apply online.",
        photo: "earlyChildhood",
        tint: "green",
        sections: [
          {
            id: "licence-types",
            title: "Types of licence",
            blocks: [
              {
                kind: "table",
                caption: "Licence types and annual fees",
                columns: ["Type of care", "Annual fee"],
                rows: LICENCE_TYPES.map((t) => [LICENCE_TYPE_LABEL[t], fmtMoney(v.licenceFees[t])]),
              },
              {
                kind: "facts",
                items: [
                  { label: "Licence", value: `${v.validityMonths} months` },
                  {
                    label: "Provisional licence",
                    value: `Up to ${v.provisionalMonths} months`,
                    line: "Given while you fix problems found at your assessment.",
                  },
                ],
              },
            ],
          },
          {
            id: "after-you-apply",
            title: "What happens after you apply",
            blocks: [
              {
                kind: "stages",
                stages: [
                  { label: "Submitted" },
                  { label: "Under review", line: "The CPA reviews your documents and requests any that are missing or incomplete." },
                  { label: "External checks", line: "Guyana Fire Service and public health." },
                  { label: "Registered" },
                  { label: "Assessment", line: "Performance Monitoring Assessment of the centre." },
                  {
                    label: "Licensed",
                    line: `For ${v.validityMonths} months, or provisional for up to ${v.provisionalMonths} months.`,
                  },
                ],
              },
            ],
          },
          {
            id: "ratios",
            title: "Staff and children",
            blocks: [
              {
                kind: "table",
                caption: "Staff-to-child ratios and largest group size",
                columns: ["Age", "Staff to children", "Largest group"],
                rows: (Object.keys(RATIO_DEFAULTS) as (keyof typeof RATIO_DEFAULTS)[]).map((k) => [
                  RATIO_AGE[k],
                  `1:${v.ratios[k].children}`,
                  String(v.ratios[k].maxGroup),
                ]),
              },
            ],
          },
        ],
        eligibility: [
          "Individuals, businesses, churches, NGOs and community groups",
          "You own or lease the premises",
          "An early childhood development (ECD) qualification",
          "Police clearance for the owner and every staff member",
          "Premises pass Guyana Fire Service and public health checks",
        ],
        steps: [
          "Create a provider account",
          "Type of care",
          "About the centre",
          "Children and hours",
          "Operator and contact",
          "Upload documents",
          "Check and submit",
        ],
        documents: requiredDocs("DAY_CARE").map((d) => ({
          label: !homeBased.has(d.code) ? `${d.label} (not for home-based care)` : d.label,
          accepted: d.accepted,
        })),
        primary: { label: "Start an application", href: "/register?as=APPLICANT&next=/applicant/apply" },
        // Signed out: the middleware sends this to sign-in and back.
        secondary: [{ label: "Track my application", href: "/applicant" }, CONTACT],
        illustrative: true,
      };
    }

    case "adoption":
      return {
        slug,
        title: "Adopt a child",
        lead: "Give a child a permanent family.",
        photo: "reading",
        tint: "orange",
        sections: [
          {
            id: "what-it-means",
            title: "What adoption means",
            blocks: [
              {
                kind: "facts",
                items: [
                  { label: "How long", value: "Permanent" },
                  { label: "Legal parent", value: "You become the child's legal parent through a court adoption order" },
                  { label: "Birth family", value: "Legal ties with the birth parents end" },
                  {
                    label: "The CPA's role",
                    value: "Assesses you and prepares your case for the Adoption Board and the court",
                  },
                ],
              },
            ],
          },
          {
            id: "after-you-apply",
            title: "What happens after you apply",
            blocks: [
              { kind: "stages", stages: ADOPTION_STAGES.map((s) => ({ label: s.label, line: FAMILY_STAGE_LINE[s.id] })) },
              { kind: "link", text: "Not sure adoption is right for you?", label: "Become a foster parent", href: "/services/foster-care" },
            ],
          },
        ],
        eligibility: FAMILY_ELIGIBILITY,
        eligibilityToConfirm: true,
        steps: familySteps(false),
        documents: familyDocuments(false),
        primary: { label: "Start an application", href: "/adoption/apply?type=adoption" },
        secondary: [{ label: "Track my application", href: "/adoption/track" }, CONTACT],
        illustrative: false,
      };

    case "foster-care":
      return {
        slug,
        title: "Become a foster parent",
        lead: "Care for a child in your home while they cannot live with their family.",
        photo: "seatedTogether",
        tint: "orange",
        sections: [
          {
            id: "what-it-means",
            title: "What foster care means",
            blocks: [
              {
                kind: "facts",
                items: [
                  { label: "How long", value: "Temporary", line: "Until the child can return home or another plan is made." },
                  { label: "Legal parent", value: "The child remains in the care of the State through the CPA" },
                  { label: "Birth family", value: "Contact with the birth family often continues" },
                  {
                    label: "The CPA's role",
                    value: "Assesses and approves you, then stays involved while a child is in your care",
                  },
                ],
              },
            ],
          },
          {
            id: "after-you-apply",
            title: "What happens after you apply",
            blocks: [
              { kind: "stages", stages: FOSTER_STAGES.map((s) => ({ label: s.label, line: FAMILY_STAGE_LINE[s.id] })) },
              { kind: "link", text: "Looking to give a child a permanent family?", label: "Adopt a child", href: "/services/adoption" },
            ],
          },
        ],
        eligibility: FAMILY_ELIGIBILITY,
        eligibilityToConfirm: true,
        steps: familySteps(true),
        documents: familyDocuments(true),
        primary: { label: "Start an application", href: "/adoption/apply?type=foster" },
        secondary: [{ label: "Track my application", href: "/adoption/track" }, CONTACT],
        illustrative: false,
      };
  }
}
