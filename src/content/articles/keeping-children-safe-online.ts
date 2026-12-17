import type { Article } from "./types";

export const article: Article = {
  slug: "keeping-children-safe-online",
  title: "Keeping children safe online",
  summary: "Screen time for young children, safer settings, sharing photos, grooming warning signs and what to do if something goes wrong.",
  category: "Parenting",
  audience: ["Parents and carers"],
  topics: ["parenting", "report"],
  readMinutes: 3,
  inShort: [
    "The WHO advises no sedentary screen time for children under 2, and no more than 1 hour a day for 2 to 4 year olds.",
    "Keep devices in shared rooms and set them up for your child before handing them over.",
    "Groomers flatter, give gifts, move chats to private apps and ask children to keep secrets.",
    "If something happens, keep the evidence, do not blame your child, and report it.",
  ],
  sections: [
    {
      id: "screen-time",
      heading: "Screen time for children under 5",
      blocks: [
        {
          kind: "p",
          text: "The World Health Organization's 2019 guidance on sedentary screen time, such as watching TV or videos or playing on a phone:",
        },
        {
          kind: "list",
          items: [
            "Under 1 year: none.",
            "1 year: none.",
            "2 years: no more than 1 hour a day. Less is better.",
            "3 to 4 years: no more than 1 hour a day. Less is better.",
          ],
        },
        {
          kind: "p",
          text: "When young children sit still, the WHO recommends reading and storytelling with an adult instead. Active play and enough sleep matter more than any app.",
        },
      ],
    },
    {
      id: "devices-and-settings",
      heading: "Set up devices before your child uses them",
      blocks: [
        {
          kind: "checklist",
          items: [
            "Keep phones, tablets and computers in shared rooms, not bedrooms.",
            "Turn on parental controls on the device, the app store and YouTube.",
            "Make a child profile or a separate account on shared phones, so your child cannot see your messages, photos or banking apps.",
            "Choose apps and games yourself, and check their age ratings.",
            "Turn off location sharing and chat with strangers in games and apps.",
            "Agree family rules: when screens are allowed, for how long, and that your child tells you if anything online upsets them.",
          ],
        },
      ],
    },
    {
      id: "sharing-photos",
      heading: "Sharing photos of your child",
      blocks: [
        {
          kind: "p",
          text: "Anything you post can be copied, saved and shared by people you do not know. Think before posting.",
        },
        {
          kind: "list",
          items: [
            "Do not post photos of your child undressed, in the bath or in swimwear.",
            "Do not show their full name, school or day care uniform, home, or where they are right now.",
            "Set your social media accounts to private and check who is on your friends list.",
            "Ask relatives not to post photos of your child without asking you.",
          ],
        },
      ],
    },
    {
      id: "grooming-signs",
      heading: "Warning signs of grooming",
      blocks: [
        {
          kind: "p",
          text: "Grooming is when someone builds a child's trust in order to abuse them. Online, it often follows a pattern.",
        },
        {
          kind: "list",
          items: [
            "Lots of flattery from someone your child does not know well.",
            "Questions about family, home, or when the child is alone.",
            "Gifts, money, game credits or promises of jobs or modelling.",
            "Pressure to move to a private chat app.",
            "Asking the child to keep the chat secret.",
            "Talk that moves towards bodies or sex, or requests for photos or videos.",
          ],
        },
        {
          kind: "p",
          text: "Signs in your child can include secrecy about their phone, using it much more, becoming withdrawn, sad or angry, or not wanting to go to school.",
        },
      ],
    },
    {
      id: "if-something-happens",
      heading: "If something happens",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Stop the contact", text: "Do not reply to the person. Block them after you have saved the evidence." },
            { title: "Keep the evidence", text: "Take screenshots of messages, profile names, links and dates. Do not delete the account or the chats." },
            { title: "Support your child", text: "Listen without blaming them. Tell them it is not their fault and that you are glad they told you. Do not punish them for telling you." },
            { title: "Report it", text: "Call the CPA on 227-0979 or the 24-hour hotline 914. If your child is in danger, or someone is threatening them, call the police on 911." },
            { title: "Get images removed", text: "If sexual images of a child under 18 are online, the free Take It Down service (takeitdown.ncmec.org) can help remove them." },
          ],
        },
        {
          kind: "callout",
          tone: "warning",
          title: "Do not forward the images",
          text: "Never send sexual images of a child to anyone, even to show the problem. Tell the police or the CPA where they are and let them collect them.",
        },
      ],
    },
  ],
  action: {
    title: "Report a concern",
    text: "Tell the CPA if a child is being contacted or harmed online.",
    label: "Report a concern",
    href: "/public/report-concern",
  },
  related: ["body-safety", "signs-of-child-abuse", "positive-discipline"],
  sources: [
    {
      label: "World Health Organization (2019): To grow up healthy, children need to sit less and play more",
      href: "https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more",
    },
    {
      label: "UNICEF Thailand: Be careful of who you trust online",
      href: "https://www.unicef.org/thailand/onlinesafety",
    },
    {
      label: "American Academy of Pediatrics: 10 tips for parents to teach children about body safety and boundaries",
      href: "https://aap.org/en/news-room/news-releases/health--safety-tips/10-tips-for-parents-to-teach-children-about-body-safety-and-boundaries",
    },
  ],
};
