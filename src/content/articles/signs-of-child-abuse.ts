import type { Article } from "./types";

/*
 * Types of abuse follow the WHO definition of child maltreatment. The legal
 * points are from the Protection of Children Act (Cap. 46:06, sections 6 and
 * 7). Contacts are the ones the CPA supplied (SITE_CONTENT.contact).
 */
export const article: Article = {
  slug: "signs-of-child-abuse",
  title: "Recognising signs of child abuse and neglect",
  summary: "The four kinds of abuse, the signs to look for, and what to do if a child tells you something.",
  category: "Child protection",
  audience: ["Everyone"],
  topics: ["report", "parenting"],
  readMinutes: 6,
  inShort: [
    "Abuse can be physical, sexual or emotional, or it can be neglect. Most children are harmed by someone they know.",
    "One sign alone rarely proves abuse. Look for patterns and changes, and trust your concern.",
    "If a child tells you, listen, stay calm and believe them. Do not promise to keep it secret.",
    "Report it. You do not need proof. Call 914 at any time, or 911 if a child is in danger now.",
  ],
  sections: [
    {
      id: "types-of-abuse",
      heading: "The four kinds of abuse",
      blocks: [
        {
          kind: "steps",
          items: [
            {
              title: "Physical abuse",
              text: "Hurting a child on purpose: hitting, shaking, kicking, burning, choking or throwing them.",
            },
            {
              title: "Sexual abuse",
              text: "Involving a child in any sexual activity, with or without touching. This includes showing a child sexual images, and grooming a child in person or online.",
            },
            {
              title: "Emotional abuse",
              text: "Repeatedly threatening, shaming, rejecting or frightening a child, or exposing them to violence at home.",
            },
            {
              title: "Neglect",
              text: "Failing to meet a child's basic needs: food, shelter, clothing, hygiene, medical care, schooling or safe supervision.",
            },
          ],
        },
        {
          kind: "p",
          text: "A child can suffer more than one kind at the same time. Abuse happens in every community and at every income level.",
        },
      ],
    },
    {
      id: "signs-in-the-body",
      heading: "Signs on the body",
      blocks: [
        {
          kind: "list",
          items: [
            "Bruises, burns, bites or marks with no clear explanation, or an explanation that does not fit the injury.",
            "Injuries in places children rarely hurt by accident: the face, ears, neck, back, upper arms or thighs.",
            "Marks in the shape of a hand, belt, cord or other object.",
            "Pain, bleeding, itching or injury in the genital area, or a sexually transmitted infection.",
            "Pregnancy in a young girl.",
            "Often hungry, dirty or dressed wrongly for the weather.",
            "Untreated illness, injuries or dental problems.",
            "Weight loss, or not growing as expected.",
          ],
        },
      ],
    },
    {
      id: "signs-in-behaviour",
      heading: "Signs in behaviour",
      blocks: [
        {
          kind: "list",
          items: [
            "Sudden changes: becoming withdrawn, anxious, angry or clingy.",
            "Fear of a particular person, or of going home.",
            "Sexual knowledge or behaviour that is not normal for the child's age.",
            "Going back to younger behaviour, such as bed-wetting or thumb-sucking.",
            "Trouble sleeping, nightmares, or changes in eating.",
            "Missing school often, or falling behind.",
            "Self-harm, running away or using alcohol or drugs.",
            "New gifts, money or a phone the child cannot explain.",
            "Being left alone, or in charge of younger children, for long periods.",
          ],
        },
        {
          kind: "callout",
          tone: "info",
          text: "Many of these signs can have other causes. You do not have to be sure. If something worries you, report it and let trained officers find out.",
        },
      ],
    },
    {
      id: "if-a-child-tells-you",
      heading: "If a child tells you",
      blocks: [
        { kind: "p", text: "It takes courage for a child to speak. How you respond matters." },
        {
          kind: "steps",
          items: [
            { title: "Listen", text: "Give the child your full attention. Let them say it in their own words, at their own pace." },
            { title: "Stay calm", text: "Do not show shock or anger. The child may stop talking if they think they have upset you." },
            {
              title: "Believe them",
              text: "Tell them they did the right thing by telling you, and that it is not their fault.",
            },
            {
              title: "Do not promise secrecy",
              text: "Explain that you need to tell people whose job is to keep them safe.",
            },
            {
              title: "Do not investigate",
              text: "Do not question the child in detail, examine them, or confront the person they name. Leave that to the CPA and the police.",
            },
            {
              title: "Write it down",
              text: "As soon as you can, note what the child said, in their exact words, with the date and time and what you saw.",
            },
            { title: "Report it", text: "Report the same day. Do not wait until you are sure." },
          ],
        },
      ],
    },
    {
      id: "where-to-report",
      heading: "Where to report",
      blocks: [
        {
          kind: "list",
          items: [
            "Child in danger now: call the police on 911.",
            "MHSSS 24/7 hotline: 914, free from anywhere in Guyana. You can stay anonymous.",
            "CPA after-hours hotline: 227-0979.",
            "Online: use Report a concern on this portal.",
            "In person: the CPA head office at 357 Lamaha & East Streets, Georgetown, any CPA regional office or any police station.",
          ],
        },
        {
          kind: "p",
          text: "Under the Protection of Children Act, anyone who knows that a child is, or may be, in need of protection must report it straight away to the CPA, a probation officer or the police.",
        },
      ],
    },
  ],
  action: {
    title: "Worried about a child?",
    text: "You don't need proof, and you can stay anonymous.",
    label: "Report a concern",
    href: "/public/report-concern",
  },
  related: ["duty-to-report", "body-safety", "keeping-children-safe-online"],
  sources: [
    {
      label: "Protection of Children Act, Cap. 46:06 (Act No. 17 of 2009), Laws of Guyana, sections 6 and 7",
      href: "https://mola.gov.gy/public/laws/Volume%209%20Cap.%2036.02%20-%2046.071696827848.pdf",
    },
    { label: "World Health Organization: Child maltreatment, fact sheet", href: "https://www.who.int/news-room/fact-sheets/detail/child-maltreatment" },
    { label: "UNICEF: Violence against children", href: "https://www.unicef.org/protection/violence-against-children" },
  ],
};
