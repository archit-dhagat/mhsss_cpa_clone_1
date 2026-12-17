import type { Article } from "./types";

/*
 * Facts here match the service pages (src/lib/services.ts) and the adoption
 * page comparison. The adoption stages come from the CPA's 2025 application
 * form and are still to be confirmed by the CPA; no ages, fees or timelines
 * are stated because none are confirmed.
 */
export const article: Article = {
  slug: "adoption-or-foster-care",
  title: "Adoption or foster care: which is right for your family?",
  summary: "How adoption and foster care differ, and the questions to ask yourselves before you apply.",
  category: "Adoption and foster care",
  audience: ["Families"],
  topics: ["adoption", "foster"],
  readMinutes: 5,
  photo: "seatedTogether",
  inShort: [
    "Adoption is permanent. A court order makes you the child's legal parent.",
    "Foster care is temporary. The child stays in the care of the State, through the CPA, while you look after them.",
    "Foster carers usually support contact with the child's birth family, and the aim is often for the child to go home.",
    "Both start with an application to the CPA and an assessment of you and your home.",
  ],
  sections: [
    {
      id: "the-difference",
      heading: "The difference at a glance",
      blocks: [
        {
          kind: "compare",
          columns: ["Adoption", "Foster care"],
          rows: [
            { label: "How long", values: ["Permanent", "Temporary, until the child can return home or another plan is made"] },
            {
              label: "Legal parent",
              values: [
                "You become the child's legal parent through a court adoption order",
                "The child remains in the care of the State through the CPA",
              ],
            },
            {
              label: "Birth family",
              values: ["Legal ties with the birth parents end", "Contact with the birth family often continues"],
            },
            {
              label: "The CPA's role",
              values: [
                "Assesses you and prepares your case for the Adoption Board and the court",
                "Assesses and approves you, then stays involved while a child is in your care",
              ],
            },
            {
              label: "Decisions about the child",
              values: ["You make them, as any parent does", "Made with the CPA, which keeps responsibility for the child"],
            },
            { label: "Ends with", values: ["An adoption order from the court", "The child returning home, or another plan for their care"] },
          ],
        },
      ],
    },
    {
      id: "adoption",
      heading: "What adoption means",
      blocks: [
        {
          kind: "p",
          text: "Adoption gives a child a permanent family. In Guyana it is governed by the Adoption of Children Act 2009. The High Court makes the adoption order, after the CPA has assessed you and the Adoption Board has considered your case.",
        },
        {
          kind: "p",
          text: "Once the order is made, the child is legally yours, for life. You take on every right and responsibility of a parent, and the birth parents' legal rights end.",
        },
        {
          kind: "callout",
          tone: "warning",
          title: "No payment",
          text: "No one may pay, or accept, money or any reward for an adoption. Each applicant declares this on the CPA's application form.",
        },
      ],
    },
    {
      id: "foster-care",
      heading: "What foster care means",
      blocks: [
        {
          kind: "p",
          text: "Foster carers look after a child in their own home while the child cannot live with their family. The child stays in the care of the State, through the CPA.",
        },
        {
          kind: "p",
          text: "A placement may last days, months or longer. The CPA stays involved throughout: it visits, reviews how the child is doing and makes the main decisions about the child's future.",
        },
        {
          kind: "p",
          text: "Many children in foster care keep in touch with their parents, brothers and sisters. Helping that contact go well is part of the role.",
        },
      ],
    },
    {
      id: "questions-to-ask",
      heading: "Questions to ask yourselves",
      blocks: [
        { kind: "p", text: "Talk these through as a household before you apply. There are no right answers, only honest ones." },
        {
          kind: "checklist",
          items: [
            "Are we looking for a child to join our family for life, or to help a child through a difficult time?",
            "Could we care for a child and then say goodbye when they return home?",
            "Could we support a child's contact with parents who may have hurt or neglected them?",
            "Are we ready for a child who may have lived through loss, abuse or neglect, and may show it in their behaviour?",
            "Do we have the time, space and income for another child, now and in the years ahead?",
            "How do our own children, and others living with us, feel about it?",
            "Are we willing to have our home, health, history and relationships assessed by the CPA?",
            "Can we work closely with CPA officers, and follow their decisions about the child?",
          ],
        },
        {
          kind: "callout",
          tone: "info",
          text: "Not sure yet? Many families start with foster care. Others know from the start that they want to adopt. The CPA can talk it through with you before you apply.",
        },
      ],
    },
    {
      id: "next-steps",
      heading: "Next steps",
      blocks: [
        {
          kind: "steps",
          items: [
            { title: "Read about each service", text: "See who can apply, what you need and how each process works." },
            { title: "Talk to the CPA", text: "Visit or call the CPA head office or your regional office with your questions." },
            { title: "Apply", text: "Apply online or at a CPA office. You can apply alone, or jointly with your spouse or partner." },
            { title: "Assessment", text: "A CPA officer assesses you and your home. For adoption, the Adoption Board and then the court consider your case." },
          ],
        },
      ],
    },
  ],
  action: {
    title: "Ready to find out more?",
    text: "Eligibility, documents and how to apply.",
    label: "Adopt a child",
    href: "/services/adoption",
  },
  related: ["signs-of-child-abuse", "settling-into-day-care", "duty-to-report"],
  sources: [
    { label: "Adoption of Children Act 2009 (Act No. 18 of 2009), Guyana" },
    {
      label: "Childcare and Protection Agency: application for adoption and medical certificate (Forms A and B), 2025",
      href: "https://mhsss.gov.gy/wp-content/uploads/2025/10/Revised-Application-form.pdf",
    },
    {
      label: "Childcare and Protection Agency Act 2009",
      href: "https://mhsss.gov.gy/wp-content/uploads/2023/08/Childcare-and-Protection-Agency-Act-2009.pdf",
    },
  ],
};
