import type { Article } from "./types";

export const article: Article = {
  slug: "body-safety",
  title: "Talking to your child about body safety",
  summary: "Simple, age-appropriate ways to teach your child that their body belongs to them and that they can always tell you.",
  category: "Child protection",
  audience: ["Parents and carers"],
  topics: ["parenting", "report"],
  readMinutes: 4,
  inShort: [
    "Use the correct names for all body parts, including the private parts.",
    "Teach a simple rule: nobody should see or touch the parts covered by underwear, except to keep them clean or healthy.",
    "Surprises are fine. Secrets that make a child feel worried are not, and they can always be told.",
    "If your child tells you something, stay calm, believe them and report it.",
  ],
  sections: [
    {
      id: "start-early",
      heading: "Start early and use real words",
      blocks: [
        {
          kind: "p",
          text: "Start as soon as your child is learning the names of body parts. Good moments are bath time, dressing and visits to the doctor. Short, calm talks work better than one big talk.",
        },
        {
          kind: "list",
          items: [
            "Teach the correct names for all body parts, including penis, vagina, bottom and breasts.",
            "Pet names can make these parts seem shameful or secret. They also make it harder for a child to explain what happened.",
            "Answer questions truthfully, in words that suit your child's age.",
            "Repeat the lessons often: before starting day care, school, sports or a stay with relatives.",
          ],
        },
      ],
    },
    {
      id: "the-underwear-rule",
      heading: "A simple rule: PANTS",
      blocks: [
        {
          kind: "p",
          text: "The NSPCC's \"Underwear Rule\" gives children five easy points to remember:",
        },
        {
          kind: "steps",
          items: [
            { title: "Privates are private", text: "Anything covered by underwear is private. Nobody should ask to see or touch it. A doctor or nurse may need to, but they should explain why and ask first." },
            { title: "Always remember your body belongs to you", text: "Nobody has the right to make your child do anything with their body that makes them feel uncomfortable." },
            { title: "No means no", text: "Your child can say no, even to a family member or someone they love." },
            { title: "Talk about secrets that upset you", text: "Your child should tell a trusted adult about anything that worries them." },
            { title: "Speak up, someone can help", text: "Whatever the problem, it is not your child's fault and they will not get into trouble for telling." },
          ],
        },
        {
          kind: "p",
          text: "Explain that most touches are fine: hugs they want, help with bathing, a check-up. A touch is not OK if it hurts, makes them uncomfortable, or involves their private parts without a good reason.",
        },
      ],
    },
    {
      id: "secrets-and-surprises",
      heading: "Secrets and surprises",
      blocks: [
        {
          kind: "compare",
          columns: ["Surprise", "Secret"],
          rows: [
            { label: "How it feels", values: ["Happy and exciting", "Worried, scared or uncomfortable"] },
            { label: "How long", values: ["Short. Everyone finds out soon, like a birthday present", "No end date. It is meant to be kept"] },
            { label: "Who it leaves out", values: ["Nobody for long", "Adults who could help"] },
            { label: "Can it be told?", values: ["Yes, after the surprise", "Yes, always, to a trusted adult"] },
          ],
        },
        {
          kind: "p",
          text: "Make it a family rule that there are no secrets about touching or bodies. Abusers often tell children to keep a secret.",
        },
      ],
    },
    {
      id: "trusted-adults-and-consent",
      heading: "Trusted adults and everyday consent",
      blocks: [
        {
          kind: "list",
          items: [
            "Help your child name three or more adults they can tell, inside and outside the family, such as a parent, an aunt and a teacher.",
            "Explain that people who hurt children are often people the child knows, not only strangers.",
            "Do not make your child hug or kiss relatives. Offer a wave or a high-five instead.",
            "Ask before you tickle or hug, and stop when your child says stop. This shows that \"no\" is respected.",
            "Teach your child to ask before touching other people too.",
          ],
        },
      ],
    },
    {
      id: "if-your-child-tells-you",
      heading: "If your child tells you something",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Stay calm and listen", text: "Your reaction decides whether your child keeps talking. Let them tell it in their own words." },
            { title: "Believe them", text: "Say \"I believe you\" and \"You did the right thing telling me.\"" },
            { title: "Do not question them closely", text: "Do not push for details or ask leading questions. Trained staff will talk to your child later." },
            { title: "Tell them it is not their fault", text: "Tell them they are not in trouble and that you will help keep them safe." },
            { title: "Write it down", text: "Note what your child said, in their words, with the date and time. Keep any messages or photos as evidence." },
            { title: "Report it", text: "Call the CPA on 227-0979 or the 24-hour hotline 914, or report online. You do not need proof." },
          ],
        },
        {
          kind: "callout",
          tone: "warning",
          title: "If your child is in danger now",
          text: "Call the police on 911. Keep your child away from the person they named.",
        },
      ],
    },
  ],
  action: {
    title: "Report a concern",
    text: "Tell the CPA if you think a child is being harmed. You can stay anonymous.",
    label: "Report a concern",
    href: "/public/report-concern",
  },
  related: ["signs-of-child-abuse", "duty-to-report", "keeping-children-safe-online"],
  sources: [
    {
      label: "NSPCC: The Underwear Rule (PANTS), parents' guide",
      href: "https://www.icmec.org/wp-content/uploads/2015/10/Underwear-Rule-for-adults_NSPCC.pdf",
    },
    {
      label: "American Academy of Pediatrics: 10 tips for parents to teach children about body safety and boundaries",
      href: "https://aap.org/en/news-room/news-releases/health--safety-tips/10-tips-for-parents-to-teach-children-about-body-safety-and-boundaries",
    },
    {
      label: "Clark County Children's Justice Center: Families don't keep secrets",
      href: "https://clark.wa.gov/childrens-justice-center/families-dont-keep-secrets",
    },
    {
      label: "UNICEF Thailand: Be careful of who you trust online",
      href: "https://www.unicef.org/thailand/onlinesafety",
    },
    {
      label: "Kaieteur News (2012): Failure to report child abuse is an offence, says CPA",
      href: "https://kaieteurnewsonline.com/2012/09/27/child-protection-week-failure-to-report-child-abuse-is-an-offence-cpa-director/",
    },
  ],
};
