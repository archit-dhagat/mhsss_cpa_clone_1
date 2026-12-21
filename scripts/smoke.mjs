#!/usr/bin/env node
// End-to-end smoke test against a running server (dev or production).
//
//   BASE_URL=http://localhost:4018 npm run smoke
//
// Signs in as each demo role, checks key pages, probes role and region
// guards, and runs the main workflows through the real API:
//   - licensing to LICENSED with a CPA number (documents accepted and the
//     licence fee paid first; issue, pay and past-date refusals), and a
//     failed assessment
//   - subsidy apply and approve
//   - adoption submit and one stage move
//   - centre staff training: roster add and CSV import, invite with consent,
//     Sync now, Coursera report import and email-match confirm, manual
//     certificate and officer verify, officer export, mark as left
//   - a disabled account's session ending (seeded non-demo officer)
// It first checks the freshly reset demo accounts: applicant@demo.gov and
// parent@demo.gov own nothing, centres@demo.gov owns the Region 4 centres.
// It then creates its own records (new provider applications as
// applicant@demo.gov, a newly registered parent, staff at Sunrise as
// centres@demo.gov). Run `npm run db:reset` before it (the empty-account
// checks fail on a second run otherwise; SMOKE_ALLOW_DIRTY=1 skips them) and
// afterwards for a clean demo.
// Prints a pass/fail table and exits non-zero on any failure.

import { createHash } from "node:crypto";

const BASE = (process.env.BASE_URL || "http://localhost:4018").replace(/\/$/, "");
const PASSWORD = "demo1234";
const TIMEOUT_MS = 180_000; // first hit on a dev server compiles the page
const RUN = Date.now().toString(36);

const results = [];

class Client {
  constructor(name) {
    this.name = name;
    this.cookie = "";
  }

  async req(method, path, body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    if (this.cookie) headers.cookie = this.cookie;
    if (body !== undefined) headers["content-type"] = "application/json";
    const res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const setCookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    for (const c of setCookies) {
      const [pair] = c.split(";");
      if (pair.startsWith("aegis_session=")) this.cookie = pair.endsWith("=") ? "" : pair;
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    return { status: res.status, json, text, location: res.headers.get("location"), contentType: res.headers.get("content-type") ?? "" };
  }

  get(path, headers) {
    return this.req("GET", path, undefined, headers);
  }

  post(path, body, headers) {
    return this.req("POST", path, body ?? {}, headers);
  }

  patch(path, body, headers) {
    return this.req("PATCH", path, body ?? {}, headers);
  }

  put(path, body, headers) {
    return this.req("PUT", path, body ?? {}, headers);
  }

  async login(email) {
    const r = await this.post("/api/auth/login", { email, password: PASSWORD });
    if (r.status !== 200 || !this.cookie) throw new Error(`sign-in failed for ${email}: ${r.status}`);
    return this;
  }
}

function fail(msg) {
  throw new Error(msg);
}

function expectStatus(r, expected, what) {
  const ok = Array.isArray(expected) ? expected.includes(r.status) : r.status === expected;
  if (!ok) {
    const err = r.json?.error ? ` (${r.json.error})` : r.location ? ` -> ${r.location}` : "";
    fail(`${what}: expected ${expected}, got ${r.status}${err}`);
  }
  return r;
}

async function check(group, name, fn) {
  const t0 = Date.now();
  try {
    const detail = (await fn()) ?? "";
    results.push({ group, name, ok: true, detail: String(detail), ms: Date.now() - t0 });
  } catch (e) {
    results.push({ group, name, ok: false, detail: e?.message ?? String(e), ms: Date.now() - t0 });
  }
}

const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

// ───────────────────────── training helpers ─────────────────────────

/** Minimal RFC 4180 reader for the officer export (BOM, CRLF, quoted cells). */
function readCsv(text) {
  const src = text.replace(/^﻿/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header = [], ...body] = rows;
  return body.filter((r) => r.some((c) => c !== "")).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

/** Same fingerprint the admin's unmatched list uses (src/app/admin/training/_lib/unmatched.ts). */
function unmatchedFingerprint(externalId, email, contentId) {
  const key = [externalId.trim(), email.trim().toLowerCase(), contentId.trim()].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}

const isRegion4 = (label) => /^Region 4\b/.test(label);

// ───────────────────────── page checks ─────────────────────────

const PAGES = {
  public: [null, ["/", "/search", "/adoption", "/login", "/register", "/help"]],
  provider: ["applicant@demo.gov", ["/applicant", "/applicant/apply", "/applicant/staff"]],
  centres: ["centres@demo.gov", ["/applicant", "/applicant/staff"]],
  officer: [
    "regulator@demo.gov",
    ["/regulator", "/regulator/applications", "/regulator/inspections", "/regulator/facilities", "/regulator/subsidy", "/regulator/adoption", "/regulator/referrals", "/regulator/protection", "/regulator/reports"],
  ],
  inspector: ["inspector@demo.gov", ["/inspector", "/inspector/schedule", "/inspector/history"]],
  parent: ["parent@demo.gov", ["/parent", "/parent/subsidy", "/parent/subsidy/apply", "/adoption/track", "/adoption/apply"]],
  admin: [
    "admin@demo.gov",
    ["/admin", "/admin/users", "/admin/regions", "/admin/fees", "/admin/ratios", "/admin/subsidy", "/admin/rules", "/admin/training", "/admin/integrations", "/admin/compliance", "/admin/compliance/audit", "/admin/compliance/audit?action=LOGIN_FAILED", "/admin/compliance/data-map", "/admin/compliance/changes", "/regulator"],
  ],
};

// ───────────────────────── licensing helpers ─────────────────────────

async function newApplication(provider, name, regionId) {
  const r = expectStatus(
    await provider.post("/api/applications", {
      licenseType: "HOME_BASED",
      centerName: name,
      addressLine1: "Lot 1 Smoke Test Street",
      city: "Georgetown",
      regionId,
      proposedCapacity: 6,
      proposedAges: "1–2, 2–3 years",
    }),
    200,
    "create application"
  );
  return r.json.id;
}

async function uploadAndSubmit(provider, id) {
  // Ask the submit endpoint what is missing, upload exactly that, resubmit.
  // Returns the ids of the uploaded documents.
  const docIds = [];
  let r = await provider.post(`/api/applications/${id}/submit`);
  if (r.status === 400 && Array.isArray(r.json?.missing)) {
    for (const d of r.json.missing) {
      const up = expectStatus(
        await provider.post(`/api/applications/${id}/documents`, { kind: d.code, fileName: `${d.code.toLowerCase()}.pdf`, sizeBytes: 1024 }),
        200,
        `upload ${d.code}`
      );
      if (up.json?.id) docIds.push(up.json.id);
    }
    r = await provider.post(`/api/applications/${id}/submit`);
  }
  expectStatus(r, 200, "submit application");
  return docIds;
}

function expectError(r, re, what) {
  if (!re.test(r.json?.error ?? "")) fail(`${what}: unexpected message "${r.json?.error ?? ""}"`);
  return r;
}

// Minimum Standards area codes, as in STANDARD_AREAS (src/lib/standards.ts). Keep in step.
const AREA_CODES = ["PREMISES", "HEALTH", "STAFFING", "PROTECTION", "LEARNING", "EMERGENCY", "RECORDS"];

async function toExternalChecks(officer, id) {
  expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "UNDER_REVIEW", claimAsReviewer: true }), 200, "start review");
  expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "EXTERNAL_CHECKS" }), 200, "external checks");
}

async function toAssessmentScheduled(officer, inspector, id, { pastDateCheck = false, checksDone = false } = {}) {
  if (!checksDone) {
    await toExternalChecks(officer, id);
    for (const agency of ["FIRE_SERVICE", "PUBLIC_HEALTH"]) {
      expectStatus(await officer.post(`/api/applications/${id}/checks`, { agency, result: "PASSED", reference: `SMOKE-${agency}` }), 200, `${agency} check`);
    }
    expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "REGISTERED" }), 200, "register");
  }
  if (pastDateCheck) {
    const past = await officer.post(`/api/applications/${id}/inspect`, { scheduledFor: new Date(Date.now() - 2 * 86_400_000).toISOString() });
    expectError(expectStatus(past, 400, "past assessment date"), /cannot be in the past/, "past assessment date");
  }
  const r = expectStatus(await inspector.post(`/api/applications/${id}/inspect`, { scheduledFor: tomorrow() }), 200, "schedule assessment");
  if (!r.json?.inspectionId) fail("schedule assessment: no inspectionId in response");
  return r.json.inspectionId;
}

// ───────────────────────── main ─────────────────────────

async function main() {
  console.log(`Smoke test against ${BASE} (run ${RUN})\n`);

  const anon = new Client("anonymous");
  const reachable = await anon.get("/").catch((e) => ({ status: 0, error: e }));
  if (reachable.status !== 200) {
    console.error(`Server not reachable at ${BASE} (${reachable.error?.message ?? reachable.status}). Start it first.`);
    process.exit(2);
  }

  const provider = await new Client("provider").login("applicant@demo.gov");
  const officer = await new Client("officer").login("regulator@demo.gov");
  const inspector = await new Client("inspector").login("inspector@demo.gov");
  const parent = await new Client("parent").login("parent@demo.gov");
  const admin = await new Client("admin").login("admin@demo.gov");
  // Second demo provider: owns Sunrise (licensed) and three applications in progress.
  const owner = await new Client("provider with centres").login("centres@demo.gov");
  const byRole = { public: anon, provider, centres: owner, officer, inspector, parent, admin };

  // 0. Demo accounts after a reset, before anything is created for them:
  //    the default provider and the demo parent own nothing.
  const DIRTY_OK = process.env.SMOKE_ALLOW_DIRTY === "1";
  const fresh = (name, fn) =>
    check("Demo accounts", name, async () => {
      if (DIRTY_OK) return "skipped (SMOKE_ALLOW_DIRTY=1)";
      return fn();
    });
  await fresh("applicant@demo.gov has no applications (empty dashboard); reset the database first", async () => {
    const r = expectStatus(await provider.get("/applicant"), 200, "/applicant");
    if (!r.text.includes("No applications yet")) fail("dashboard is not the empty state");
    if (r.text.includes("Continue your draft")) fail("a saved draft is on the dashboard");
    const staff = expectStatus(await provider.get("/api/training/staff"), 200, "staff list").json.staff;
    if (staff.length) fail(`${staff.length} staff on the empty provider`);
  });
  await fresh("parent@demo.gov has no subsidy, adoption or foster cases; reset the database first", async () => {
    const caps = expectStatus(await parent.get("/api/caps/applications"), 200, "subsidy cases").json.cases;
    if (caps.length) fail(`${caps.length} subsidy case(s): ${caps.map((c) => c.caseNumber).join(", ")}`);
    const home = expectStatus(await parent.get("/parent"), 200, "/parent");
    if (!home.text.includes("Apply to adopt or foster")) fail("parent dashboard lists adoption or foster applications");
    if (home.text.includes("Your subsidy")) fail("parent dashboard shows a subsidy case");
    const track = expectStatus(await parent.get("/adoption/track"), 200, "/adoption/track");
    if (/CPA-(AD|FC)-\d{4}-\d{4}/.test(track.text)) fail("tracker lists an adoption or foster case");
  });
  await check("Demo accounts", "centres@demo.gov owns Sunrise (licensed) and applications in progress", async () => {
    const r = expectStatus(await owner.get("/applicant"), 200, "/applicant");
    for (const name of ["Sunrise Day Care Centre", "Discovery Kids Centre", "Kaieteur Kids Day Care Centre"]) {
      if (!r.text.includes(name)) fail(`dashboard lacks ${name}`);
    }
    const staff = expectStatus(await owner.get("/api/training/staff"), 200, "staff list").json.staff;
    if (!staff.length) fail("no Sunrise staff");
  });

  // 1. Key pages per role return 200 (redirects not followed).
  for (const [role, [, paths]] of Object.entries(PAGES)) {
    for (const p of paths) {
      await check("Pages", `${role} ${p}`, async () => {
        expectStatus(await byRole[role].get(p), 200, p);
      });
    }
  }
  await check("Pages", "signed-out /adoption/apply goes to parent sign-in", async () => {
    const r = expectStatus(await anon.get("/adoption/apply"), [302, 307, 308], "redirect");
    if (!r.location?.startsWith("/login?role=PARENT")) fail(`unexpected Location ${r.location}`);
  });

  // 2. Licensing happy path to LICENSED with a CPA number.
  let licensedName = `Smoke Home Care ${RUN}`;
  let licensedAppId = null;
  let licensedInspectionId = null;
  let licensedDocIds = [];
  let otherProvider = null;
  await check("Licensing", "99,999 children or a 121-character name -> 400 with the field's message", async () => {
    const base = { licenseType: "HOME_BASED", addressLine1: "Lot 1 Smoke Test Street", city: "Georgetown", regionId: "R4", proposedAges: "1–2 years" };
    const big = expectStatus(await provider.post("/api/applications", { ...base, centerName: `Smoke Big ${RUN}`, proposedCapacity: 99999 }), 400, "too many children");
    if (!/1,000 or fewer/.test(big.json?.error ?? "")) throw new Error(`children error text: ${big.json?.error}`);
    const long = expectStatus(await provider.post("/api/applications", { ...base, centerName: "x".repeat(121), proposedCapacity: 6 }), 400, "long name");
    if (!/120 characters or fewer/.test(long.json?.error ?? "")) throw new Error(`name error text: ${long.json?.error}`);
  });

  await check("Licensing", "provider applies, officer reviews and sends for checks", async () => {
    const id = await newApplication(provider, licensedName, "R4");
    licensedAppId = id;
    licensedDocIds = await uploadAndSubmit(provider, id);
    if (!licensedDocIds.length) fail("no document ids from upload");
    const early = expectStatus(await provider.post(`/api/applications/${id}/pay`), 400, "pay before assessment");
    expectError(early, /assessment is complete/, "pay before assessment");
    await toExternalChecks(officer, id);
  });
  await check("Checks", "Fire Service Failed with a note; recording it again -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const url = `/api/applications/${licensedAppId}/checks`;
    expectStatus(await officer.post(url, { agency: "FIRE_SERVICE", result: "FAILED" }), 400, "failed without a note");
    expectStatus(await officer.post(url, { agency: "FIRE_SERVICE", result: "FAILED", reference: "SMOKE-GFS", notes: "Exit blocked by storage" }), 200, "record failed");
    const again = expectStatus(await officer.post(url, { agency: "FIRE_SERVICE", result: "PASSED" }), 400, "record again");
    expectError(again, /already has a result/, "record again");
  });
  await check("Checks", "change without a reason -> 400; change with the same values -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const url = `/api/applications/${licensedAppId}/checks`;
    const noReason = expectStatus(await officer.post(url, { mode: "change", agency: "FIRE_SERVICE", result: "PASSED" }), 400, "no reason");
    expectError(noReason, /reason/, "no reason");
    const same = expectStatus(await officer.post(url, { mode: "change", agency: "FIRE_SERVICE", result: "FAILED", reason: "Re-checking" }), 400, "same values");
    expectError(same, /Nothing has changed/, "same values");
  });
  await check("Checks", "provider change -> 403; Region 4 officer on a Region 1 application -> 404", async () => {
    if (!licensedAppId) fail("no application");
    expectStatus(await provider.post(`/api/applications/${licensedAppId}/checks`, { mode: "change", agency: "FIRE_SERVICE", result: "PASSED", reason: "Provider try" }), 403, "provider change");
    const r1 = await newApplication(provider, `Smoke Region 1 Checks ${RUN}`, "R1");
    expectStatus(await officer.post(`/api/applications/${r1}/checks`, { agency: "FIRE_SERVICE", result: "PASSED" }), 404, "out-of-region record");
    expectStatus(await officer.post(`/api/applications/${r1}/checks`, { mode: "change", agency: "FIRE_SERVICE", result: "PASSED", reason: "Out of region" }), 404, "out-of-region change");
  });
  await check("Checks", "change Fire Service to Passed with a reason; register before public health -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const url = `/api/applications/${licensedAppId}/checks`;
    const ch = expectStatus(await officer.post(url, { mode: "change", agency: "FIRE_SERVICE", result: "PASSED", reason: "Re-inspected; exit cleared" }), 200, "change");
    if (ch.json?.check?.status !== "PASSED" || !ch.json?.check?.changeReason) fail(`changed check ${JSON.stringify(ch.json?.check)}`);
    const reg = expectStatus(await officer.post(`/api/applications/${licensedAppId}/transition`, { toStatus: "REGISTERED" }), 400, "register early");
    expectError(reg, /must pass before registration/, "register early");
  });
  await check("Checks", "public health Passed, register; a change after registration -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const url = `/api/applications/${licensedAppId}/checks`;
    expectStatus(await officer.post(url, { agency: "PUBLIC_HEALTH", result: "PASSED", reference: "SMOKE-EHD" }), 200, "record public health");
    expectStatus(await officer.post(`/api/applications/${licensedAppId}/transition`, { toStatus: "REGISTERED" }), 200, "register");
    const late = expectStatus(await officer.post(url, { mode: "change", agency: "PUBLIC_HEALTH", result: "FAILED", reason: "Too late", notes: "Late change" }), 400, "change after registration");
    expectError(late, /not at the external checks stage/, "change after registration");
  });
  await check("Areas", "Passed with one area unmarked -> 400; an area with a finding can be marked", async () => {
    if (!licensedAppId) fail("no application");
    const inspectionId = await toAssessmentScheduled(officer, inspector, licensedAppId, { pastDateCheck: true, checksDone: true });
    licensedInspectionId = inspectionId;
    const areas = `/api/inspections/${inspectionId}/areas`;
    expectStatus(
      await inspector.post(`/api/inspections/${inspectionId}/findings`, { indicatorCode: "HEALTH", description: "Smoke: first aid kit short of plasters", severity: "B", correctable: true }),
      200,
      "add finding"
    );
    for (const areaCode of AREA_CODES.slice(0, -1)) {
      expectStatus(await inspector.post(areas, { areaCode, note: areaCode === "HEALTH" ? "Corrected on the day" : undefined }), 200, `mark ${areaCode}`);
    }
    const early = expectStatus(await inspector.post(`/api/inspections/${inspectionId}`, { outcome: "PASSED", note: "Smoke test" }), 400, "passed with one unmarked");
    expectError(early, /1 area is not yet marked satisfactory/, "passed with one unmarked");
  });
  await check("Areas", "other inspector -> 404 (Shawn Daniels does not cover Region 4: region scope); provider -> 403", async () => {
    if (!licensedInspectionId) fail("no assessment");
    const other = await new Client("other inspector").login("shawn.daniels@example.com");
    expectStatus(await other.post(`/api/inspections/${licensedInspectionId}/areas`, { areaCode: "RECORDS" }), 404, "other inspector marks");
    expectStatus(await provider.post(`/api/inspections/${licensedInspectionId}/areas`, { areaCode: "RECORDS" }), 403, "provider marks");
  });
  await check("Areas", "Passed after every area is marked; marking after the outcome -> 400", async () => {
    if (!licensedInspectionId) fail("no assessment");
    expectStatus(await inspector.post(`/api/inspections/${licensedInspectionId}/areas`, { areaCode: AREA_CODES.at(-1) }), 200, "mark the last area");
    const out = expectStatus(await inspector.post(`/api/inspections/${licensedInspectionId}`, { outcome: "PASSED", note: "Smoke test" }), 200, "record outcome");
    if (out.json?.status !== "ASSESSMENT_COMPLETE") fail(`outcome status ${out.json?.status}`);
    const late = expectStatus(await inspector.post(`/api/inspections/${licensedInspectionId}/areas`, { areaCode: "RECORDS" }), 400, "mark after outcome");
    expectError(late, /already recorded/, "mark after outcome");
  });
  await check("Licensing", "issue with documents not yet accepted -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const r = expectStatus(await officer.post(`/api/applications/${licensedAppId}/issue`, { kind: "FULL" }), 400, "issue");
    expectError(r, /documents? (is|are) not yet accepted/, "issue");
  });
  await check("Licensing", "officer accepts every document", async () => {
    for (const docId of licensedDocIds) {
      expectStatus(await officer.post(`/api/documents/${docId}/review`, { status: "ACCEPTED", reviewerNote: null }), 200, `accept ${docId}`);
    }
    return `${licensedDocIds.length} accepted`;
  });
  await check("Licensing", "issue before the licence fee is paid -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const r = expectStatus(await officer.post(`/api/applications/${licensedAppId}/issue`, { kind: "FULL" }), 400, "issue");
    expectError(r, /fee has not been paid/, "issue");
    if (/not yet accepted/.test(r.json?.error ?? "")) fail("documents still reported as not accepted");
  });
  await check("Licensing", "another provider pays -> 404, parent pays -> 403", async () => {
    if (!licensedAppId) fail("no application");
    otherProvider = new Client("other provider");
    expectStatus(
      await otherProvider.post("/api/auth/register", { name: "Smoke Other Provider", email: `smoke-provider-${RUN}@example.test`, password: "smoke-test-1234", role: "APPLICANT" }),
      200,
      "register provider"
    );
    expectStatus(await otherProvider.post(`/api/applications/${licensedAppId}/pay`), 404, "other provider pays");
    expectStatus(await parent.post(`/api/applications/${licensedAppId}/pay`), 403, "parent pays");
  });
  await check("Licensing", "provider pays the licence fee (demo); paying twice -> 400", async () => {
    if (!licensedAppId) fail("no application");
    const r = expectStatus(await provider.post(`/api/applications/${licensedAppId}/pay`), 200, "pay");
    if (!r.json?.feePaidAt) fail("no feePaidAt in response");
    const again = expectStatus(await provider.post(`/api/applications/${licensedAppId}/pay`), 400, "pay twice");
    expectError(again, /already been paid/, "pay twice");
    expectStatus(await provider.get(`/applicant/applications/${licensedAppId}/pay`), 200, "pay page");
    return r.json.feeAmount;
  });
  await check("Licensing", "officer issues the licence", async () => {
    if (!licensedAppId) fail("no application");
    const iss = expectStatus(await officer.post(`/api/applications/${licensedAppId}/issue`, { kind: "FULL" }), 200, "issue licence");
    if (!/^CPA-HB-R4-\d{6}$/.test(iss.json?.licenseNumber ?? "")) fail(`bad licence number ${iss.json?.licenseNumber}`);
    if (iss.json.provisional) fail("licence issued as provisional");
    return iss.json.licenseNumber;
  });
  await check("Licensing", "new centre is listed in the public directory", async () => {
    const r = expectStatus(await anon.get(`/search?q=${encodeURIComponent(licensedName)}`), 200, "search");
    if (!r.text.includes(licensedName)) fail("licensed centre not found in /search");
  });
  await check("Licensing", "provider sees the licensed application", async () => {
    if (!licensedAppId) fail("no application");
    expectStatus(await provider.get(`/applicant/applications/${licensedAppId}`), 200, "tracker");
  });
  await check("Licensing", "issuing twice is refused", async () => {
    if (!licensedAppId) fail("no application");
    expectStatus(await officer.post(`/api/applications/${licensedAppId}/issue`, { kind: "FULL" }), [400, 409], "second issue");
  });

  // 3. Failed assessment does not license.
  await check("Licensing", "failed assessment refuses the application and no licence can be issued", async () => {
    const id = await newApplication(provider, `Smoke Failed Care ${RUN}`, "R4");
    await uploadAndSubmit(provider, id);
    const inspectionId = await toAssessmentScheduled(officer, inspector, id);
    const out = expectStatus(await inspector.post(`/api/inspections/${inspectionId}`, { outcome: "FAILED", note: "Smoke test" }), 200, "record outcome");
    if (out.json?.status !== "REFUSED") fail(`outcome status ${out.json?.status}`);
    expectStatus(await officer.post(`/api/applications/${id}/issue`, { kind: "FULL" }), 400, "issue after failure");
    expectStatus(await officer.post(`/api/applications/${id}/issue`, { kind: "PROVISIONAL" }), 400, "provisional after failure");
  });

  // 4. Subsidy: a newly registered parent applies; the officer approves.
  const family = new Client("new parent");
  let caseId = null;
  await check("Subsidy", "new parent registers and applies", async () => {
    expectStatus(
      await family.post("/api/auth/register", { name: "Smoke Test Parent", email: `smoke-${RUN}@example.test`, password: "smoke-test-1234", role: "PARENT" }),
      200,
      "register"
    );
    const s = expectStatus(await anon.get("/search?region=R4"), 200, "search R4");
    const centreId = s.text.match(/href="\/search\/([a-z0-9]{20,})"/)?.[1];
    if (!centreId) fail("no licensed Region 4 centre in /search");
    const r = expectStatus(
      await family.post("/api/caps/applications", {
        parentPhone: "+592 600 0000",
        employerName: "Smoke Test Employer",
        jobTitle: "Clerk",
        hoursPerWeek: 40,
        children: [
          { firstName: "Asha", lastName: "Test", dateOfBirth: "2023-03-01" },
          { firstName: "Ravi", lastName: "Test", dateOfBirth: "2024-07-15" },
        ],
        centreId,
        documents: { parentId: "id.pdf", proofOfWork: "job-letter.pdf", birthCertificates: ["asha.pdf", "ravi.pdf"] },
      }),
      200,
      "apply"
    );
    caseId = r.json.id;
    return r.json.caseNumber;
  });
  await check("Subsidy", "officer starts review and approves; award = per child x 2", async () => {
    if (!caseId) fail("no case");
    expectStatus(await officer.post(`/api/caps/applications/${caseId}/decide`, { action: "START_REVIEW" }), 200, "start review");
    expectStatus(await officer.post(`/api/caps/applications/${caseId}/decide`, { action: "APPROVE" }), 200, "approve");
    const c = expectStatus(await family.get(`/api/caps/applications/${caseId}`), 200, "parent reads case");
    if (c.json?.status !== "APPROVED") fail(`status ${c.json?.status}`);
    if (!c.json.award || c.json.award.total !== c.json.award.perChild * 2) fail(`award ${JSON.stringify(c.json.award)}`);
    return `G$${c.json.award.total.toLocaleString("en-US")}`;
  });

  // 5. Adoption: submit, then the officer moves it on one stage.
  let adoptionId = null;
  const adoptionForm = (type, regionId) => ({
    type,
    regionId,
    maritalStatus: "MARRIED",
    applicants: [
      {
        firstName: "Smoke",
        surname: "Test",
        sex: "FEMALE",
        dateOfBirth: "1988-05-04",
        occupation: "Teacher",
        address: "Lot 1 Smoke Test Street, Georgetown",
        country: "Guyana",
        telephone: "+592 600 0000",
        countryOfBirth: "Guyana",
        nationality: "Guyanese",
      },
    ],
    references: [1, 2].map((n) => ({ name: `Referee ${n}`, profession: "Nurse", address: "Georgetown", localContact: "+592 600 000" + n })),
    children: type === "ADOPTION" ? [{ firstName: "Child", surname: "Test", gender: "MALE", dateOfBirth: "2021-01-10" }] : [],
    medicals: [],
    declarationNoPayment: true,
    declarationTrue: true,
  });
  await check("Adoption", "parent submits an adoption application", async () => {
    const r = expectStatus(await family.post("/api/adoption/applications", adoptionForm("ADOPTION", "R4")), 200, "submit");
    adoptionId = r.json.id;
    const t = expectStatus(await family.get("/adoption/track"), 200, "tracker");
    if (!t.text.includes(r.json.reference)) fail("reference not on the tracker");
    return r.json.reference;
  });
  await check("Adoption", "officer moves it to screening", async () => {
    if (!adoptionId) fail("no case");
    expectStatus(await officer.post(`/api/adoption/applications/${adoptionId}/transition`, { toStatus: "SCREENING" }), 200, "transition");
    expectStatus(await officer.post(`/api/adoption/applications/${adoptionId}/transition`, { toStatus: "BOARD_REVIEW" }), 400, "skipping a stage");
  });

  // 6. Role and region probes.
  const probe = (name, fn, expected) =>
    check("Guards", name, async () => {
      const r = await fn();
      expectStatus(r, expected, name);
      return String(r.status);
    });
  await probe("anonymous submits adoption -> 401", () => anon.post("/api/adoption/applications", adoptionForm("ADOPTION", "R4")), 401);
  await probe("anonymous reads a subsidy case -> 401", () => anon.get(`/api/caps/applications/${caseId ?? "x"}`), 401);
  await probe("parent moves a licence application -> 403", () => parent.post("/api/applications/x/transition", { toStatus: "UNDER_REVIEW" }), 403);
  await probe("parent issues a licence -> 403", () => parent.post("/api/applications/x/issue", { kind: "FULL" }), 403);
  await probe("parent decides a subsidy case -> 403", () => parent.post(`/api/caps/applications/${caseId ?? "x"}/decide`, { action: "APPROVE" }), 403);
  await probe("parent moves an adoption case -> 403", () => parent.post(`/api/adoption/applications/${adoptionId ?? "x"}/transition`, { toStatus: "ASSESSMENT" }), 403);
  await probe("parent opens a referral -> 403", () => parent.post("/api/referrals", {}), 403);
  await probe("parent reads another family's subsidy case -> 404", () => parent.get(`/api/caps/applications/${caseId ?? "x"}`), 404);
  await probe("inspector decides a subsidy case -> 403", () => inspector.post(`/api/caps/applications/${caseId ?? "x"}/decide`, { action: "DECLINE", reason: "probe" }), 403);
  await probe("inspector moves an adoption case -> 403", () => inspector.post(`/api/adoption/applications/${adoptionId ?? "x"}/transition`, { toStatus: "ASSESSMENT" }), 403);
  await probe("provider records external checks -> 403", () => provider.post("/api/applications/x/checks", { agency: "FIRE_SERVICE", result: "PASSED" }), 403);

  let outOfRegionApp = null;
  await check("Guards", "Region 4 officer on a Region 1 application -> 404", async () => {
    outOfRegionApp = await newApplication(provider, `Smoke Region 1 Care ${RUN}`, "R1");
    expectStatus(await officer.get(`/api/applications/${outOfRegionApp}/checks`), 404, "read checks");
    expectStatus(await officer.post(`/api/applications/${outOfRegionApp}/transition`, { toStatus: "WITHDRAWN" }), 404, "transition");
    expectStatus(await admin.get(`/api/applications/${outOfRegionApp}/checks`), 200, "admin reads it");
  });
  await check("Centres", "Licences page redirects to Centres; every filter answers 200", async () => {
    const r = expectStatus(await officer.get("/regulator/licenses"), [302, 307, 308], "licences redirect");
    if (!r.location?.endsWith("/regulator/facilities")) fail(`unexpected Location ${r.location}`);
    for (const f of ["all", "licensed", "provisional", "expiring", "unpaid", "suspended", "none"]) {
      expectStatus(await officer.get(`/regulator/facilities?filter=${f}`), 200, `filter ${f}`);
    }
  });
  await check("Guards", "Region 4 officer on a Region 3 foster case -> 404", async () => {
    const r = expectStatus(await family.post("/api/adoption/applications", adoptionForm("FOSTER", "R3")), 200, "submit foster");
    expectStatus(await officer.post(`/api/adoption/applications/${r.json.id}/transition`, { toStatus: "SCREENING" }), 404, "transition");
  });
  await check("Guards", "sign-out ignores a spoofed x-forwarded-host", async () => {
    const r = await new Client("spoof").post("/api/auth/logout?to=/search", {}, { "x-forwarded-host": "evil.example", "x-forwarded-proto": "https" });
    expectStatus(r, [302, 303, 307], "logout");
    if (!r.location || /evil\.example/.test(r.location)) fail(`Location ${r.location}`);
    return r.location;
  });
  await check("Guards", "sign-out refuses an off-site ?to=", async () => {
    const r = await new Client("spoof").post("/api/auth/logout?to=//evil.example", {});
    if (!r.location || /evil\.example/.test(r.location)) fail(`Location ${r.location}`);
    return r.location;
  });
  await check("Guards", "sign-out is POST only (GET -> 405)", async () => {
    expectStatus(await new Client("spoof").get("/api/auth/logout?to=/search"), 405, "GET logout");
  });
  await check("Guards", "cross-site sign-out POST -> 403", async () => {
    const r = await new Client("spoof").post("/api/auth/logout", {}, { origin: "https://evil.example", "sec-fetch-site": "cross-site" });
    expectStatus(r, 403, "cross-site logout");
  });
  await check("Guards", "session cookie is HttpOnly and SameSite", async () => {
    const res = await fetch(BASE + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "parent@demo.gov", password: PASSWORD }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const c = (res.headers.getSetCookie?.() ?? []).find((x) => x.startsWith("aegis_session=")) ?? "";
    if (!/HttpOnly/i.test(c) || !/SameSite=lax/i.test(c)) fail(`cookie flags: ${c.replace(/aegis_session=[^;]+/, "aegis_session=…")}`);
  });

  // 7. Centre staff training: roster, invite, sync, Coursera import,
  //    certificates, officer export, leaving, and the role and region guards.
  //    Every person and email carries RUN, so the group re-runs without a reseed.
  const T = "Training";
  const tmail = (who) => `smoke-${who}-${RUN}@example.test`;
  const staffA = { fullName: `Smoke Trainee A ${RUN}`, email: tmail("a") };
  const staffB = { fullName: `Smoke Trainee B ${RUN}`, email: tmail("b") };
  const staffC = { fullName: `Smoke Trainee C ${RUN}`, email: tmail("c") };
  const staffD = { fullName: `Smoke Trainee D ${RUN}`, email: tmail("d") };
  const staffR1 = { fullName: `Smoke Region 1 Trainee ${RUN}`, email: tmail("r1") };
  const INTRO = "teaching-early-home-based-childhood";
  const INFANTS = "health-care-and-promotion-for-infants-and-toddlers";
  const tr = { sunrise: null, r1: null, outOfRegionCentres: [], courseId: null, recordC: null, recordR1: null };

  const providerStaff = async () => expectStatus(await owner.get("/api/training/staff"), 200, "provider staff list").json.staff;
  const findStaff = (list, name) => list.find((s) => s.fullName === name);
  const mustFind = (list, name) => findStaff(list, name) ?? fail(`${name} not in the staff list`);

  await check(T, "setup: centres and regions resolved through the admin export and staff list", async () => {
    const exp = expectStatus(await admin.get("/api/training/export"), 200, "admin export");
    const rows = readCsv(exp.text);
    const list = expectStatus(await admin.get("/api/training/staff"), 200, "admin staff list").json.staff;
    const facilityOf = new Map();
    for (const s of list) facilityOf.set(s.fullName, facilityOf.has(s.fullName) ? null : s.facilityId); // null = ambiguous name
    const centres = new Map(); // name -> { id, region }
    for (const r of rows) {
      const id = facilityOf.get(r.Name);
      if (id && !centres.has(r.Centre)) centres.set(r.Centre, { id, region: r.Region });
    }
    tr.sunrise = centres.get("Sunrise Day Care Centre")?.id ?? fail("Sunrise Day Care Centre not found");
    if (!isRegion4(centres.get("Sunrise Day Care Centre").region)) fail("Sunrise is not in Region 4");
    tr.r1 = [...centres.values()].find((c) => /^Region 1\b/.test(c.region))?.id ?? fail("no Region 1 centre with staff");
    tr.outOfRegionCentres = [...centres.entries()].filter(([, c]) => !isRegion4(c.region)).map(([name]) => name);
    if (!tr.outOfRegionCentres.length) fail("no out-of-region centres to compare against");
    const page = expectStatus(await owner.get("/applicant/staff"), 200, "/applicant/staff");
    tr.courseId = page.text.match(/courseId\\":\\"([a-z0-9]{20,})\\",\\"title\\":\\"Psychological First Aid 2\.0/)?.[1] ?? fail("course id not on /applicant/staff");
    return `${centres.size} centres, ${tr.outOfRegionCentres.length} outside Region 4`;
  });

  await check(T, "provider adds a staff member; it is listed; out-of-scope centre -> 404", async () => {
    const add = (facilityId, s) => owner.post("/api/training/staff", { facilityId, ...s, position: "CAREGIVER", startDate: "2024-01-15" });
    expectStatus(await add(tr.sunrise, staffA), 201, "add staff");
    const a = mustFind(await providerStaff(), staffA.fullName);
    if (a.status !== "ACTIVE" || a.trainingState !== "NOT_INVITED") fail(`new staff ${a.status}/${a.trainingState}`);
    if ("externalId" in a) fail("provider received the opaque external id");
    expectStatus(await add(tr.sunrise, staffA), 409, "same email twice");
    expectStatus(await add(tr.r1, { fullName: `Smoke Intruder ${RUN}`, email: tmail("x") }), 404, "out-of-scope centre");
    expectStatus(await owner.get(`/api/training/staff?facilityId=${tr.r1}`), 200, "out-of-scope list").json.staff.length === 0 ||
      fail("provider sees another centre's staff");
  });

  await check(T, "roster CSV import adds 2 rows; a file with one bad row adds nothing", async () => {
    const header = "Full name,Email,Phone,Position,Start date";
    const good = [header, `${staffB.fullName},${staffB.email},+592 600 1111,Caregiver,2024-02-01`, `${staffC.fullName},${staffC.email},,ASSISTANT,15/03/2024`].join("\r\n");
    const r = expectStatus(await owner.post("/api/training/staff/import", { facilityId: tr.sunrise, csv: good }), 201, "import");
    if (r.json?.added !== 2) fail(`added ${r.json?.added}`);
    const bad = [header, `${staffD.fullName},${staffD.email},,CAREGIVER,2024-02-01`, `Smoke Bad Row ${RUN},not-an-email,,WIZARD,2099-01-01`].join("\n");
    const b = expectStatus(await owner.post("/api/training/staff/import", { facilityId: tr.sunrise, csv: bad }), 400, "bad import");
    if (!Array.isArray(b.json?.errors) || !b.json.errors.some((e) => e.line === 3)) fail(`errors ${JSON.stringify(b.json?.errors)}`);
    const list = await providerStaff();
    mustFind(list, staffB.fullName);
    mustFind(list, staffC.fullName);
    if (findStaff(list, staffD.fullName)) fail("the good row of a rejected file was added");
    expectStatus(await owner.post("/api/training/staff/import", { facilityId: tr.r1, csv: good }), 404, "import to out-of-scope centre");
  });

  await check(T, "invite: no consent -> 400, consent -> INVITED, again -> 409", async () => {
    const a = mustFind(await providerStaff(), staffA.fullName);
    expectStatus(await owner.post(`/api/training/staff/${a.id}/invite`, {}), 400, "no consent");
    expectStatus(await owner.post(`/api/training/staff/${a.id}/invite`, { consent: false }), 400, "consent false");
    const r = expectStatus(await owner.post(`/api/training/staff/${a.id}/invite`, { consent: true }), 200, "invite");
    if (r.json?.trainingState !== "INVITED") fail(`state ${r.json?.trainingState}`);
    expectStatus(await owner.post(`/api/training/staff/${a.id}/invite`, { consent: true }), 409, "invite again");
    if (mustFind(await providerStaff(), staffA.fullName).trainingState !== "INVITED") fail("list does not show INVITED");
  });

  await check(T, "admin Sync now: the invited person becomes MEMBER with progress", async () => {
    const r = expectStatus(await admin.post("/api/admin/training/sync"), 200, "sync");
    if (!r.json?.runId || !(r.json.promoted >= 1)) fail(`sync result ${JSON.stringify(r.json)}`);
    const a = mustFind(await providerStaff(), staffA.fullName);
    if (a.trainingState !== "MEMBER") fail(`state ${a.trainingState}`);
    if (!(a.summary?.averageProgress > 0)) fail(`progress ${JSON.stringify(a.summary)}`);
    const b = mustFind(await providerStaff(), staffB.fullName);
    if (b.trainingState !== "NOT_INVITED") fail("a person never invited was synced");
    return `average progress ${a.summary.averageProgress}%`;
  });

  await check(T, "admin imports a Coursera report: id match applied, email match held, confirm once (again -> 409)", async () => {
    const list = expectStatus(await admin.get(`/api/training/staff?facilityId=${tr.sunrise}`), 200, "admin staff list").json.staff;
    const a = mustFind(list, staffA.fullName);
    if (!a.externalId) fail("admin list has no external id");
    const unknownId = `mps-smoke-${RUN}`;
    const csv = [
      "External Id,Email,Content Id,Content Type,Overall Progress,Completed,Last Activity Time",
      `${a.externalId},,Course~${INFANTS},Course,40,No,2026-12-01`,
      `${unknownId},${staffB.email.toUpperCase()},${INTRO},Course,30,No,2026-12-01`,
    ].join("\n");
    const r = expectStatus(await admin.post("/api/admin/training/import", { csv, fileName: "smoke.csv" }), 200, "import");
    if (r.json.rowsRead !== 2 || r.json.rowsMatched !== 1 || r.json.rowsUnmatched !== 1) fail(`counts ${JSON.stringify(r.json)}`);
    const body = { runId: r.json.runId, index: 0, fingerprint: unmatchedFingerprint(unknownId, staffB.email, INTRO), action: "confirm" };
    const ok = expectStatus(await admin.post("/api/admin/training/unmatched/resolve", body), 200, "confirm");
    if (!ok.json?.recordId) fail("no record created");
    expectStatus(await admin.post("/api/admin/training/unmatched/resolve", body), 409, "confirm again");
    const b = mustFind(await providerStaff(), staffB.fullName);
    if (!(b.summary?.averageProgress > 0)) fail(`confirmed record not reflected: ${JSON.stringify(b.summary)}`);
    const bad = expectStatus(await admin.post("/api/admin/training/import", { csv: "External Id,Content Id,Overall Progress\nx,y,150\n" }), 400, "bad report");
    if (!bad.json?.errors?.length) fail("bad report gave no line errors");
  });

  await check(T, "manual certificate: Coursera link accepted, other link -> 400; R4 officer verifies once", async () => {
    const c = mustFind(await providerStaff(), staffC.fullName);
    expectStatus(
      await owner.post("/api/training/records", { staffId: c.id, courseId: tr.courseId, verifyUrl: `https://example.com/verify/SMOKE${RUN}` }),
      400,
      "non-Coursera link"
    );
    const r = expectStatus(
      await owner.post("/api/training/records", { staffId: c.id, courseId: tr.courseId, verifyUrl: `https://www.coursera.org/verify/SMOKE${RUN.toUpperCase()}` }),
      201,
      "add certificate"
    );
    tr.recordC = r.json.id;
    if (mustFind(await providerStaff(), staffC.fullName).summary?.unverifiedManual !== 1) fail("certificate not awaiting a check");
    expectStatus(await officer.post(`/api/training/records/${tr.recordC}/verify`), 200, "verify");
    expectStatus(await officer.post(`/api/training/records/${tr.recordC}/verify`), 409, "verify again");
    const after = mustFind(await providerStaff(), staffC.fullName).summary;
    if (after?.unverifiedManual !== 0 || !(after.completed >= 1)) fail(`after verify ${JSON.stringify(after)}`);
  });

  await check(T, "Region 4 officer verifying a Region 1 record -> 404", async () => {
    expectStatus(
      await admin.post("/api/training/staff", { facilityId: tr.r1, ...staffR1, position: "ASSISTANT", startDate: "2024-01-15" }),
      201,
      "admin adds Region 1 staff"
    );
    const unknownId = `mps-smoke-r1-${RUN}`;
    const csv = `External Id,Email,Content Id,Overall Progress,Completed\n${unknownId},${staffR1.email},${INTRO},50,No\n`;
    const imp = expectStatus(await admin.post("/api/admin/training/import", { csv }), 200, "import");
    const ok = expectStatus(
      await admin.post("/api/admin/training/unmatched/resolve", {
        runId: imp.json.runId,
        index: 0,
        fingerprint: unmatchedFingerprint(unknownId, staffR1.email, INTRO),
        action: "confirm",
      }),
      200,
      "confirm"
    );
    tr.recordR1 = ok.json.recordId ?? fail("no Region 1 record");
    expectStatus(await officer.post(`/api/training/records/${tr.recordR1}/verify`), 404, "officer verify");
    expectStatus(await officer.get(`/api/training/staff?facilityId=${tr.r1}`), 200, "officer list").json.staff.length === 0 ||
      fail("Region 4 officer sees Region 1 staff");
  });

  await check(T, "officer export: CSV of Region 4 only, with the new staff and no emails", async () => {
    const r = expectStatus(await officer.get("/api/training/export"), 200, "export");
    if (!r.contentType.startsWith("text/csv")) fail(`content-type ${r.contentType}`);
    if (!r.text.includes(staffA.fullName) || !r.text.includes(staffC.fullName)) fail("new staff not in the export");
    if (r.text.includes("@")) fail("export contains an email address");
    if (r.text.includes(staffR1.fullName)) fail("export contains Region 1 staff");
    const rows = readCsv(r.text);
    const outside = rows.filter((x) => !isRegion4(x.Region));
    if (outside.length) fail(`${outside.length} rows outside Region 4`);
    const leaked = tr.outOfRegionCentres.filter((name) => r.text.includes(name));
    if (leaked.length) fail(`out-of-region centres in export: ${leaked.join(", ")}`);
    return `${rows.length} rows`;
  });

  await check(T, "mark as left: LEFT and REMOVED; then no edits or certificates", async () => {
    const a = mustFind(await providerStaff(), staffA.fullName);
    const r = expectStatus(await owner.patch(`/api/training/staff/${a.id}`, { status: "LEFT" }), 200, "mark left");
    if (r.json?.status !== "LEFT" || r.json?.trainingState !== "REMOVED") fail(`result ${r.json?.status}/${r.json?.trainingState}`);
    const again = mustFind(await providerStaff(), staffA.fullName);
    if (again.status !== "LEFT" || again.trainingState !== "REMOVED" || !again.endedAt) fail(`list ${again.status}/${again.trainingState}`);
    expectStatus(await owner.patch(`/api/training/staff/${a.id}`, { status: "LEFT" }), 409, "leave twice");
    expectStatus(await owner.post(`/api/training/staff/${a.id}/invite`, { consent: true }), 409, "invite after leaving");
  });

  const tprobe = (name, fn, expected) =>
    check(T, name, async () => {
      const r = await fn();
      expectStatus(r, expected, name);
      return String(r.status);
    });
  const adminRoutes = (c) => [
    () => c.post("/api/admin/training/sync"),
    () => c.post("/api/admin/training/import", { csv: "External Id,Content Id\nx,y\n" }),
    () => c.post("/api/admin/training/unmatched/resolve", { runId: "x", index: 0, fingerprint: "x", action: "dismiss" }),
    () => c.put("/api/admin/training/courses", { id: "x", recommended: true }),
  ];
  const allStatus = async (fns, expected) => {
    const got = [];
    for (const fn of fns) got.push((await fn()).status);
    return { status: got.every((s) => s === expected) ? expected : got.join("/") };
  };
  await tprobe("parent lists training staff -> 403", () => parent.get("/api/training/staff"), 403);
  await tprobe("parent runs a sync -> 403", () => parent.post("/api/admin/training/sync"), 403);
  await tprobe("parent exports -> 403", () => parent.get("/api/training/export"), 403);
  await tprobe("signed-out lists training staff -> 401", () => anon.get("/api/training/staff"), 401);
  await tprobe("signed-out runs a sync -> 401", () => anon.post("/api/admin/training/sync"), 401);
  await tprobe("signed-out exports -> 401", () => anon.get("/api/training/export"), 401);
  await tprobe("officer adds staff -> 403", () => officer.post("/api/training/staff", { facilityId: tr.sunrise ?? "x", fullName: "Probe", position: "COOK", startDate: "2024-01-01" }), 403);
  await tprobe("officer adds a certificate -> 403", () => officer.post("/api/training/records", { staffId: "x", courseId: "x", verifyUrl: "https://www.coursera.org/verify/X" }), 403);
  await tprobe("officer on the admin training routes -> 403", () => allStatus(adminRoutes(officer), 403), 403);
  await tprobe("inspector exports -> 403", () => inspector.get("/api/training/export"), 403);
  await tprobe("inspector on the admin training routes -> 403", () => allStatus(adminRoutes(inspector), 403), 403);
  await tprobe("applicant verifies a certificate -> 403", () => owner.post(`/api/training/records/${tr.recordC ?? "x"}/verify`), 403);
  await tprobe("applicant on the admin training routes -> 403", () => allStatus(adminRoutes(owner), 403), 403);
  await tprobe("applicant exports -> 403", () => owner.get("/api/training/export"), 403);

  // Training pages per role, and the page-level guards.
  const tpage = (name, client, path, expectFn) =>
    check(T, name, async () => {
      const r = await client.get(typeof path === "function" ? path() : path);
      return expectFn(r);
    });
  const ok200 = (mustContain) => (r) => {
    expectStatus(r, 200, "page");
    for (const s of mustContain) if (!r.text.includes(s)) fail(`page lacks "${s}"`);
  };
  const redirectTo = (prefix) => (r) => {
    expectStatus(r, [302, 303, 307, 308], "redirect");
    if (!r.location?.startsWith(prefix)) fail(`Location ${r.location}`);
    return r.location;
  };
  await tpage("provider /applicant/staff", owner, "/applicant/staff", ok200([staffB.fullName]));
  await tpage("officer /regulator/training", officer, "/regulator/training", ok200(["Sunrise Day Care Centre"]));
  await tpage("officer /regulator/training/[Sunrise]", officer, () => `/regulator/training/${tr.sunrise}`, ok200([staffC.fullName]));
  await tpage("officer /regulator/training/[Region 1 centre] -> 404", officer, () => `/regulator/training/${tr.r1}`, (r) => expectStatus(r, 404, "page") && "404");
  await tpage("admin /admin/training", admin, "/admin/training", ok200(["Sync now"]));
  await tpage("inspector assessment shows the Staff training card", inspector, () => `/inspector/assessments/${licensedInspectionId ?? "x"}`, ok200(["Staff training"]));
  await tpage("officer /admin/training -> /regulator", officer, "/admin/training", redirectTo("/regulator"));
  await tpage("parent /regulator/training -> /parent", parent, "/regulator/training", redirectTo("/parent"));
  await tpage("signed-out /applicant/staff -> sign-in", anon, "/applicant/staff", redirectTo("/login"));

  // A disabled account's session stops working. Uses the seeded non-demo
  // officer kezia.persaud@example.com and always re-enables it.
  await check("Guards", "disabling an account ends its session; re-enabling restores sign-in", async () => {
    const KEZIA = "kezia.persaud@example.com";
    const users = expectStatus(await admin.get("/admin/users"), 200, "/admin/users");
    // Next streams the page data in several script chunks; a boundary can fall inside
    // the row, so join the chunks before searching.
    const payload = users.text.replace(/"\]\)<\/script><script>self\.__next_f\.push\(\[1,"/g, "");
    const id = payload.match(/\\"id\\":\\"([a-z0-9]{20,})\\",\\"name\\":\\"[^"\\]*\\",\\"email\\":\\"kezia\.persaud@example\.com/)?.[1];
    if (!id) fail(`${KEZIA} not found on /admin/users`);
    expectStatus(await admin.patch(`/api/admin/users/${id}`, { status: "ACTIVE" }), 200, "ensure active");
    try {
      const kezia = await new Client("kezia").login(KEZIA);
      expectStatus(await kezia.get("/api/training/export"), 200, "export while active");
      const d = expectStatus(await admin.patch(`/api/admin/users/${id}`, { status: "DISABLED" }), 200, "disable");
      if (d.json?.status !== "DISABLED") fail(`status ${d.json?.status}`);
      expectStatus(await kezia.get("/api/training/export"), 401, "old session after disable");
      expectStatus(await kezia.get("/regulator"), [302, 307], "page with old session");
      expectStatus(await new Client("kezia2").post("/api/auth/login", { email: KEZIA, password: PASSWORD }), 401, "sign-in while disabled");
    } finally {
      const e = await admin.patch(`/api/admin/users/${id}`, { status: "ACTIVE" });
      if (e.status !== 200 || e.json?.status !== "ACTIVE") fail(`re-enable failed: ${e.status} ${e.json?.status}`);
    }
    const back = await new Client("kezia3").login(KEZIA);
    expectStatus(await back.get("/api/training/export"), 200, "export after re-enable");
  });

  // ───────── Admin console: settings, audit export, region coverage ─────────
  // Every write is checked for refusals (signed out 401, other roles 403, bad input 400)
  // and for its audit row, read back through the audit export. Values are put back.
  const A = "Admin";
  const money = (n) => `G$${Number(n).toLocaleString("en-US")}`;
  const auditRows = async (query) => {
    const r = expectStatus(await admin.get(`/api/admin/audit/export?${new URLSearchParams(query)}`), 200, "audit export");
    return readCsv(r.text);
  };
  const SETTING = (id, value, reason) => (reason === undefined ? { id, value } : { id, value, reason });

  await check(A, "settings: signed out 401, every other role 403, nothing written", async () => {
    const id = "LICENCE.VALIDITY_MONTHS";
    const before = (await auditRows({ record: "Setting", q: id, action: "WRITE" })).length;
    const body = SETTING(id, 13, `Smoke refusal ${RUN}`);
    expectStatus(await anon.put("/api/admin/settings", body), 401, "signed out");
    for (const c of [provider, officer, inspector, parent]) expectStatus(await c.put("/api/admin/settings", body), 403, c.name);
    const after = (await auditRows({ record: "Setting", q: id, action: "WRITE" })).length;
    if (after !== before) fail(`setting write rows went from ${before} to ${after}`);
    return "401 + 4 x 403";
  });

  await check(A, "settings: bad input 400 (unknown, out of range, not whole, no reason, short reason)", async () => {
    const reason = `Smoke bad input ${RUN}`;
    const cases = [
      ["unknown id", SETTING("NOT.A.SETTING", 1, reason), null],
      ["above maximum", SETTING("LICENCE.VALIDITY_MONTHS", 61, reason), null],
      ["below minimum", SETTING("LICENCE.VALIDITY_MONTHS", 0, reason), null],
      ["not whole", SETTING("LICENCE.VALIDITY_MONTHS", 12.5, reason), null],
      ["text value", SETTING("LICENCE.VALIDITY_MONTHS", "12", reason), null],
      ["no reason", SETTING("LICENCE.VALIDITY_MONTHS", 13), /reason/i],
      ["short reason", SETTING("LICENCE.VALIDITY_MONTHS", 13, "abc"), /reason/i],
    ];
    for (const [what, body, re] of cases) {
      const r = expectStatus(await admin.put("/api/admin/settings", body), 400, what);
      if (re) expectError(r, re, what);
    }
    return `${cases.length} refused`;
  });

  await check(A, "settings: a fee change reaches new applications only, is audited, filed in Change control and put back", async () => {
    const id = "FEE.LICENCE_FEE_HOME_BASED";
    const appA = await newApplication(provider, `Smoke Fee Before ${RUN}`, "R4");
    await uploadAndSubmit(provider, appA);
    const rowsBefore = (await auditRows({ record: "Setting", q: id, action: "WRITE" })).length;
    let target = 54321;
    let r = await admin.put("/api/admin/settings", SETTING(id, target, `Smoke fee change ${RUN}`));
    if (r.status === 400 && /nothing has changed/i.test(r.json?.error ?? "")) {
      target = 54322;
      r = await admin.put("/api/admin/settings", SETTING(id, target, `Smoke fee change ${RUN}`));
    }
    expectStatus(r, 200, "change fee");
    const original = r.json?.before;
    if (typeof original !== "number") fail(`no previous value in the response: ${JSON.stringify(r.json)}`);
    try {
      if (r.json.value !== target) fail(`saved ${r.json.value}, expected ${target}`);
      const ticket = r.json.change;
      if (!/^CHG-\d{4}-\d{4}$/.test(ticket ?? "")) fail(`change ticket ${ticket}`);
      const appB = await newApplication(provider, `Smoke Fee After ${RUN}`, "R4");
      await uploadAndSubmit(provider, appB);
      const pageA = expectStatus(await admin.get(`/regulator/applications/${appA}`), 200, "application A").text;
      const pageB = expectStatus(await admin.get(`/regulator/applications/${appB}`), 200, "application B").text;
      if (!pageA.includes(money(original))) fail(`application submitted before the change does not show ${money(original)}`);
      if (pageA.includes(money(target))) fail(`application submitted before the change shows the new fee ${money(target)}`);
      if (!pageB.includes(money(target))) fail(`application submitted after the change does not show ${money(target)}`);
      const changes = expectStatus(await admin.get("/admin/compliance/changes"), 200, "change control").text;
      if (!changes.includes(ticket)) fail(`${ticket} not listed in Change control`);
      const rowsAfter = await auditRows({ record: "Setting", q: id, action: "WRITE" });
      if (rowsAfter.length !== rowsBefore + 1) fail(`setting write rows went from ${rowsBefore} to ${rowsAfter.length}`);
      if (rowsAfter[0]["Actor email"] !== "admin@demo.gov") fail(`audit actor ${rowsAfter[0]["Actor email"]}`);
      return `${money(original)} -> ${money(target)} (${ticket})`;
    } finally {
      const back = await admin.put("/api/admin/settings", SETTING(id, original, `Smoke revert ${RUN}`));
      if (back.status !== 200) fail(`could not put the fee back to ${original}: ${back.status} ${back.json?.error ?? ""}`);
    }
  });

  await check(A, "audit export: admin gets CSV, signed out 401, officer 403, bad filter 400, each export logged", async () => {
    expectStatus(await anon.get("/api/admin/audit/export"), 401, "signed out");
    expectStatus(await officer.get("/api/admin/audit/export"), 403, "officer");
    expectStatus(await inspector.get("/api/admin/audit/export"), 403, "inspector");
    for (const q of ["from=2026-13-45", "action=NOT_AN_ACTION", "from=2026-12-21&to=2026-12-01", "page=0"]) {
      expectError(expectStatus(await admin.get(`/api/admin/audit/export?${q}`), 400, q), /invalid filter/i, q);
    }
    const logged = (await auditRows({ record: "AuditLog", action: "EXPORT" })).length;
    const r = expectStatus(await admin.get("/api/admin/audit/export"), 200, "export");
    if (!/text\/csv/.test(r.contentType)) fail(`content type ${r.contentType}`);
    const rows = readCsv(r.text);
    if (!rows.length || !("Entry hash" in rows[0])) fail("CSV has no rows or no Entry hash column");
    const now = (await auditRows({ record: "AuditLog", action: "EXPORT" })).length;
    if (now < logged + 2) fail(`export rows went from ${logged} to ${now}`);
    return `${rows.length} rows`;
  });

  await check(A, "region coverage: saved through the audited user update; empty 400; officer 403; put back", async () => {
    const KEZIA = "kezia.persaud@example.com";
    const joined = (t) => t.replace(/"\]\)<\/script><script>self\.__next_f\.push\(\[1,"/g, "");
    const users = joined(expectStatus(await admin.get("/admin/users"), 200, "/admin/users").text);
    const id = users.match(/\\"id\\":\\"([a-z0-9]{20,})\\",\\"name\\":\\"[^"\\]*\\",\\"email\\":\\"kezia\.persaud@example\.com/)?.[1];
    if (!id) fail(`${KEZIA} not found on /admin/users`);
    const regionsOf = async () => {
      const page = joined(expectStatus(await admin.get("/admin/regions"), 200, "/admin/regions").text);
      const m = page.match(new RegExp(`\\\\"id\\\\":\\\\"${id}\\\\",\\\\"name\\\\":\\\\"[^"\\\\]*\\\\",\\\\"roleLabel\\\\":\\\\"[^"\\\\]*\\\\",\\\\"regionIds\\\\":\\[([^\\]]*)\\]`));
      if (!m) fail(`${KEZIA} not in the coverage grid`);
      return [...m[1].matchAll(/R\d+/g)].map((x) => x[0]).sort();
    };
    const original = await regionsOf();
    if (!original.length) fail(`${KEZIA} covers no region`);
    const changed = original.includes("R10") ? (original.length > 1 ? original.filter((r) => r !== "R10") : ["R9", "R10"]) : [...original, "R10"].sort();
    expectStatus(await officer.patch(`/api/admin/users/${id}`, { regionIds: changed }), 403, "officer");
    expectError(expectStatus(await admin.patch(`/api/admin/users/${id}`, { regionIds: [] }), 400, "no regions"), /at least one region/i, "no regions");
    expectStatus(await admin.patch(`/api/admin/users/${id}`, { regionIds: ["R99"] }), 400, "unknown region");
    const rowsBefore = (await auditRows({ record: "User", q: id, action: "WRITE" })).length;
    try {
      expectStatus(await admin.patch(`/api/admin/users/${id}`, { regionIds: changed }), 200, "save coverage");
      const now = await regionsOf();
      if (now.join() !== [...changed].sort().join()) fail(`grid shows ${now.join()} after saving ${changed.join()}`);
      const rowsAfter = (await auditRows({ record: "User", q: id, action: "WRITE" })).length;
      if (rowsAfter !== rowsBefore + 1) fail(`user write rows went from ${rowsBefore} to ${rowsAfter}`);
    } finally {
      const back = await admin.patch(`/api/admin/users/${id}`, { regionIds: original });
      if (back.status !== 200) fail(`could not put regions back: ${back.status}`);
    }
    const restored = await regionsOf();
    if (restored.join() !== original.join()) fail(`regions now ${restored.join()}, expected ${original.join()}`);
    return `${original.join(",")} -> ${changed.join(",")} -> back`;
  });

  // ───────── report ─────────
  const w = Math.max(...results.map((r) => r.group.length + r.name.length + 3));
  console.log("Result  " + "Check".padEnd(w) + "  Detail");
  console.log("------  " + "-".repeat(w) + "  ------");
  for (const r of results) {
    console.log(`${r.ok ? "PASS  " : "FAIL  "}  ${`${r.group}: ${r.name}`.padEnd(w)}  ${r.detail}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error("Smoke test crashed:", e);
  process.exit(1);
});
