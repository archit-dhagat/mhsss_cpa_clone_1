import type { Article } from "./types";

export const article: Article = {
  slug: "safeguarding-policies-for-day-cares",
  title: "Safeguarding in your centre: policies every day care should have",
  summary: "The written policies, checks and records that keep children safe in your centre, and what staff must do when they are worried about a child.",
  category: "For day care centres",
  audience: ["Day care centres"],
  topics: ["provider", "licence", "report"],
  readMinutes: 4,
  inShort: [
    "Have a written child protection policy, name one person to lead on safeguarding, and train every staff member on it.",
    "No one works with children until their police clearance and references are checked.",
    "Release children only to adults the parent has named, and record every accident, injury and medicine.",
    "Staff who are worried about a child report it to the CPA. They do not investigate it themselves.",
  ],
  sections: [
    {
      id: "child-protection-policy",
      heading: "Your policy and safeguarding lead",
      blocks: [
        {
          kind: "p",
          text: "Write it down, give a copy to every staff member and volunteer, and make it available to parents. It should cover:",
        },
        {
          kind: "checklist",
          items: [
            "What staff do when they are worried about a child.",
            "What happens if someone makes an allegation against a staff member, including the owner.",
            "How staff can raise concerns about a colleague's practice without fear of losing their job.",
            "How phones, cameras and tablets may be used in the centre.",
            "How new staff and volunteers are checked before they start.",
            "How staff are trained, and how often the training is refreshed.",
            "Behaviour: no physical punishment, shouting, threats or humiliation, ever.",
          ],
        },
        {
          kind: "p",
          text: "Your safeguarding lead:",
        },
        {
          kind: "list",
          items: [
            "Name one senior person to lead on safeguarding, and a deputy for when they are away.",
            "Staff take every concern to the lead, who makes sure it is reported and recorded.",
            "The lead keeps the CPA hotline numbers on the wall where all staff can see them.",
            "Display the lead's name where parents and staff can see it.",
          ],
        },
      ],
    },
    {
      id: "safer-recruitment",
      heading: "Safer recruitment",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Get a Guyana Police Force police clearance for the owner and every staff member before they start.",
            "Take at least one written reference. Contact the referee yourself. Do not accept references from family or \"to whom it may concern\" letters.",
            "Get a reference from the last job where the applicant worked with children.",
            "Ask why the applicant left their last job, and follow up any gaps or differences in their story.",
            "Check qualifications and certificates against the originals.",
            "Keep a staff file with the date of each check and who made it.",
            "Never leave a new person alone with children until all checks are complete.",
            "Tell staff they must report any arrest or charge that happens while they work for you.",
          ],
        },
      ],
    },
    {
      id: "collection-and-visitors",
      heading: "Collection and visitors",
      blocks: [
        {
          kind: "list",
          items: [
            "Keep an authorised collection list for each child, signed by the parent, with names and phone numbers.",
            "Release a child only to an adult on that list. If someone else arrives, call the parent before letting the child go.",
            "Check ID if staff do not know the person collecting.",
            "Keep a sign-in and sign-out register for every child, every day.",
            "Check the ID of every visitor, record their name and time in and out, and never leave them alone with children.",
            "Keep entrances secured so children cannot leave and strangers cannot walk in.",
          ],
        },
      ],
    },
    {
      id: "records",
      heading: "Incident, injury and medicine records",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Write down every accident and injury, what first aid was given, and who gave it.",
            "Tell the parent the same day, and ask them to sign the record.",
            "Note any marks or injuries a child arrives with, and ask the parent how they happened.",
            "Give medicine only with the parent's written permission, and record each dose.",
            "Record any time a staff member had to hold a child to stop them getting hurt, and tell the parent the same day.",
          ],
        },
      ],
    },
    {
      id: "phones-photos-intimate-care",
      heading: "Phones, photos and intimate care",
      blocks: [
        {
          kind: "list",
          items: [
            "Staff keep personal phones away from children's areas.",
            "Take photos only on a centre device, and only with written permission from the parent.",
            "Never post photos of children online without the parent's written permission.",
            "Change nappies and help with toileting in a set area that respects the child's privacy but is not hidden from other staff.",
            "Tell the child what you are doing, and use the correct names for body parts.",
          ],
        },
      ],
    },
    {
      id: "responding-to-concerns",
      heading: "When a staff member is worried about a child",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Listen", text: "If a child tells you something, listen calmly. Do not ask leading questions or promise to keep it secret." },
            { title: "Record", text: "Write down what you saw or what the child said, in their words, with the date and time. Sign it." },
            { title: "Tell the safeguarding lead", text: "Do it the same day. If the concern is about the lead or the owner, go straight to the CPA." },
            { title: "Report", text: "Call the CPA on 227-0979 or the 24-hour hotline 914, or report online. If a child is in immediate danger, call the police on 911." },
          ],
        },
        {
          kind: "callout",
          tone: "warning",
          title: "Report, do not investigate",
          text: "You do not need proof to report. The CPA has said that failing to report suspected abuse is an offence under the Protection of Children Act 2009. Investigating is the CPA's job.",
        },
      ],
    },
  ],
  action: {
    title: "Report a concern about a child",
    text: "Make a report to the CPA online. You can also call 227-0979 or 914.",
    label: "Report a concern",
    href: "/public/report-concern",
  },
  related: ["duty-to-report", "signs-of-child-abuse", "preparing-for-cpa-assessment"],
  sources: [
    {
      label: "Childcare and Protection Agency Act 2009 (Guyana), section 5: functions of the Agency",
      href: "https://mhsss.gov.gy/wp-content/uploads/2023/08/Childcare-and-Protection-Agency-Act-2009.pdf",
    },
    {
      label: "Kaieteur News (2012): Failure to report child abuse is an offence, says CPA",
      href: "https://kaieteurnewsonline.com/2012/09/27/child-protection-week-failure-to-report-child-abuse-is-an-offence-cpa-director/",
    },
    {
      label: "Kaieteur News (2016): CPA unveils regulations for day care service providers",
      href: "https://kaieteurnewsonline.com/2016/07/07/cpa-unveils-regulations-for-day-care-service-providers",
    },
    {
      label: "Early years foundation stage statutory framework (England, 2026), section 3: used as a model of good practice",
      href: "https://www.gov.uk/government/publications/early-years-foundation-stage-framework--2",
    },
  ],
};
