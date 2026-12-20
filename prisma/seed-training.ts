/**
 * Workforce training demo data: centre staff rosters, a sample recommended
 * course list (real Coursera courses), progress records and one sync run.
 *
 * Training is visibility only, not a licence condition. The course list is a
 * SAMPLE, to be confirmed by the CPA: no hours, deadlines or required courses
 * are set here. Every staff name is invented; emails use example.com.
 *
 * Runs after seedCompliance (which clears ConsentRecord). Rows are cleared in
 * wipe() in prisma/seed.ts, before Facility, so the seed stays re-runnable.
 */

import type { Prisma, PrismaClient } from "@prisma/client";
import { newExternalId } from "../src/lib/training/external-id";
import type { StaffPosition, TrainingState, UnmatchedEntry } from "../src/lib/training/types";

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

// Sample list: real Coursera content, to be confirmed by the CPA.
const COURSES = [
  { contentId: "teaching-early-home-based-childhood", contentType: "COURSE", title: "Introduction to Early Childhood", url: "https://www.coursera.org/learn/teaching-early-home-based-childhood" },
  { contentId: "health-and-safety-of-home-based-childcare-center", contentType: "COURSE", title: "Health and Safety of a Home-Based Childcare Center", url: "https://www.coursera.org/learn/health-and-safety-of-home-based-childcare-center" },
  { contentId: "home-based-child-care", contentType: "SPECIALIZATION", title: "Home-Based Child Care", url: "https://www.coursera.org/specializations/home-based-child-care" },
  { contentId: "health-care-and-promotion-for-infants-and-toddlers", contentType: "COURSE", title: "Health Care and Promotion for Infants and Toddlers", url: "https://www.coursera.org/learn/health-care-and-promotion-for-infants-and-toddlers" },
  { contentId: "psychological-first-aid-uab", contentType: "COURSE", title: "Psychological First Aid 2.0", url: "https://www.coursera.org/learn/psychological-first-aid-uab" },
] as const;

type CourseKey = "intro" | "safety" | "spec" | "infants" | "pfa";
const KEY_TO_CONTENT: Record<CourseKey, string> = {
  intro: "teaching-early-home-based-childhood",
  safety: "health-and-safety-of-home-based-childcare-center",
  spec: "home-based-child-care",
  infants: "health-care-and-promotion-for-infants-and-toddlers",
  pfa: "psychological-first-aid-uab",
};

// Progress per course: a number 0–100 for a course, or "done" (completed).
// Specialization rows ("spec") take true/false only: no progress figure.
type Progress = Partial<Record<Exclude<CourseKey, "spec">, number | "done">> & { spec?: boolean };

interface StaffSeed {
  name: string;
  position: StaffPosition;
  email?: string;
  phone?: string;
  startedDaysAgo: number;
  state: TrainingState;
  left?: number; // days since they left (status LEFT)
  progress?: Progress;
  manual?: { course: Exclude<CourseKey, "spec">; verifyUrl: string; completedDaysAgo: number };
  suggestEmail?: boolean; // the seeded sync run's unmatched row carries this person's email
}

const mail = (name: string) => name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".") + "@example.com";

// Centre name → roster. Centres are the ACTIVE (licensed) demo facilities.
const ROSTERS: Record<string, StaffSeed[]> = {
  // Region 4 · owned by applicant@demo.gov (Savitri Ramdeen): every state.
  "Sunrise Day Care Centre": [
    { name: "Andrea Persaud", position: "DIRECTOR", startedDaysAgo: 2200, state: "MEMBER", progress: { intro: "done", safety: "done", infants: 50, spec: false } },
    { name: "Shondell Williams", position: "CAREGIVER", startedDaysAgo: 900, state: "MEMBER", progress: { intro: 50, safety: 25 } },
    { name: "Kavita Narine", position: "CAREGIVER", startedDaysAgo: 400, state: "INVITED" },
    { name: "Tamika Joseph", position: "ASSISTANT", startedDaysAgo: 120, state: "NOT_INVITED", suggestEmail: true },
    { name: "Melissa Ramsammy", position: "CAREGIVER", startedDaysAgo: 700, state: "NOT_INVITED", manual: { course: "pfa", verifyUrl: "https://coursera.org/verify/DEMO123", completedDaysAgo: 210 } },
    { name: "Lennox Barker", position: "COOK", startedDaysAgo: 1500, state: "REMOVED", left: 30, progress: { safety: 75 } },
  ],
  // Region 4 · night care (Dennis Hinds)
  "Moonlight Night Care Centre": [
    { name: "Deborah Fredericks", position: "DIRECTOR", startedDaysAgo: 1800, state: "MEMBER", progress: { intro: "done", safety: "done", infants: "done", pfa: "done", spec: true } },
    { name: "Royston Gonsalves", position: "CAREGIVER", startedDaysAgo: 600, state: "MEMBER", progress: { intro: 75, pfa: 25 } },
    { name: "Natalie Seepersaud", position: "CAREGIVER", startedDaysAgo: 300, state: "INVITED" },
    { name: "Omadele Cummings", position: "ASSISTANT", startedDaysAgo: 200, state: "NOT_INVITED" },
    { name: "Patricia Boodhoo", position: "COOK", startedDaysAgo: 1000, state: "NOT_INVITED" },
  ],
  // Region 4 · provisional licence (Neesha Mohamed)
  "Little Explorers Day Care Centre": [
    { name: "Simone Jaikaran", position: "DIRECTOR", startedDaysAgo: 500, state: "MEMBER", progress: { intro: "done", safety: 50 } },
    { name: "Keisha Adams", position: "CAREGIVER", startedDaysAgo: 250, state: "MEMBER", progress: { intro: 25 } },
    { name: "Bibi Khan", position: "ASSISTANT", startedDaysAgo: 90, state: "NOT_INVITED" },
  ],
  // Region 7 (Marcia Fraser)
  "Bartica Early Learning Centre": [
    { name: "Juliet Sandy", position: "DIRECTOR", startedDaysAgo: 3000, state: "MEMBER", progress: { intro: "done", safety: "done", infants: "done", pfa: 75, spec: false } },
    { name: "Clarence Hope", position: "CAREGIVER", startedDaysAgo: 800, state: "MEMBER", progress: { intro: "done", safety: 50 } },
    { name: "Rhonda Allicock", position: "CAREGIVER", startedDaysAgo: 450, state: "INVITED" },
    { name: "Vanessa La Rose", position: "COOK", startedDaysAgo: 1200, state: "NOT_INVITED" },
  ],
  // Region 1 (Marcia Fraser)
  "Hillside Children's Centre": [
    { name: "Grace Atkinson", position: "DIRECTOR", startedDaysAgo: 1400, state: "MEMBER", progress: { intro: "done", infants: 25 } },
    { name: "Ingrid Williams", position: "CAREGIVER", startedDaysAgo: 650, state: "INVITED" },
    { name: "Errol Peters", position: "OTHER", startedDaysAgo: 330, state: "NOT_INVITED" },
  ],
  // Region 5 (Dennis Hinds)
  "Acorn Home Care": [
    { name: "Sharmila Dookie", position: "DIRECTOR", startedDaysAgo: 1100, state: "MEMBER", progress: { intro: "done", safety: "done" } },
    { name: "Nadira Baksh", position: "ASSISTANT", startedDaysAgo: 210, state: "NOT_INVITED" },
  ],
  // Region 9 (Dennis Hinds)
  "Hinds Home Care": [
    { name: "Marlene James", position: "DIRECTOR", startedDaysAgo: 950, state: "INVITED" },
    { name: "Carla Melville", position: "ASSISTANT", startedDaysAgo: 160, state: "NOT_INVITED" },
  ],
};

export async function seedTraining(prisma: PrismaClient): Promise<{ staff: number; courses: number }> {
  // Defensive clear, child rows first (wipe() in seed.ts also does this before Facility).
  await prisma.trainingRecord.deleteMany();
  await prisma.centreStaff.deleteMany();
  await prisma.trainingCourse.deleteMany();
  await prisma.trainingSyncRun.deleteMany();

  const courseId: Record<string, string> = {};
  for (const c of COURSES) {
    const row = await prisma.trainingCourse.create({
      data: { ...c, provider: "COURSERA", approxHours: null, recommended: true, positions: null, dueWithinDays: null },
    });
    courseId[c.contentId] = row.id;
  }

  const facilities = await prisma.facility.findMany({
    where: { name: { in: Object.keys(ROSTERS) }, status: "ACTIVE" },
    select: { id: true, name: true },
  });
  const facilityId = new Map(facilities.map((f) => [f.name, f.id]));

  let count = 0;
  let suggestionStaffId: string | null = null;
  let suggestionEmail: string | null = null;

  for (const [centre, roster] of Object.entries(ROSTERS)) {
    const fid = facilityId.get(centre);
    if (!fid) throw new Error(`seed-training: facility not found: ${centre}`);

    for (const s of roster) {
      const email = s.email ?? mail(s.name);
      const invited = s.state === "INVITED" || s.state === "MEMBER" || s.state === "REMOVED";
      const invitedAt = invited ? ago(Math.min(s.startedDaysAgo, 60 + count)) : null;

      const staff = await prisma.centreStaff.create({
        data: {
          facilityId: fid,
          fullName: s.name,
          email,
          phone: s.phone ?? null,
          position: s.position,
          startedAt: ago(s.startedDaysAgo),
          endedAt: s.left !== undefined ? ago(s.left) : null,
          status: s.left !== undefined ? "LEFT" : "ACTIVE",
          externalId: newExternalId(),
          trainingState: s.state,
          invitedAt,
        },
      });
      count++;

      if (invited) {
        const consent = await prisma.consentRecord.create({
          data: {
            subjectId: staff.id,
            purpose: "training_provider_invite",
            granted: true,
            grantedAt: invitedAt,
            legalBasis: "CONSENT",
            notes: "Staff member agreed to be invited to the training programme (demo).",
          },
        });
        await prisma.centreStaff.update({ where: { id: staff.id }, data: { consentRecordId: consent.id } });
      }

      for (const [key, value] of Object.entries(s.progress ?? {})) {
        const cid = courseId[KEY_TO_CONTENT[key as CourseKey]];
        const isSpec = key === "spec";
        const done = isSpec ? value === true : value === "done";
        await prisma.trainingRecord.create({
          data: {
            staffId: staff.id,
            courseId: cid,
            overallProgress: isSpec ? null : done ? 100 : (value as number),
            isCompleted: done,
            completedAt: done ? ago(20 + (count % 30)) : null,
            lastActivityAt: ago(2 + (count % 10)),
            source: "MOCK",
            matchedBy: "EXTERNAL_ID",
          },
        });
      }

      if (s.manual) {
        await prisma.trainingRecord.create({
          data: {
            staffId: staff.id,
            courseId: courseId[KEY_TO_CONTENT[s.manual.course]],
            overallProgress: 100,
            isCompleted: true,
            completedAt: ago(s.manual.completedDaysAgo),
            source: "MANUAL",
            matchedBy: "MANUAL",
            verifyUrl: s.manual.verifyUrl,
            verifiedById: null, // awaiting a CPA officer
          },
        });
      }

      if (s.suggestEmail) {
        suggestionStaffId = staff.id;
        suggestionEmail = email;
      }
    }
  }

  // One finished demo sync with a row the matcher could not place: an id
  // Coursera knows but the portal does not, whose email equals a seeded staff
  // member's. The admin confirms (or dismisses) the suggested match.
  const unmatched: UnmatchedEntry[] = [
    {
      row: {
        externalId: "mps-learner-40217",
        contentId: KEY_TO_CONTENT.intro,
        contentType: "Course",
        overallProgress: 100,
        isCompleted: true,
        completedAt: ago(45).getTime(),
        lastActivityAt: ago(45).getTime(),
        email: suggestionEmail,
      },
      reason: "UNKNOWN_EXTERNAL_ID",
      ...(suggestionStaffId ? { suggestion: { staffId: suggestionStaffId, by: "EMAIL" as const } } : {}),
    },
  ];
  const matchedRecords = await prisma.trainingRecord.count({ where: { source: "MOCK" } });
  await prisma.trainingSyncRun.create({
    data: {
      mode: "MOCK",
      startedAt: new Date(Date.now() - DAY - 60_000),
      finishedAt: new Date(Date.now() - DAY),
      rowsRead: matchedRecords + unmatched.length,
      rowsMatched: matchedRecords,
      rowsUnmatched: unmatched.length,
      unmatched: unmatched as unknown as Prisma.InputJsonValue,
    },
  });

  return { staff: count, courses: COURSES.length };
}
