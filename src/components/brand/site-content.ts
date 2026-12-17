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
  /** Location shown on the "Find us" map (landing page and Contact us). */
  location: {
    /** Head-office coordinates, "lat,lng". */
    coordinates: string;
    /** Keyless Google Maps embed for the map. */
    embedUrl: string;
    /** Google Maps directions from the visitor's current location. */
    directionsUrl: string;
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
    /** The agency's key functions, verbatim and in the agency's order. */
    functions: string[];
    /** A short history of the agency, as the agency approves it. */
    history: string | null;
  };
  /** Contact us page. Every value null until the CPA supplies it; nothing is invented. */
  contact: {
    /** Head office. Falls back to agencyPhone / agencyEmail / agencyAddress when those are set. */
    headOffice: ContactPoint;
    /**
     * CPA offices keyed by region id ("R1" … "R10", see src/lib/guyana). The
     * head office is added to Region 4 by regionOffices(), not listed here.
     */
    regionalOffices: Record<string, Office[]>;
    /** Child at risk / emergency line. */
    emergency: { phone: string | null; label: string | null };
    /** Hotlines for the alert strip and the Report a concern page. */
    hotlines: {
      /** MHSSS 24/7 emergency and reporting hotline, toll-free nationwide. */
      mhsss: string;
      /** CPA after-hours hotline. */
      cpa: string;
      police: string;
      /** WhatsApp number for the 24/7 hotline. */
      whatsapp: string;
    };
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
  /** Numbers as written, e.g. "227-4082" or the range "225-2125-7". */
  phones: string[];
  emails: string[];
  hours: string | null;
}

/** One or more numbers for an office, with an optional label ("CPA direct line") and extensions. */
export interface PhoneLine {
  label?: string;
  numbers: string[];
  /** Shown as text after the numbers, e.g. "ext. 2274, 2281"; never part of the tel: link. */
  ext?: string;
}

/** A CPA office in a region. No phones and a note: no number is published. */
export interface Office {
  name: string;
  address?: string;
  phones: PhoneLine[];
  /** Shown when no number is published, e.g. who to contact instead. */
  note?: string;
}

/** Shown once on any page that lists office numbers. */
export const OFFICE_NUMBERS_NOTE =
  "All numbers use Guyana's +592 code. Where no CPA line is published, the shared Ministry office number is listed.";

const HEAD_OFFICE_STREET = "357 Lamaha & East Streets, Georgetown";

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

export const SITE_CONTENT: SiteContent = {
  minister: {
    title: "Minister of Human Services and Social Security",
    name: "Dr. Vindhya Vasini Persaud",
    // PLACEHOLDER (lorem ipsum) until MHSSS supplies the Minister's approved message.
    message:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.",
  },
  president: {
    name: "", // to be supplied
    caption: "", // to be supplied
  },
  location: {
    // CPA head office, 357 Lamaha & East Streets, Georgetown (supplied by the CPA).
    coordinates: "6.8085,-58.168051",
    embedUrl: "https://maps.google.com/maps?q=6.8085,-58.168051&z=16&output=embed",
    directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=6.8085,-58.168051",
  },
  // Draft wording for the demonstration: the CPA must confirm or replace it.
  agencyStrapline:
    "Protecting children's rights, regulating childcare and finding families for children who need them.",
  agencyPhone: "", // to be supplied by the CPA
  agencyEmail: "", // to be supplied by the CPA
  agencyAddress: "", // to be supplied by the CPA
  adoptionSteps: [], // official process to be supplied; see the adoption research workstream
  about: {
    // Supplied by the CPA (Ministry website wording), verbatim.
    mandate:
      "CPA has the general responsibility of ensuring the safety and protection of children in Guyana, and promotes the rights of the child.",
    functions: [
      "Provides psychosocial support and other assistance to vulnerable families",
      "Responds to child abuse reports and provides safe accommodation and recovery for victims",
      "Manages operations of the State Care Centres for vulnerable children",
      "Facilitates the placement of children in foster homes",
      "Enables the reunification of children by providing psychosocial assistance and more to ensure the children's continuous well-being",
      "Ensures the provision of Adoption Services and the maintenance of the Adoption Board",
      "Oversees the implementation of Operational Standards in Children's Homes and Orphanages",
      "Conducts public awareness programmes on issues affecting the well-being of children",
      "Registers and licenses Children Day Care facilities",
      "Facilitates the provision of Family Court Services in keeping with the Custody, Contact, Guardianship and Maintenance Act 2011.",
    ],
    history: null, // to be supplied by the CPA
  },
  contact: {
    // Supplied by the CPA. Opening hours are still to be confirmed.
    headOffice: {
      address: `CPA Head Office\n${HEAD_OFFICE_STREET}`,
      phones: ["227-4082", "225-2125-7", "231-8423"],
      emails: ["info@ccpa.gov.gy", "childcaregy@gmail.com"],
      hours: null,
    },
    // Supplied by the CPA. Opening hours not yet supplied.
    regionalOffices: {
      R1: [
        { name: "Port Kaituma", address: "RDC Building", phones: [{ numbers: ["777-4025"] }] },
        { name: "Mabaruma", address: "RDC Building", phones: [{ numbers: ["777-5029", "777-5011"] }] },
        {
          name: "Moruca",
          address: "Administration Rural Extension Centre",
          phones: [],
          note: "No direct number published. Contact via Mabaruma or the 914 hotline.",
        },
      ],
      R2: [{ name: "Anna Regina", address: "RDC Building", phones: [{ numbers: ["771-4311"] }] }],
      R3: [
        {
          name: "Pouderoyen",
          address: "West Bank Demerara",
          phones: [
            { label: "CPA direct line", numbers: ["264-2293"] },
            { label: "Ministry regional office", numbers: ["264-2690"] },
          ],
        },
      ],
      R4: [
        { name: "Brickdam", address: "26 Brickdam, Georgetown", phones: [] },
        {
          name: "Stabroek",
          address: "Lot 1 Water and Cornhill Streets, Georgetown",
          phones: [{ numbers: ["225-6202", "223-6027"], ext: "ext. 2274, 2281" }],
        },
        { name: "East Bank Demerara", phones: [{ numbers: ["223-1746"], ext: "ext. 2266, 2267" }] },
        {
          name: "Enmore",
          address: "Next to the Post Office, East Coast Demerara",
          phones: [{ numbers: ["256-3634", "256-3614"] }],
        },
        { name: "Triumph", address: "RDC Building, East Coast Demerara", phones: [{ numbers: ["220-8977"] }] },
      ],
      R5: [
        {
          name: "Fort Wellington",
          phones: [
            { label: "CPA direct line", numbers: ["232-0604"] },
            { label: "Ministry office", numbers: ["232-0952", "232-0953"] },
          ],
        },
        { name: "Mahaicony", phones: [{ numbers: ["221-2571"] }] },
      ],
      R6: [
        {
          name: "Whim",
          phones: [
            { label: "CPA direct line", numbers: ["337-2364"] },
            { label: "Ministry office", numbers: ["337-2667"] },
          ],
        },
        { name: "Skeldon / Corriverton", address: "CPA and Ministry office", phones: [{ numbers: ["335-3051"] }] },
        {
          name: "New Amsterdam",
          address: "Lot 7 Strand and Matthew Allen Road",
          phones: [{ numbers: ["333-3970", "333-3318"] }],
        },
      ],
      R7: [
        {
          name: "Bartica",
          phones: [
            { label: "CPA direct line", numbers: ["455-2009"] },
            { label: "Regional Building", numbers: ["455-2964"] },
          ],
        },
        {
          name: "Kamarang",
          address: "RDC Building",
          phones: [],
          note: "No direct number published. Contact via Bartica or the 914 hotline.",
        },
      ],
      R8: [
        {
          name: "Mahdia",
          address: "Department of Education Building",
          phones: [],
          note: "No direct number published. Contact via the 914 hotline or the Georgetown head office.",
        },
        {
          name: "Paramakatoi",
          address: "RDC Building",
          phones: [],
          note: "No direct number published. Contact via the 914 hotline or the Georgetown head office.",
        },
      ],
      R9: [
        { name: "Lethem", address: "Regional Building", phones: [{ numbers: ["772-2019"] }] },
        {
          name: "Annai",
          address: "Village Office",
          phones: [],
          note: "No direct number published. Contact via Lethem or the 914 hotline.",
        },
      ],
      R10: [
        {
          name: "Linden",
          phones: [
            { label: "CPA direct lines", numbers: ["444-6971", "444-6816", "444-2009"] },
            { label: "Ministry office", numbers: ["444-6330", "444-6815"] },
          ],
        },
        { name: "Kwakwani", address: "RDC Building", phones: [] },
      ],
    },
    // Supplied by the CPA.
    emergency: {
      phone: "914",
      label: "24/7 emergency and reporting hotline. Toll-free nationwide. You can stay anonymous.",
    },
    hotlines: { mhsss: "914", cpa: "227-0979", police: "911", whatsapp: "+592 640-1011" },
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
  const list = (values: string[], fallback: string | undefined) => {
    const given = values.map((v) => v.trim()).filter(Boolean);
    const extra = confirmed(fallback);
    return given.length > 0 ? given : extra ? [extra] : [];
  };
  return {
    address: confirmed(h.address) ?? confirmed(content.agencyAddress),
    phones: list(h.phones, content.agencyPhone),
    emails: list(h.emails, content.agencyEmail),
    hours: confirmed(h.hours),
  };
}

/** A region's CPA offices; Region 4 starts with the head office. */
export function regionOffices(regionId: string, content: SiteContent = SITE_CONTENT): Office[] {
  const offices = content.contact.regionalOffices[regionId] ?? [];
  if (regionId !== "R4") return offices;
  const head = headOffice(content);
  return [{ name: "Head office", address: HEAD_OFFICE_STREET, phones: head.phones.length ? [{ numbers: head.phones }] : [] }, ...offices];
}

export function findNewsItem(slug: string, content: SiteContent = SITE_CONTENT): NewsItem | undefined {
  return content.news.find((n) => n.slug === slug);
}

/** Caption for the Office of the President slide: the approved caption, else the name, else nothing. */
export function presidentSlideCaption(content: SiteContent = SITE_CONTENT): string {
  return content.president.caption.trim() || content.president.name.trim();
}
