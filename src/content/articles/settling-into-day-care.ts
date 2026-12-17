import type { Article } from "./types";

export const article: Article = {
  slug: "settling-into-day-care",
  title: "Settling your child into day care",
  summary: "How to prepare, start gradually and say goodbye so your child settles well.",
  category: "Parenting",
  audience: ["Parents and carers"],
  topics: ["parenting", "search"],
  readMinutes: 3,
  inShort: [
    "Visit the centre with your child before the first full day, and practise short separations.",
    "Start with short days and build up over the first week or two.",
    "Keep goodbyes short, the same every day, and never sneak away.",
    "Crying at drop-off is normal. Fear of one person, injuries or worrying words are not.",
  ],
  sections: [
    {
      id: "before-you-start",
      heading: "Before the first day",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Visit the centre together at least once while other children are there.",
            "Meet the carer who will look after your child most of the time.",
            "Ask about the daily routine: meals, naps, play, outdoor time and pick-up times.",
            "Tell staff how your child sleeps, eats and is comforted, and the words they use for the toilet.",
            "Give written details of allergies, health conditions and any medicines.",
            "Give the names of every adult allowed to collect your child.",
            "Practise short separations first, for example an hour with a grandparent or neighbour.",
          ],
        },
        {
          kind: "p",
          text: "Check that the centre is licensed before you enrol. You can look it up in the CPA directory.",
        },
      ],
    },
    {
      id: "first-week",
      heading: "A gradual first week",
      blocks: [
        {
          kind: "p",
          text: "Ask the centre if you can build up the time slowly. Most centres will agree a plan with you.",
        },
        {
          kind: "steps",
          items: [
            { title: "Stay together", text: "Spend an hour or two in the room with your child. Let the carer do the feeding or play while you watch." },
            { title: "Leave for a short time", text: "Say goodbye and leave for 30 to 60 minutes. Come back when you said you would." },
            { title: "Try half a day", text: "Leave your child for a morning, including a meal or a nap if they will have one there." },
            { title: "Build to full days", text: "Move to full days when your child eats, plays and lets staff comfort them." },
          ],
        },
      ],
    },
    {
      id: "what-to-pack",
      heading: "What to pack",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Two full sets of spare clothes, labelled with your child's name.",
            "Nappies, wipes and cream, if your child uses them.",
            "A labelled water bottle or cup.",
            "A comfort item from home, such as a small blanket or toy.",
            "A sun hat for outdoor play.",
            "Medicines only with the centre's medicine form, signed and dated.",
          ],
        },
      ],
    },
    {
      id: "goodbyes",
      heading: "Saying goodbye",
      blocks: [
        {
          kind: "list",
          items: [
            "Use the same short ritual every day, such as a hug, a wave at the window and \"see you after nap time\".",
            "Say goodbye and leave, even if your child cries. Long goodbyes make it harder.",
            "Never slip away without saying goodbye. It teaches your child that you might vanish at any time.",
            "Once you have left, do not come back into the room unless you are taking your child home.",
            "Explain when you will return in terms your child knows, such as \"after lunch\" or \"after nap\".",
            "Collect your child when you said you would. Keeping that promise builds trust.",
          ],
        },
        {
          kind: "p",
          text: "Ask staff to tell you how long your child cried after you left and how the rest of the day went. If the crying gets shorter each week, your child is settling.",
        },
      ],
    },
    {
      id: "by-age",
      heading: "What to expect at each age",
      blocks: [
        {
          kind: "list",
          items: [
            "Babies: some show separation anxiety from 4 to 5 months, and most are more clearly upset around 9 months. Hunger, tiredness or illness make goodbyes harder.",
            "Toddlers: many start to protest loudly at around 15 to 18 months, even if they settled easily as babies.",
            "Preschoolers: from about age 3, children know their tears affect you and may test you. Stay calm and keep the same routine.",
          ],
        },
      ],
    },
    {
      id: "when-to-be-concerned",
      heading: "When to be concerned",
      blocks: [
        {
          kind: "p",
          text: "Separation anxiety rarely continues every day after the preschool years. If your child still cannot settle after several weeks, talk to the centre and to your child's doctor.",
        },
        {
          kind: "callout",
          tone: "warning",
          title: "Some signs are not normal settling",
          text: "Act if your child has injuries nobody can explain, becomes afraid of one particular person, or says something about being hurt or touched. Do not wait. Report it to the CPA on 227-0979 or the 24-hour hotline 914. If a child is in immediate danger, call the police on 911.",
        },
      ],
    },
  ],
  action: {
    title: "Find a licensed day care",
    text: "Search the CPA directory of licensed centres near you.",
    label: "Search centres",
    href: "/search",
  },
  related: ["safe-day-care-checklist", "positive-discipline", "body-safety"],
  sources: [
    {
      label: "American Academy of Pediatrics (HealthyChildren.org): How to ease your child's separation anxiety",
      href: "https://www.healthychildren.org/English/ages-stages/toddler/Pages/Soothing-Your-Childs-Separation-Anxiety.aspx",
    },
  ],
};
