import type { Article } from "./types";

export const article: Article = {
  slug: "positive-discipline",
  title: "Positive discipline: guiding behaviour without harm",
  summary: "Why hitting does not work, and practical ways to guide your child's behaviour at each age.",
  category: "Parenting",
  audience: ["Parents and carers"],
  topics: ["parenting"],
  readMinutes: 3,
  inShort: [
    "The WHO finds that physical punishment has no positive outcomes and is linked to more aggression and poorer mental health.",
    "Praise good behaviour, give clear instructions and keep routines. You will need to punish less.",
    "Warn once, explain the consequence, then follow through calmly.",
    "When you feel angry, pause before you act. Ask for help if you are struggling.",
  ],
  sections: [
    {
      id: "why-not-hitting",
      heading: "Why hitting and shouting do not work",
      blocks: [
        {
          kind: "p",
          text: "Around 1.2 billion children worldwide are physically punished at home each year. The World Health Organization reviewed the evidence and found it has no positive outcomes.",
        },
        {
          kind: "list",
          items: [
            "It is linked to anxiety, depression and self-harm.",
            "Children who are hit become more aggressive, not less.",
            "It is linked to poorer school results and to violence in adult life.",
            "Even a light smack carries a risk of escalating into more serious harm.",
            "It may stop the behaviour for a moment, but it damages the child's trust in you.",
          ],
        },
      ],
    },
    {
      id: "everyday-basics",
      heading: "The everyday basics",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Spend at least 5 minutes a day giving your child your full attention, doing something they choose.",
            "Praise good behaviour as soon as you see it, and say what they did: \"Thank you for putting your shoes away.\"",
            "Say what to do, not only what not to do: \"Please walk inside\" rather than \"Don't run.\"",
            "Keep expectations realistic for your child's age.",
            "Keep regular times for meals, sleep and play. Children behave better when they know what comes next.",
            "Make sure every adult who cares for your child uses the same rules.",
          ],
        },
      ],
    },
    {
      id: "by-age",
      heading: "Age by age",
      blocks: [
        {
          kind: "list",
          items: [
            "Toddlers (1 to 2): distract and redirect. Move them to another toy or room before trouble starts. Offer simple choices: \"The red cup or the blue cup?\" Comfort them through tantrums and talk once they are calm.",
            "Preschool (3 to 5): give one calm warning as a statement, not a question. If they hit, do something dangerous or ignore the warning, use a short time-out in a safe, quiet spot. Afterwards, remind them of what you expect and praise the next good thing they do.",
            "School age (6 and over): agree the house rules and the consequences together. Use consequences that fit the behaviour and that you can carry out.",
          ],
        },
      ],
    },
    {
      id: "consequences",
      heading: "Using consequences",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Warn", text: "Tell your child what will happen if the behaviour continues. This gives them a chance to stop." },
            { title: "Follow through calmly", text: "If the behaviour continues, carry out the consequence without shouting." },
            { title: "Keep it short and realistic", text: "Losing the TV for one evening works better than a week. You are more likely to stick to it." },
            { title: "Praise the change", text: "When your child stops or does the right thing, notice it and say so." },
          ],
        },
      ],
    },
    {
      id: "managing-your-stress",
      heading: "Managing your own stress",
      blocks: [
        {
          kind: "list",
          items: [
            "When you feel angry, pause. Take five slow, deep breaths before you respond.",
            "If your child is safe, step away for a few minutes.",
            "Do not discipline while you or your child are still angry.",
            "Make some time for yourself, even a short walk or a chat with a friend.",
            "Every parent gets it wrong sometimes. What matters is trying again.",
          ],
        },
        {
          kind: "callout",
          tone: "info",
          title: "Getting support",
          text: "Promoting parenting education is one of the CPA's legal functions. Contact the CPA to ask what support is available in your region. If you are worried you might hurt your child, call the 24-hour hotline 914 now.",
        },
      ],
    },
  ],
  action: {
    title: "Ask about parenting support",
    text: "Contact the CPA for advice and support near you.",
    label: "Contact the CPA",
    href: "/contact",
  },
  related: ["settling-into-day-care", "body-safety", "signs-of-child-abuse"],
  sources: [
    {
      label: "World Health Organization: Corporal punishment and health (fact sheet)",
      href: "https://www.who.int/news-room/fact-sheets/detail/corporal-punishment-and-health",
    },
    {
      label: "UNICEF: How to discipline your child the smart and healthy way",
      href: "https://www.unicef.org/parenting/child-care/how-discipline-your-child-smart-and-healthy-way",
    },
    {
      label: "US Centers for Disease Control and Prevention: How to use time-out",
      href: "https://www.cdc.gov/parenting-toddlers/responding-to-behavior/time-out.html",
    },
    {
      label: "Childcare and Protection Agency Act 2009 (Guyana), section 5",
      href: "https://mhsss.gov.gy/wp-content/uploads/2023/08/Childcare-and-Protection-Agency-Act-2009.pdf",
    },
  ],
};
