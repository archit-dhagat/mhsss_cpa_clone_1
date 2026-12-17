import type { Article } from "./types";

export const article: Article = {
  slug: "preparing-for-cpa-assessment",
  title: "Getting ready for your CPA assessment",
  summary: "What the CPA's assessment of your centre looks at, the documents to have ready, and the gaps that are easy to miss.",
  category: "For day care centres",
  audience: ["Day care centres"],
  topics: ["licence", "provider"],
  readMinutes: 3,
  inShort: [
    "The Performance Monitoring Assessment comes after your documents are reviewed and the Fire Service and public health checks are done.",
    "It typically looks at premises, health, staffing, child protection, learning, emergencies and records.",
    "Most problems are paperwork: an expired certificate, a missing police clearance or an unrecorded fire drill.",
    "If problems are found, you may get a provisional licence while you fix them.",
  ],
  sections: [
    {
      id: "where-it-fits",
      heading: "Where the assessment fits",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Submitted", text: "You apply online and upload your documents." },
            { title: "Under review", text: "The CPA checks your documents and asks for any that are missing or incomplete." },
            { title: "External checks", text: "The Guyana Fire Service and public health inspect your premises." },
            { title: "Registered", text: "Your centre is entered on the register." },
            { title: "Assessment", text: "A CPA officer visits for the Performance Monitoring Assessment." },
            { title: "Licensed", text: "You receive a licence, or a provisional licence while you fix problems found at the assessment." },
          ],
        },
      ],
    },
    {
      id: "what-is-assessed",
      heading: "What the assessment typically looks at",
      blocks: [
        {
          kind: "list",
          items: [
            "Premises and safety: indoor and outdoor space per child, safe equipment and play areas, secure entry and exit.",
            "Health, hygiene and nutrition: clean toilets and nappy areas, food handling and meals, medicines stored and recorded.",
            "Staffing and ratios: staff-to-child ratios, group sizes, police clearances and training on file.",
            "Child protection and behaviour: no physical punishment, a safeguarding policy staff know, sign-in and collection by named adults.",
            "Learning and play: a daily routine and activities, age-appropriate materials, rest and sleep arrangements.",
            "Fire and emergency readiness: fire drills recorded, extinguishers and exits, a first aid kit and trained staff.",
            "Records and administration: child and parent records, an attendance register, the licence displayed once issued.",
          ],
        },
        {
          kind: "callout",
          tone: "info",
          text: "This list is a guide. The CPA's own assessment form is what counts. Check the current staff-to-child ratios and group sizes on the licence page.",
        },
      ],
    },
    {
      id: "documents",
      heading: "Documents to have ready",
      blocks: [
        {
          kind: "p",
          text: "Keep originals in one file at the centre. The officer may ask to see them.",
        },
        {
          kind: "checklist",
          items: [
            "National ID card or passport of the owner or operator.",
            "Transport, title or signed lease for the premises.",
            "Early childhood development (ECD) qualification.",
            "Current food handler's certificate for staff who prepare food.",
            "Police clearance for the owner and every staff member.",
            "Medical certificate of fitness for the owner and caregivers.",
            "Floor plan showing rooms, indoor space per child and exits (not needed for home-based care).",
            "Operational plan: daily programme, supervision, emergencies and evacuation.",
            "Fire safety certificate from the Guyana Fire Service.",
            "Public health certificate from Environmental Health.",
            "Building approval from the M&CC or your Neighbourhood Democratic Council (not needed for home-based care).",
          ],
        },
      ],
    },
    {
      id: "walk-through",
      heading: "Walk through your centre the week before",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Get down to a child's height. Cover sockets, and remove sharp edges, loose cords and anything that could be swallowed.",
            "Lock medicines and cleaning products away from children.",
            "Check exits are clear and not locked from the inside during opening hours.",
            "Check fire extinguishers are in date and the first aid kit is fully stocked.",
            "Run a fire drill and record the date, time taken and who took part.",
            "Count staff and children in each room at the busiest time of day.",
            "Ask two staff members what they would do if a child told them they were being hurt.",
            "Check the attendance register and sign-out records for the last month have no gaps.",
          ],
        },
      ],
    },
    {
      id: "common-gaps",
      heading: "Gaps that are easy to miss",
      blocks: [
        {
          kind: "list",
          items: [
            "A new staff member or volunteer started before their police clearance came back.",
            "A food handler's or medical certificate has expired.",
            "Fire drills happened but were not written down.",
            "Medicines were given without a parent's signed permission or a record of the dose.",
            "No written authorised collection list for some children.",
            "The safeguarding policy exists, but staff have not read it.",
            "The floor plan no longer matches how rooms are used.",
          ],
        },
      ],
    },
  ],
  action: {
    title: "Licence a day care centre",
    text: "See the licence types, required documents and current standards.",
    label: "Go to the licence page",
    href: "/services/day-care-licence",
  },
  related: ["safeguarding-policies-for-day-cares", "safe-day-care-checklist", "working-with-parents"],
  sources: [
    {
      label: "CPA portal: Licence a day care centre",
      href: "/services/day-care-licence",
    },
    {
      label: "Childcare and Protection Agency Act 2009 (Guyana), section 5(1)(p): licensing and registering private childcare facilities",
      href: "https://mhsss.gov.gy/wp-content/uploads/2023/08/Childcare-and-Protection-Agency-Act-2009.pdf",
    },
    {
      label: "Kaieteur News (2016): CPA unveils regulations for day care service providers",
      href: "https://kaieteurnewsonline.com/2016/07/07/cpa-unveils-regulations-for-day-care-service-providers",
    },
  ],
};
