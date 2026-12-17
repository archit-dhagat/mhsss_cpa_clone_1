import type { Article } from "./types";

export const article: Article = {
  slug: "working-with-parents",
  title: "Working well with parents",
  summary: "How to set clear expectations at enrolment, keep parents informed, handle complaints fairly and know when a concern must go to the CPA instead.",
  category: "For day care centres",
  audience: ["Day care centres"],
  topics: ["provider"],
  readMinutes: 3,
  inShort: [
    "Collect full child and contact details at enrolment, and give parents your policies in writing.",
    "Tell parents about any accident, injury or medicine the same day, and keep a signed record.",
    "Have a written complaints procedure, and record every complaint and its outcome.",
    "If you suspect a child is being harmed at home, report it to the CPA before you raise it with the family.",
  ],
  sections: [
    {
      id: "enrolment",
      heading: "At enrolment",
      blocks: [
        {
          kind: "p",
          text: "Record for each child:",
        },
        {
          kind: "checklist",
          items: [
            "Full name and date of birth.",
            "Name and address of each parent, and anyone else with legal responsibility for the child.",
            "Who the child normally lives with, and any court orders about contact.",
            "At least two emergency contact numbers, more if possible.",
            "Every adult allowed to collect the child, signed by the parent.",
            "Allergies, health conditions, medicines and the child's doctor.",
          ],
        },
        {
          kind: "p",
          text: "Give parents, in writing:",
        },
        {
          kind: "checklist",
          items: [
            "Opening hours, fees and what happens if a child is collected late or not at all.",
            "The daily routine, and the food and drinks you provide.",
            "The name of the staff member who will mainly care for their child.",
            "Your policies, including child protection, behaviour, illness and medicines, and complaints.",
            "A phone number for emergencies.",
          ],
        },
      ],
    },
    {
      id: "daily-communication",
      heading: "Daily communication and settling in",
      blocks: [
        {
          kind: "list",
          items: [
            "Use drop-off to ask how the child slept, ate and is feeling.",
            "At pick-up, tell parents about meals, naps, nappies or toileting, and anything that went well or badly.",
            "For babies, keep a short written daily sheet.",
            "Give each family one main contact person in the centre.",
            "Agree how you will message parents, and do not share other families' details in group chats.",
          ],
        },
        {
          kind: "p",
          text: "When a child starts:",
        },
        {
          kind: "list",
          items: [
            "Invite the parent and child to visit before the start date.",
            "Agree a gradual start: short visits with the parent, then short separations, then full days.",
            "Ask parents how their child is comforted and what words they use for the toilet.",
            "Encourage short, consistent goodbyes. Tell parents how long the crying lasted after they left.",
          ],
        },
      ],
    },
    {
      id: "incidents-and-injuries",
      heading: "Accidents, injuries and medicines",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Record it", text: "Write down what happened, when, who saw it, and any first aid given." },
            { title: "Tell the parent the same day", text: "Call straight away for anything serious, including head injuries. Explain the rest at pick-up." },
            { title: "Get it signed", text: "Ask the parent to sign the record, and keep it on file." },
            { title: "Look for patterns", text: "Review the records each month. Repeated accidents in one place or at one time of day need action." },
          ],
        },
        {
          kind: "p",
          text: "Do the same for medicines: give them only with written permission, record each dose, and tell the parent the same day.",
        },
      ],
    },
    {
      id: "complaints",
      heading: "Handling complaints fairly",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Have a written complaints procedure and give it to every family.",
            "Say how quickly you will reply, and keep to it.",
            "Listen in private, away from children and other parents.",
            "Look into the facts before you decide, including talking to staff involved.",
            "Reply in writing with what you found and what you will change.",
            "Keep a record of every complaint and its outcome.",
            "Tell parents they can also contact the CPA at info@ccpa.gov.gy if they are not satisfied.",
          ],
        },
      ],
    },
    {
      id: "confidentiality",
      heading: "Confidentiality",
      blocks: [
        {
          kind: "list",
          items: [
            "Have a private place to talk with parents.",
            "Share information about a child only with staff who need it.",
            "Never discuss one family with another family.",
            "Keep children's records locked away or password protected.",
            "Confidentiality never stops you reporting a concern about a child's safety.",
          ],
        },
      ],
    },
    {
      id: "when-to-report",
      heading: "When to report instead of discussing",
      blocks: [
        {
          kind: "p",
          text: "Most worries, like a child seeming tired, can be raised with the parent. Some must go to the CPA first.",
        },
        {
          kind: "callout",
          tone: "warning",
          title: "Report first if you suspect abuse or neglect",
          text: "If a child has unexplained injuries, says someone hurt or touched them, or you suspect neglect or abuse at home, do not challenge the parent. It could put the child at risk or give someone time to hide what happened. Call the CPA on 227-0979 or 914 and follow its advice on what to tell the family. If a child is in immediate danger, call the police on 911.",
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
  related: ["safeguarding-policies-for-day-cares", "duty-to-report", "settling-into-day-care"],
  sources: [
    {
      label: "Early years foundation stage statutory framework (England, 2026), section 3: used as a model of good practice",
      href: "https://www.gov.uk/government/publications/early-years-foundation-stage-framework--2",
    },
    {
      label: "Kaieteur News (2012): Failure to report child abuse is an offence, says CPA",
      href: "https://kaieteurnewsonline.com/2012/09/27/child-protection-week-failure-to-report-child-abuse-is-an-offence-cpa-director/",
    },
    {
      label: "American Academy of Pediatrics (HealthyChildren.org): How to ease your child's separation anxiety",
      href: "https://www.healthychildren.org/English/ages-stages/toddler/Pages/Soothing-Your-Childs-Separation-Anxiety.aspx",
    },
  ],
};
