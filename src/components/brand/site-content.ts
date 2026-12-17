/**
 * Words that only the client can supply. Empty fields render nothing: the
 * portal never invents a name, a quote, or words attributed to a person.
 */
export interface SiteContent {
  minister: {
    /** Shown as it is. This is the office, not a person's name. */
    title: string;
    /** The Minister's name as the Ministry wants it written, e.g. with honorific. */
    name: string;
    /** A short approved message from the Minister for the landing page. */
    message: string;
  };
  president: {
    /** The President's name as the Office of the President wants it written. */
    name: string;
    /** Caption for the slideshow photograph taken at the Office of the President event. */
    caption: string;
  };
  /** One-line strapline under the agency name in the landing hero. */
  agencyStrapline: string;
  /** Agency contact details for the adoption page. Empty fields render nothing. */
  agencyPhone?: string;
  agencyEmail?: string;
  agencyAddress?: string;
  /**
   * Adoption and foster care steps, in order, exactly as the agency approves
   * them. Empty: the "How it works" section is not shown. Never invent these.
   */
  adoptionSteps?: string[];
  /** About us page. null: shown as "To be confirmed by the CPA". */
  about: {
    /** The agency's mandate, in the agency's own approved words. */
    mandate: string | null;
    /** A short history of the agency, as the agency approves it. */
    history: string | null;
  };
  /** Contact us page. Every value null until the CPA supplies it; nothing is invented. */
  contact: {
    /** Head office. Falls back to agencyPhone / agencyEmail / agencyAddress when those are set. */
    headOffice: ContactPoint;
    /** Regional offices keyed by region id ("R1" … "R10", see src/lib/guyana). Missing or null: to be confirmed. */
    regionalOffices: Partial<Record<string, ContactPoint | null>>;
    /** Child at risk / emergency line. */
    emergency: { phone: string | null; label: string | null };
  };
  /** News list. Items with `sample: true` show a "Sample" badge until the CPA replaces them. */
  news: NewsItem[];
  /** Media page. */
  media: {
    /** Published press releases. Empty: "To be confirmed by the CPA". */
    pressReleases: { title: string; href: string; dateLabel: string | null }[];
    /** Contact for media enquiries. */
    enquiries: { phone: string | null; email: string | null };
  };
}

export interface ContactPoint {
  address: string | null;
  phone: string | null;
  email: string | null;
  hours: string | null;
}

export interface NewsItem {
  slug: string;
  title: string;
  /** One-line summary for the list. */
  summary: string;
  /** Body paragraphs for the detail page. */
  body: string[];
  /** Date as the CPA wants it shown. null: no date is shown. Never invent one. */
  dateLabel: string | null;
  /** true: placeholder written for the demonstration; shows a "Sample" badge. */
  sample: boolean;
  /** Optional link to the portal area the item is about. */
  link?: { href: string; label: string };
}

const EMPTY_CONTACT: ContactPoint = { address: null, phone: null, email: null, hours: null };

export const SITE_CONTENT: SiteContent = {
  minister: {
    title: "Minister of Human Services and Social Security",
    name: "", // to be supplied by the Ministry
    message: "", // to be supplied by the Ministry
  },
  president: {
    name: "", // to be supplied
    caption: "", // to be supplied
  },
  // Draft wording for the demonstration: the CPA must confirm or replace it.
  agencyStrapline:
    "Protecting children's rights, regulating childcare and finding families for children who need them.",
  agencyPhone: "", // to be supplied by the CPA
  agencyEmail: "", // to be supplied by the CPA
  agencyAddress: "", // to be supplied by the CPA
  adoptionSteps: [], // official process to be supplied; see the adoption research workstream
  about: {
    mandate: null, // to be supplied by the CPA
    history: null, // to be supplied by the CPA
  },
  contact: {
    headOffice: { ...EMPTY_CONTACT }, // to be supplied by the CPA
    regionalOffices: {}, // to be supplied by the CPA, e.g. R4: { address, phone, email, hours }
    emergency: { phone: null, label: null }, // to be supplied by the CPA
  },
  // SAMPLE items written for the demonstration. They describe only what this
  // portal does. Replace them with the CPA's own news and set sample: false.
  news: [
    {
      slug: "licence-applications-online",
      title: "Day care licence applications are online",
      summary: "Providers can apply for a licence through the Childcare Portal.",
      body: [
        "Day care centres, night care centres and home-based services can create a provider account and apply for a licence online.",
        "You can save a draft and finish later. The application lists the documents for your type of care, and your dashboard shows each stage after you submit.",
      ],
      dateLabel: null,
      sample: true,
      link: { href: "/register?as=APPLICANT", label: "Create a provider account" },
    },
    {
      slug: "childcare-subsidy-online",
      title: "Apply for the childcare subsidy online",
      summary: "Working parents can apply for the childcare subsidy through the portal.",
      body: [
        "Parents can create an account, apply for the childcare subsidy and see how their application is going.",
      ],
      dateLabel: null,
      sample: true,
      link: { href: "/register?as=PARENT", label: "Create a parent account" },
    },
    {
      slug: "find-a-licensed-centre",
      title: "Find a licensed day care near you",
      summary: "Search the public list of licensed centres by name, town or region.",
      body: [
        "The public directory lists licensed centres. Search by centre name, town or village, or choose a region.",
      ],
      dateLabel: null,
      sample: true,
      link: { href: "/search", label: "Find a day care" },
    },
  ],
  media: {
    pressReleases: [], // to be supplied by the CPA
    enquiries: { phone: null, email: null }, // to be supplied by the CPA
  },
};

/** Trimmed value, or null when empty or not supplied. */
export function confirmed(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v ? v : null;
}

/** Head office details, using the older agency* fields when the new ones are empty. */
export function headOffice(content: SiteContent = SITE_CONTENT): ContactPoint {
  const h = content.contact.headOffice;
  return {
    address: confirmed(h.address) ?? confirmed(content.agencyAddress),
    phone: confirmed(h.phone) ?? confirmed(content.agencyPhone),
    email: confirmed(h.email) ?? confirmed(content.agencyEmail),
    hours: confirmed(h.hours),
  };
}

export function findNewsItem(slug: string, content: SiteContent = SITE_CONTENT): NewsItem | undefined {
  return content.news.find((n) => n.slug === slug);
}

/** Caption for the Office of the President slide: the approved caption, else the name, else nothing. */
export function presidentSlideCaption(content: SiteContent = SITE_CONTENT): string {
  return content.president.caption.trim() || content.president.name.trim();
}
