#!/usr/bin/env node
// End-to-end smoke test against a running server (dev or production).
//
//   BASE_URL=http://localhost:4018 npm run smoke
//
// Signs in as each demo role, checks key pages, probes role and region
// guards, and runs the main workflows through the real API:
//   - licensing to LICENSED with a CPA number, and a failed assessment
//   - subsidy apply and approve
//   - adoption submit and one stage move
// It creates its own records (a new provider application, a newly
// registered parent), so it can be re-run; it does write to the database,
// so run `npm run db:reset` afterwards for a clean demo.
// Prints a pass/fail table and exits non-zero on any failure.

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
    return { status: res.status, json, text, location: res.headers.get("location") };
  }

  get(path, headers) {
    return this.req("GET", path, undefined, headers);
  }

  post(path, body, headers) {
    return this.req("POST", path, body ?? {}, headers);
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

// ───────────────────────── page checks ─────────────────────────

const PAGES = {
  public: [null, ["/", "/search", "/adoption", "/login", "/register", "/help"]],
  provider: ["applicant@demo.gov", ["/applicant", "/applicant/apply"]],
  officer: [
    "regulator@demo.gov",
    ["/regulator", "/regulator/applications", "/regulator/inspections", "/regulator/licenses", "/regulator/subsidy", "/regulator/adoption", "/regulator/referrals", "/regulator/protection", "/regulator/reports"],
  ],
  inspector: ["inspector@demo.gov", ["/inspector", "/inspector/schedule", "/inspector/history"]],
  parent: ["parent@demo.gov", ["/parent", "/parent/subsidy", "/parent/subsidy/apply", "/adoption/track", "/adoption/apply"]],
  admin: ["admin@demo.gov", ["/admin", "/admin/fees", "/admin/regions", "/admin/compliance", "/admin/compliance/audit", "/regulator"]],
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
  let r = await provider.post(`/api/applications/${id}/submit`);
  if (r.status === 400 && Array.isArray(r.json?.missing)) {
    for (const d of r.json.missing) {
      expectStatus(
        await provider.post(`/api/applications/${id}/documents`, { kind: d.code, fileName: `${d.code.toLowerCase()}.pdf`, sizeBytes: 1024 }),
        200,
        `upload ${d.code}`
      );
    }
    r = await provider.post(`/api/applications/${id}/submit`);
  }
  expectStatus(r, 200, "submit application");
}

async function toAssessmentScheduled(officer, inspector, id) {
  expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "UNDER_REVIEW", claimAsReviewer: true }), 200, "start review");
  expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "EXTERNAL_CHECKS" }), 200, "external checks");
  for (const agency of ["FIRE_SERVICE", "PUBLIC_HEALTH"]) {
    expectStatus(await officer.post(`/api/applications/${id}/checks`, { agency, result: "PASSED", reference: `SMOKE-${agency}` }), 200, `${agency} check`);
  }
  expectStatus(await officer.post(`/api/applications/${id}/transition`, { toStatus: "REGISTERED" }), 200, "register");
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
  const byRole = { public: anon, provider, officer, inspector, parent, admin };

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
  await check("Licensing", "provider applies, officer reviews, inspector passes, officer issues licence", async () => {
    const id = await newApplication(provider, licensedName, "R4");
    licensedAppId = id;
    await uploadAndSubmit(provider, id);
    const inspectionId = await toAssessmentScheduled(officer, inspector, id);
    const out = expectStatus(await inspector.post(`/api/inspections/${inspectionId}`, { outcome: "PASSED", note: "Smoke test" }), 200, "record outcome");
    if (out.json?.status !== "ASSESSMENT_COMPLETE") fail(`outcome status ${out.json?.status}`);
    const iss = expectStatus(await officer.post(`/api/applications/${id}/issue`, { kind: "FULL" }), 200, "issue licence");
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
