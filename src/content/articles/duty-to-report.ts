import type { Article } from "./types";

/*
 * Core text: the obligations the CPA supplied for the Report a concern page.
 * Detail: the Protection of Children Act, Cap. 46:06, section 7, as in the
 * 2012 revised edition of the Laws of Guyana (L.R.O. 1/2012). Paraphrased,
 * not quoted. No fine amounts are given: later amendments may change them.
 */
export const article: Article = {
  slug: "duty-to-report",
  title: "Your duty to report: what the law expects",
  summary: "Who must report child abuse in Guyana, what to report, who to tell, and how the law protects you.",
  category: "Child protection",
  audience: ["Everyone", "Professionals"],
  topics: ["report", "provider"],
  readMinutes: 4,
  inShort: [
    "Report any abuse you know about or suspect. Not reporting child abuse is an offence under the Protection of Children Act.",
    "People who work with children, or are trusted with their care, must report when they have reasonable grounds to suspect it.",
    "Report straight away, and give everything you know. You do not need proof.",
    "You are protected if you report honestly, even if the information turns out to be wrong.",
  ],
  sections: [
    {
      id: "what-the-law-says",
      heading: "What the law says",
      blocks: [
        {
          kind: "p",
          text: "The Protection of Children Act 2009 says that anyone with direct information that a child is, or may be, in need of protection must report it immediately. The report goes to the Director of the Childcare and Protection Agency, a probation officer or a police officer.",
        },
        {
          kind: "p",
          text: "You must pass on all the information you have. If you report to the police, they must tell the CPA, investigate promptly and share what they find.",
        },
      ],
    },
    {
      id: "who-must-report",
      heading: "Who must report",
      blocks: [
        {
          kind: "p",
          text: "Everyone has a duty to report. The Act places a particular duty on anyone who has professional or official duties towards a child, or is in a position of trust. This includes:",
        },
        {
          kind: "list",
          items: [
            "Doctors, nurses and other health care professionals",
            "School principals and teachers",
            "Social workers and family counsellors",
            "Sports coaches and religious leaders",
            "Operators and staff of day care centres and other childcare services",
            "Police officers",
            "Attorneys-at-law and mediators",
            "Members of organisations that provide services for children",
            "Anyone trusted with the care of children",
            "Coroners",
          ],
        },
        {
          kind: "callout",
          tone: "warning",
          title: "If you work with children",
          text: "You must report when, in the course of your work, you have reasonable grounds to suspect a child is at risk. This applies even if the information is confidential or privileged. A professional who knew and did not report commits an offence and can be fined.",
        },
      ],
    },
    {
      id: "what-to-report",
      heading: "What to report",
      blocks: [
        { kind: "p", text: "The Act covers anyone under 18, and people of any age with special needs. Report if you know or suspect that a child:" },
        {
          kind: "list",
          items: [
            "Is being, or is at risk of being, physically, sexually or emotionally harmed or exploited",
            "Is not protected by a parent or carer from someone who is harming them",
            "Is being denied medical care a health worker has recommended",
            "Is abandoned, or has no parent able to care for them",
            "Is living with violence",
            "Is left without proper supervision",
            "Is being exposed to drugs or obscene material",
          ],
        },
      ],
    },
    {
      id: "how-to-report",
      heading: "How to report",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Report straight away", text: "Do not wait for proof, and do not try to investigate yourself." },
            {
              title: "Call or go in person",
              text: "MHSSS 24/7 hotline 914, CPA after-hours hotline 227-0979, police 911, or any CPA office or police station.",
            },
            {
              title: "Give what you know",
              text: "The child's name, age and where they live or go to school; what happened or what worries you, and when; and who you think is responsible.",
            },
            {
              title: "Work with the officers",
              text: "Give accurate information, and work with CPA officers and the police during the investigation.",
            },
          ],
        },
        {
          kind: "callout",
          tone: "info",
          text: "Don't confront the suspected abuser yourself, and don't question the child in detail.",
        },
      ],
    },
    {
      id: "your-protection",
      heading: "How the law protects you",
      blocks: [
        {
          kind: "list",
          items: [
            "No one can take legal action against you for reporting, unless the report was malicious or made without reasonable cause.",
            "It is an offence for anyone to interfere with or harass a person who has made a report.",
            "You can report to the 914 hotline without giving your name.",
          ],
        },
      ],
    },
  ],
  action: {
    title: "Need to make a report?",
    text: "Online, by phone or in person.",
    label: "Report a concern",
    href: "/public/report-concern",
  },
  related: ["signs-of-child-abuse", "safeguarding-policies-for-day-cares", "body-safety"],
  sources: [
    {
      label: "Protection of Children Act, Cap. 46:06 (Act No. 17 of 2009), Laws of Guyana, revised edition L.R.O. 1/2012, sections 6 and 7",
      href: "https://mola.gov.gy/public/laws/Volume%209%20Cap.%2036.02%20-%2046.071696827848.pdf",
    },
    { label: "Childcare and Protection Agency: reporting obligations (Report a concern)" },
  ],
};
