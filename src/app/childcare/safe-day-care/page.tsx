import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  Check,
  Flag,
  HeartPulse,
  MessagesSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { agencyPageTitle } from "@/components/brand/brand";
import { TINT } from "@/components/landing/IconCard";
import { PageIntro } from "@/components/landing/PageIntro";
import { PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_TITLE, ICON, ICON_TILE, SECTION } from "@/components/landing/Section";
import { PrintBrochure } from "./PrintBrochure";
import { PrintChecklistButton } from "./PrintChecklistButton";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("What to look for in a safe day care") } };

/*
 * General good-practice guidance for parents visiting a centre. Nothing here
 * is an official CPA figure or standard: no ratios, fees or legal limits.
 */

const INTRO_LINE = "A short checklist to use when you visit a centre.";
const NOTE = <>General guidance. The CPA&rsquo;s Minimum Standards set the official requirements.</>;

const LINK = "font-medium text-brand-700 underline underline-offset-4 hover:no-underline";

type Group = {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: "green" | "orange";
  items: ReactNode[];
};

const GROUPS: Group[] = [
  {
    id: "licensed",
    title: "Licensed and registered",
    icon: BadgeCheck,
    tint: "green",
    items: [
      "The CPA licence is on display and in date.",
      <>
        The centre is listed in{" "}
        <Link href="/search" className={LINK}>
          Find a day care
        </Link>
        .
      </>,
      "Its licence status there matches what you were told.",
    ],
  },
  {
    id: "premises",
    title: "Safe premises",
    icon: ShieldCheck,
    tint: "orange",
    items: [
      "Clean rooms, toilets and kitchen.",
      "Secure entrances; strangers cannot walk in.",
      "Fenced outdoor play area.",
      "A safe, separate sleeping area.",
      "First aid kit, fire exits and an extinguisher.",
      "Medicines, chemicals and sharp objects out of reach.",
    ],
  },
  {
    id: "staff",
    title: "Caring, trained staff",
    icon: Users,
    tint: "green",
    items: [
      "Ask how many adults care for each group of children.",
      "Staff have early childhood training.",
      "Staff have police clearance.",
      "Adults are warm, patient and attentive with children.",
    ],
  },
  {
    id: "health",
    title: "Health and hygiene",
    icon: HeartPulse,
    tint: "orange",
    items: [
      "Children and staff wash their hands often.",
      "Food is prepared and stored cleanly.",
      "Allergies and medication are recorded.",
      "There is a clear policy for sick children.",
    ],
  },
  {
    id: "learning",
    title: "Learning and daily routine",
    icon: Blocks,
    tint: "green",
    items: [
      "Play and learning suit each child's age.",
      "A daily routine with rest times.",
      "Time outdoors every day.",
    ],
  },
  {
    id: "policies",
    title: "Communication and policies",
    icon: MessagesSquare,
    tint: "orange",
    items: [
      "A clear list of who may collect your child.",
      "How and when the centre contacts you.",
      "Incidents and injuries are recorded and reported to you.",
      "Parents are welcome to visit.",
    ],
  },
];

export default function SafeDayCarePage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background print:block print:min-h-0 print:bg-paper">
      <div className="print:hidden">
        <PublicHeader />
      </div>
      <main id="main-content" className="flex flex-1 flex-col print:hidden">
        <PageIntro
          id="safe-day-care-heading"
          title="What to look for in a safe day care"
          line={INTRO_LINE}
          photo={PHOTOS.boyWithPainting}
        />

        <section aria-label="Checklist">
          <div className={SECTION}>
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {GROUPS.map((group) => (
                <li
                  key={group.id}
                  aria-labelledby={`group-${group.id}`}
                  className="h-full rounded-xl border border-line bg-surface p-5 shadow-xs break-inside-avoid sm:p-6"
                >
                  <div className="flex items-center gap-4">
                    <span aria-hidden="true" className={`${ICON_TILE} ${TINT[group.tint]}`}>
                      <group.icon className={ICON} />
                    </span>
                    <h2 id={`group-${group.id}`} className={`${CARD_TITLE} min-w-0`}>
                      {group.title}
                    </h2>
                  </div>
                  <ul className="mt-4 divide-y divide-line border-t border-line">
                    {group.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-3 py-2.5 text-base leading-snug text-ink-700 last:pb-0">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                        <span className="min-w-0">{item}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>

            <p className="mt-6 text-sm text-muted">{NOTE}</p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
              <Link href="/search" className="btn-primary h-12 w-full px-6 sm:w-auto">
                Find a licensed day care centre
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link href="/public/report-concern" className="btn-outline h-12 w-full px-6 sm:w-auto">
                <Flag className="h-5 w-5" aria-hidden="true" />
                Report a concern
              </Link>
              <PrintChecklistButton />
            </div>
          </div>
        </section>
      </main>
      <PrintBrochure groups={GROUPS} subtitle={INTRO_LINE} note={NOTE} />
      <div className="print:hidden">
        <PublicFooter />
      </div>
    </div>
  );
}
