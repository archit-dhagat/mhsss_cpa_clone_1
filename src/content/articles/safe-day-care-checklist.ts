import type { Article } from "./types";

/*
 * Moved from /childcare/safe-day-care. General good-practice guidance for
 * parents visiting a centre. Nothing here is an official CPA figure or
 * standard: no ratios, fees or legal limits. The section ids are also the
 * groups of the printed brochure (see the article page).
 */
export const article: Article = {
  slug: "safe-day-care-checklist",
  title: "What to look for in a safe day care",
  summary: "A short checklist to use when you visit a centre.",
  category: "Choosing childcare",
  audience: ["Parents and carers"],
  topics: ["search", "parenting", "subsidy"],
  readMinutes: 3,
  photo: "boyWithPainting",
  inShort: [
    "Check the centre is licensed: the licence is on display and the centre is listed in Find a day care.",
    "Visit, look around and ask questions. A good centre welcomes this.",
    "The CPA's Minimum Standards set the official requirements. This checklist is general guidance.",
  ],
  sections: [
    {
      id: "licensed",
      heading: "Licensed and registered",
      blocks: [
        {
          kind: "checklist",
          items: [
            "The CPA licence is on display and in date.",
            "The centre is listed in Find a day care.",
            "Its licence status there matches what you were told.",
          ],
        },
      ],
    },
    {
      id: "premises",
      heading: "Safe premises",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Clean rooms, toilets and kitchen.",
            "Secure entrances; strangers cannot walk in.",
            "Fenced outdoor play area.",
            "A safe, separate sleeping area.",
            "First aid kit, fire exits and an extinguisher.",
            "Medicines, chemicals and sharp objects out of reach.",
          ],
        },
      ],
    },
    {
      id: "staff",
      heading: "Caring, trained staff",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Ask how many adults care for each group of children.",
            "Staff have early childhood training.",
            "Staff have police clearance.",
            "Adults are warm, patient and attentive with children.",
          ],
        },
      ],
    },
    {
      id: "health",
      heading: "Health and hygiene",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Children and staff wash their hands often.",
            "Food is prepared and stored cleanly.",
            "Allergies and medication are recorded.",
            "There is a clear policy for sick children.",
          ],
        },
      ],
    },
    {
      id: "learning",
      heading: "Learning and daily routine",
      blocks: [
        {
          kind: "checklist",
          items: ["Play and learning suit each child's age.", "A daily routine with rest times.", "Time outdoors every day."],
        },
      ],
    },
    {
      id: "policies",
      heading: "Communication and policies",
      blocks: [
        {
          kind: "checklist",
          items: [
            "A clear list of who may collect your child.",
            "How and when the centre contacts you.",
            "Incidents and injuries are recorded and reported to you.",
            "Parents are welcome to visit.",
          ],
        },
      ],
    },
  ],
  action: {
    title: "Check a centre's licence",
    text: "Search licensed centres by name, town or region.",
    label: "Find a licensed day care",
    href: "/search",
  },
  related: ["settling-into-day-care", "signs-of-child-abuse", "body-safety"],
  sources: [{ label: "Childcare and Protection Agency: Minimum Standards for day care (official requirements)" }],
};
