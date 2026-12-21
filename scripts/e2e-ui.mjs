#!/usr/bin/env node
// Browser end-to-end test: clicks through the main workflows of the portal as
// real users, for all five roles, through the real UI (forms, dialogs, wizards).
//
//   BASE_URL=http://localhost:4000 npm run e2e:ui
//
// Uses playwright-core (not @playwright/test). Override its location with
// PLAYWRIGHT_CORE (a path to the package folder or its index.mjs) and the
// browser with CHROMIUM_PATH. Screenshots of failed steps go to E2E_SHOTS.
//
// Every step also fails on a browser console error, an uncaught page error, a
// same-origin response >= 500, or a Next.js error screen.
// Run it on a freshly reset database: it checks that the default demo provider
// (applicant@demo.gov) and the demo parent start empty (E2E_ALLOW_DIRTY=1 skips
// those checks). It writes records (applications, staff, invites); reset the
// database after.

import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = (process.env.BASE_URL || "http://localhost:4000").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const PASSWORD = "demo1234";
const RUN = Date.now().toString(36);
const LOCALAPPDATA = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const SHOTS =
  process.env.E2E_SHOTS ||
  path.join(LOCALAPPDATA, "Temp", "claude", "s", "774260740536", "scratchpad", "e2e-ui");
const DEFAULT_PW = path.join(LOCALAPPDATA, "npm-cache", "_npx", "9833c18b2d85bc59", "node_modules", "playwright-core");
const CHROMIUM =
  process.env.CHROMIUM_PATH ||
  path.join(LOCALAPPDATA, "ms-playwright", "chromium_headless_shell-1248", "chrome-headless-shell-win64", "chrome-headless-shell.exe");
const NAV_TIMEOUT = 180_000; // the first hit on a dev server compiles the page
const T = 30_000; // default wait for an element
const DIRTY_OK = process.env.E2E_ALLOW_DIRTY === "1";

async function loadPlaywright() {
  const spec = process.env.PLAYWRIGHT_CORE || DEFAULT_PW;
  const file = spec.endsWith(".mjs") || spec.endsWith(".js") ? spec : path.join(spec, "index.mjs");
  try {
    return await import(pathToFileURL(file).href);
  } catch {
    const require = createRequire(import.meta.url);
    return require(spec.endsWith(".mjs") ? path.dirname(spec) : spec);
  }
}

// ── Harness ─────────────────────────────────────────────────────────────

const results = [];
let problems = []; // console errors, page errors, 5xx responses for the current step
let currentPage = null;

function watch(page) {
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console error: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => problems.push(`page error: ${String(e.message || e).slice(0, 300)}`));
  page.on("response", (r) => {
    try {
      if (r.status() >= 500 && new URL(r.url()).origin === ORIGIN) problems.push(`HTTP ${r.status()} ${r.url()}`);
    } catch {
      /* ignore */
    }
  });
  page.setDefaultTimeout(T);
  page.setDefaultNavigationTimeout(NAV_TIMEOUT);
}

async function errorScreen(page) {
  if (!page || page.isClosed()) return null;
  return page
    .evaluate(() => {
      const portal = document.querySelector("nextjs-portal");
      const root = portal && portal.shadowRoot;
      if (root && root.querySelector("[data-nextjs-dialog], [data-nextjs-toast-errors]")) {
        return "Next.js error overlay: " + (root.textContent || "").replace(/\s+/g, " ").slice(0, 200);
      }
      const text = document.body ? document.body.innerText : "";
      if (/Application error: a (client|server)-side exception/i.test(text)) return "Next.js application error screen";
      if (/Unhandled Runtime Error/.test(text)) return "Unhandled Runtime Error";
      if (/^\s*Internal Server Error\s*$/.test(text)) return "Internal Server Error page";
      const h1 = document.querySelector("h1");
      if (h1 && /^(404|500)$/.test(h1.textContent.trim())) return `Error page ${h1.textContent.trim()} at ${location.pathname}`;
      return null;
    })
    .catch(() => null);
}

async function step(name, fn) {
  problems = [];
  const started = Date.now();
  let error = null;
  try {
    await fn();
    if (currentPage) {
      await currentPage.waitForTimeout(250);
      const screen = await errorScreen(currentPage);
      if (screen) error = new Error(screen);
    }
  } catch (e) {
    error = e;
  }
  if (!error && problems.length) error = new Error(problems.join(" | "));
  const ms = Date.now() - started;
  if (error) {
    const extra = problems.length && !String(error.message).includes(problems[0]) ? ` | ${problems.join(" | ")}` : "";
    const msg = String(error.message || error).split("\n")[0].slice(0, 500) + extra;
    let shot = "";
    if (currentPage && !currentPage.isClosed()) {
      fs.mkdirSync(SHOTS, { recursive: true });
      shot = path.join(SHOTS, `${String(results.length + 1).padStart(3, "0")}-${name.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)}.png`);
      await currentPage.screenshot({ path: shot, fullPage: true }).catch(() => (shot = ""));
    }
    results.push({ name, ok: false, msg, ms });
    console.log(`FAIL  ${name} (${ms} ms)\n      ${msg}${shot ? `\n      screenshot: ${shot}` : ""}`);
    if (currentPage) console.log(`      at ${currentPage.url()}`);
  } else {
    results.push({ name, ok: true, ms });
    console.log(`PASS  ${name} (${ms} ms)`);
  }
  problems = [];
  return !error;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

/** Navigate and wait until the page and its data have settled. */
async function go(page, url) {
  const res = await page.goto(url, { waitUntil: "domcontentloaded" });
  await settle(page);
  return res;
}

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: NAV_TIMEOUT }).catch(() => {});
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);

async function newRolePage(browser, role) {
  const context = await browser.newContext({ baseURL: BASE, acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  watch(page);
  page.role = role;
  return page;
}

async function apiLogin(page, email) {
  const r = await page.request.post("/api/auth/login", { data: { email, password: PASSWORD } });
  assert(r.status() === 200, `sign-in for ${email} answered ${r.status()}`);
}

/** Choose an option in a Radix Select by its trigger id. */
async function radixSelect(page, triggerId, optionText) {
  await page.locator(`#${triggerId}`).click();
  const opt = page.getByRole("option", { name: optionText }).first();
  await opt.click();
}

/** Wait for a toast (sonner) or status message containing text. */
async function expectText(page, text, timeout = T) {
  await page.getByText(text).first().waitFor({ state: "visible", timeout });
}

/** Pick an option of a Choice group (visually hidden radio inside a label) by clicking its label, as a user does. */
async function choose(scope, label) {
  await scope.locator("label").filter({ hasText: exact(label) }).first().click();
}

function isoDaysAgo(n) {
  const d = new Date(Date.now() - n * 86400000);
  return d.toISOString().slice(0, 10);
}

// ── Shared state between workflows ─────────────────────────────────────

const S = {
  centreName: `E2E Centre ${RUN}`,
  caseNumber: null,
  appId: null,
  staffName: `E2E Staff ${RUN}`,
  staffEmail: `e2e.staff.${RUN}@example.com`,
  csvStaffName: `E2E Roster ${RUN}`,
  parentEmail: `e2e.parent.${RUN}@example.com`,
  inviteEmail: `e2e.officer.${RUN}@example.com`,
};

// ── Workflows ──────────────────────────────────────────────────────────

async function publicWorkflows(browser) {
  const page = await newRolePage(browser, "public");
  currentPage = page;

  await step("public: home page shows agency and quick start", async () => {
    await go(page, "/");
    await page.getByRole("heading", { level: 1, name: "Childcare and Protection Agency" }).waitFor();
    await page.getByRole("heading", { name: "Quick start" }).waitFor();
  });

  await step("public: Services from the header", async () => {
    await page.getByRole("banner").getByRole("link", { name: "Services", exact: true }).first().click();
    await page.waitForURL("**/services");
    await page.getByRole("heading", { level: 1, name: "Our services" }).waitFor();
  });

  const services = [
    { learn: 0, h1: "Childcare subsidy", primary: "Apply for the subsidy", dest: /\/(login|parent\/subsidy\/apply)/ },
    { learn: 1, h1: "Licence a day care centre", primary: "Start an application", dest: /\/register\?as=APPLICANT/ },
    { learn: 2, h1: "Adopt a child", primary: "Start an application", dest: /\/(login|adoption\/apply)/ },
    { learn: 3, h1: "Become a foster parent", primary: "Start an application", dest: /\/(login|adoption\/apply)/ },
  ];
  for (const s of services) {
    await step(`public: service page "${s.h1}" and its main buttons`, async () => {
      await go(page, "/services");
      await page.getByRole("link", { name: "Learn more" }).nth(s.learn).click();
      await page.getByRole("heading", { level: 1, name: s.h1 }).waitFor();
      const secondary = page.getByRole("main").getByRole("link", { name: /^(My applications|Track my application)$/ }).first();
      const secondaryHref = await secondary.getAttribute("href");
      await page.getByRole("main").getByRole("link", { name: s.primary }).first().click();
      await page.waitForURL(s.dest);
      await settle(page);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      await page.goBack();
      await page.getByRole("heading", { level: 1, name: s.h1 }).waitFor();
      await page.getByRole("main").locator(`a[href="${secondaryHref}"]`).first().click();
      await page.waitForURL((u) => u.pathname !== new URL(page.url()).pathname || true);
      await settle(page);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
    });
  }

  await step("public: Articles → open an article", async () => {
    await go(page, "/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Articles" }).click();
    await page.waitForURL("**/articles");
    await page.getByRole("link", { name: "Settling your child into day care" }).first().click();
    await page.waitForURL("**/articles/settling-into-day-care");
    await page.getByRole("heading", { level: 1, name: "Settling your child into day care" }).waitFor();
  });

  await step("public: search directory, filter by region, open a centre", async () => {
    await go(page, "/");
    await page.getByRole("link", { name: "Find a licensed day care" }).first().click();
    await page.waitForURL("**/search");
    await page.locator("#search-region").selectOption({ label: /Region 4 ·/ }).catch(async () => {
      const value = await page.locator("#search-region option", { hasText: "Region 4 ·" }).first().getAttribute("value");
      await page.locator("#search-region").selectOption(value);
    });
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.waitForURL(/region=4/);
    await settle(page);
    const card = page.getByRole("link", { name: /Sunrise Day Care Centre/ }).first();
    await card.waitFor();
    const cards = await page.locator('main a[href^="/search/"]').allInnerTexts();
    assert(cards.length > 0, "no centres listed for Region 4");
    const outside = cards.filter((t) => !/Region 4\b/.test(t));
    assert(outside.length === 0, `Region 4 filter lists centres from other regions: ${outside.map((t) => t.slice(0, 60)).join("; ")}`);
    await card.click();
    await page.waitForURL(/\/search\/[a-z0-9]+/);
    await page.getByRole("heading", { level: 1, name: /Sunrise Day Care Centre/ }).waitFor();
  });

  await step("public: report a concern form submits", async () => {
    await go(page, "/");
    await page.getByRole("main").getByRole("link", { name: "Report a concern" }).first().click();
    await page.waitForURL("**/public/report-concern");
    await page.locator("#rc-age").fill("6");
    const value = await page.locator("#rc-region option", { hasText: "Region 4" }).first().getAttribute("value");
    await page.locator("#rc-region").selectOption(value);
    await page.locator("#rc-where").fill("Near the market, Bel Air");
    await page.locator("#rc-what").fill(`E2E test report ${RUN}: child seen alone late at night several times this week.`);
    await page.getByLabel("Report anonymously").click();
    await page.getByRole("button", { name: "Submit report" }).click();
    await expectText(page, /received|thank you|reference/i);
  });

  await step("public: register a new parent account, then sign out", async () => {
    await go(page, "/");
    await page.getByRole("link", { name: "Create an account" }).last().click();
    await page.waitForURL(/\/register/);
    await page.getByRole("button", { name: "Parent", exact: true }).click();
    await page.locator("#register-name").fill(`E2E Parent ${RUN}`);
    await page.locator("#register-email").fill(S.parentEmail);
    await page.locator("#register-password").fill("Demo-pass-1234");
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL(/\/parent/, { timeout: NAV_TIMEOUT });
    await settle(page);
    S.parentRegistered = true;
    await page.getByRole("button", { name: /^Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/parent"));
    await settle(page);
    await page.getByRole("button", { name: "Sign in", exact: true }).or(page.getByRole("link", { name: "Sign in", exact: true })).first().waitFor();
    const me = await page.request.get("/parent", { maxRedirects: 0 });
    assert(me.status() >= 300 && me.status() < 400, `after sign-out /parent answered ${me.status()}, not a redirect to sign in`);
  });

  await page.context().close();
}

async function providerWorkflows(browser) {
  const page = await newRolePage(browser, "provider");
  currentPage = page;

  await step("provider: sign in through the form", async () => {
    await go(page, "/login");
    await page.locator("#login-email").fill("applicant@demo.gov");
    await page.locator("#login-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/applicant", { timeout: NAV_TIMEOUT });
    await page.getByRole("heading", { level: 1, name: /Welcome, Michelle/ }).waitFor();
  });

  await step("provider: the default demo provider starts with no applications (reset the database first)", async () => {
    if (DIRTY_OK) return;
    const main = page.getByRole("main");
    await main.getByText("No applications yet").waitFor();
    assert((await main.getByText(/CPA-LC-\d{4}-\d{4,}/).count()) === 0, "the empty provider dashboard lists a case number");
    assert((await page.getByRole("region", { name: "Continue your draft" }).count()) === 0, "the empty provider has a saved draft");
  });

  await step("provider: Back after signing in does not show the sign-in form", async () => {
    await page.goBack().catch(() => {});
    await settle(page);
    const onForm = await page.locator("#login-email").count();
    assert(onForm === 0, `Back returned to the sign-in form (${page.url()})`);
    await go(page, "/applicant");
  });

  // Save a draft on the Centre step, leave, and resume from the dashboard card.
  await step("provider: save a wizard draft, leave, Continue your draft resumes it", async () => {
    await go(page, "/applicant");
    await page.getByRole("main").getByRole("link", { name: "Apply for a licence" }).first().click();
    await page.waitForURL("**/applicant/apply");
    await settle(page);
    // A draft left by an earlier run is offered first; start again if so.
    const startAgain = page.getByRole("button", { name: "Start again" });
    if (await startAgain.count()) {
      await startAgain.first().click();
      await page.getByRole("dialog").getByRole("button", { name: "Start again" }).click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    }
    await page.getByRole("button", { name: "Day care centre", exact: true }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#w-name").waitFor();
    await page.getByRole("button", { name: "Fill this step with sample data" }).click();
    await page.locator("#w-name").fill(S.centreName);
    await page.getByRole("button", { name: /^Save draft/ }).click();
    await expectText(page, /Saved|Draft saved/);
    await go(page, "/applicant");
    const card = page.getByRole("region", { name: "Continue your draft" });
    await card.waitFor();
    await card.getByRole("link", { name: /Continue/ }).click();
    await page.waitForURL("**/applicant/apply**");
    await settle(page);
    await page.locator("#w-name").waitFor();
    const name = await page.locator("#w-name").inputValue();
    assert(name === S.centreName, `resumed draft has centre name "${name}", expected "${S.centreName}"`);
  });

  await step("provider: licence wizard to submit with sample data and sample files", async () => {
    // Continue from the resumed Centre step.
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#w-capacity").waitFor();
    await page.getByRole("button", { name: "Fill this step with sample data" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#w-phone").waitFor();
    await page.getByRole("button", { name: "Fill this step with sample data" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Upload the sample PDF for every empty document field" }).click();
    await expectText(page, /(\d+) of \1 added/);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText(S.centreName).first().waitFor();
    await page.getByRole("button", { name: "Submit application" }).click();
    await page.waitForURL(/\/applicant\/applications\/[a-z0-9]+$/, { timeout: NAV_TIMEOUT });
    await settle(page);
    S.appId = page.url().split("/").pop();
    await page.getByRole("heading", { level: 1, name: S.centreName }).waitFor();
    const text = await page.getByRole("main").innerText();
    const m = /CPA-LC-\d{4}-\d{4,}/.exec(text);
    assert(m, "the submitted application page shows no CPA-LC case number");
    S.caseNumber = m[0];
  });

  await step("provider: new application is listed on the dashboard and opens", async () => {
    await go(page, "/applicant");
    const row = page.getByRole("main").locator("section, li, article, div.card").filter({ hasText: S.centreName }).last();
    await row.waitFor();
    assert((await page.getByRole("main").getByText(S.caseNumber).count()) > 0, `dashboard does not show ${S.caseNumber}`);
    await page.locator(`a[href="/applicant/applications/${S.appId}"]`).first().click();
    await page.waitForURL(`**/applicant/applications/${S.appId}`);
    await page.getByRole("heading", { level: 1, name: S.centreName }).waitFor();
  });

  // Staff steps run as the second demo provider, who owns Sunrise. That account is not in
  // the demo picker, so sign in through the email and password form.
  await step("provider with centres: not in the demo picker; email sign-in lists the seeded centres", async () => {
    await page.context().clearCookies();
    await go(page, "/login");
    const picker = page.getByRole("region", { name: "Try the demonstration" });
    await picker.getByRole("button", { name: "Provider", exact: true }).waitFor();
    assert((await picker.getByRole("button", { name: /centres/i }).count()) === 0, "the demo picker still offers a provider with centres");
    await page.locator("#login-email").fill("centres@demo.gov");
    await page.locator("#login-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/applicant", { timeout: NAV_TIMEOUT });
    await page.getByRole("heading", { level: 1, name: /Welcome, Savitri/ }).waitFor();
    const main = page.getByRole("main");
    for (const name of ["Discovery Kids Centre", "Kaieteur Kids Day Care Centre", "Sunrise Day Care Centre"]) {
      await main.getByText(name).first().waitFor();
    }
  });

  await step("provider: staff page → add a staff member", async () => {
    await go(page, "/applicant");
    await page.getByRole("navigation").getByRole("link", { name: "Staff and training" }).first().click();
    await page.waitForURL("**/applicant/staff");
    const section = page.getByRole("region", { name: "Sunrise Day Care Centre" });
    await section.getByRole("button", { name: "Add staff" }).first().click();
    const dlg = page.getByRole("dialog", { name: "Add staff" });
    await dlg.locator("#st-name").fill(S.staffName);
    await dlg.locator("#st-email").fill(S.staffEmail);
    await radixSelect(page, "st-position", "Caregiver");
    await dlg.locator("#st-start").fill(isoDaysAgo(30));
    await dlg.getByRole("button", { name: /^(Add staff|Save)/ }).last().click();
    await dlg.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: S.staffName, exact: true }).waitFor();
  });

  await step("provider: roster CSV template downloads and a CSV uploads", async () => {
    const section = page.getByRole("region", { name: "Sunrise Day Care Centre" });
    await section.getByRole("button", { name: "Upload CSV" }).click();
    const dlg = page.getByRole("dialog");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      dlg.getByRole("link", { name: "Download template" }).click(),
    ]);
    const tmpl = fs.readFileSync(await download.path(), "utf8");
    assert(/Full name,Email,Phone,Position,Start date/.test(tmpl), `template header is "${tmpl.trim()}"`);
    const csv = `${tmpl.trim()}\r\n${S.csvStaffName},,,Assistant,${isoDaysAgo(60)}\r\n`;
    await dlg.locator("#st-file").setInputFiles({ name: "roster.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await dlg.getByRole("button", { name: "Upload", exact: true }).click();
    await dlg.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: S.csvStaffName, exact: true }).waitFor();
  });

  await step("provider: invite a staff member with consent", async () => {
    await page.getByRole("button", { name: `Actions for ${S.staffName}` }).click();
    await page.getByRole("menuitem", { name: "Invite", exact: true }).click();
    const dlg = page.getByRole("dialog", { name: "Invite to Coursera" });
    await dlg.getByRole("button", { name: "Send invite" }).click();
    await dlg.getByRole("alert").filter({ hasText: /consent/i }).waitFor();
    await dlg.locator("#st-consent").click();
    await dlg.getByRole("button", { name: "Send invite" }).click();
    await dlg.waitFor({ state: "hidden" });
    await expectText(page, `Invite sent to ${S.staffName}`);
  });

  await step("provider: add a certificate", async () => {
    await page.getByRole("button", { name: `Actions for ${S.staffName}` }).click();
    await page.getByRole("menuitem", { name: "Add certificate" }).click();
    const dlg = page.getByRole("dialog");
    await page.locator("#st-course").click();
    await page.getByRole("option").first().click();
    await dlg.locator("#st-verify").fill(`https://coursera.org/verify/E2E${RUN.toUpperCase()}`);
    await dlg.getByRole("button", { name: "Add certificate" }).click();
    await dlg.waitFor({ state: "hidden" });
  });

  await step("provider: mark a staff member as left", async () => {
    await page.getByRole("button", { name: `Actions for ${S.csvStaffName}` }).click();
    await page.getByRole("menuitem", { name: "Mark as left" }).click();
    const dlg = page.getByRole("dialog", { name: /Mark as left/ });
    await dlg.getByRole("button", { name: /Mark as left/ }).click();
    await dlg.waitFor({ state: "hidden" });
    await expectText(page, `${S.csvStaffName} marked as left`);
    await page.getByRole("button", { name: `Actions for ${S.csvStaffName}` }).waitFor({ state: "detached", timeout: 15_000 })
      .catch(() => { throw new Error("staff marked as left still shows as active with actions"); });
  });

  await page.context().close();
}

/** A wizard may open on a draft saved by an earlier run: start again from a clean form. */
async function startCleanIfDraft(page) {
  await settle(page);
  const again = page.getByRole("button", { name: "Start again" });
  if (await again.count()) {
    await again.first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Start again" }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
}

async function fillSampleStep(page) {
  await page.getByRole("button", { name: "Fill this step with sample data" }).click();
  await page.waitForTimeout(150);
}

async function parentWorkflows(browser) {
  const page = await newRolePage(browser, "parent");
  currentPage = page;

  await step("parent: sign in with the demo persona picker", async () => {
    await go(page, "/login");
    await page.getByRole("region", { name: "Try the demonstration" }).getByRole("button", { name: "Parent", exact: true }).click();
    await page.waitForURL("**/parent", { timeout: NAV_TIMEOUT });
    await page.getByRole("heading", { level: 1, name: /Welcome, Candace/ }).waitFor();
  });

  await step("parent: the demo parent starts with no subsidy, adoption or foster cases (reset the database first)", async () => {
    if (DIRTY_OK) return;
    const main = page.getByRole("main");
    await main.getByRole("link", { name: "Apply for the childcare subsidy" }).waitFor();
    await main.getByRole("link", { name: /Apply to adopt or foster/ }).waitFor();
    assert((await main.getByRole("heading", { name: "Your subsidy" }).count()) === 0, "the demo parent has a subsidy case");
  });

  // The applications are made as the parent registered in the public workflow,
  // which keeps the demo parent empty and the test re-runnable. Reached through
  // Switch account.
  await step("parent: switch account to the newly registered parent", async () => {
    if (!S.parentRegistered) {
      const r = await page.request.post("/api/auth/register", {
        data: { name: `E2E Parent ${RUN}`, email: S.parentEmail, password: "Demo-pass-1234", role: "PARENT" },
      });
      assert(r.ok(), `registering ${S.parentEmail} answered ${r.status()}`);
      S.parentRegistered = true;
      await go(page, "/parent");
    }
    await page.getByRole("button", { name: /^Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Switch account" }).click();
    await page.waitForURL(/\/login/);
    await settle(page);
    await page.locator("#login-email").fill(S.parentEmail);
    await page.locator("#login-password").fill("Demo-pass-1234");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/parent", { timeout: NAV_TIMEOUT });
    await page.getByRole("heading", { level: 1, name: /Welcome, E2E/ }).waitFor();
  });

  await step("parent: childcare subsidy application end to end", async () => {
    await page.getByRole("main").getByRole("link", { name: "Apply for the childcare subsidy" }).first().click();
    await page.waitForURL("**/parent/subsidy/apply");
    await startCleanIfDraft(page);
    await page.locator("#phone").waitFor();
    await fillSampleStep(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await fillSampleStep(page);
    await page.getByRole("button", { name: "Continue" }).click();
    // The centre step's sample fill picks a Region 4 centre, so the demo officer gets the case.
    await fillSampleStep(page);
    assert((await page.locator("#region").inputValue()) === "R4", "sample fill did not choose a Region 4 centre");
    const chosen = page.getByRole("radiogroup", { name: "Licensed centres" }).getByRole("radio", { checked: true });
    assert((await chosen.count()) === 1, "sample fill did not choose a centre");
    const centreName = (await page.locator(`#${await chosen.getAttribute("aria-labelledby")}`).innerText()).trim();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Upload the sample PDF for every empty document field" }).click();
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText(centreName).first().waitFor();
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await page.waitForURL(/\/parent\/subsidy\/[a-z0-9]+\?submitted=1/, { timeout: NAV_TIMEOUT });
    await settle(page);
    const text = await page.getByRole("main").innerText();
    const m = /CPA-SUB-\d{4}-\d+/.exec(text);
    assert(m, "the submitted subsidy page shows no CPA-SUB case number");
    S.subsidyNumber = m[0];
    S.subsidyId = new URL(page.url()).pathname.split("/").pop();
  });

  await step("parent: new subsidy case shows on My applications and the dashboard", async () => {
    await go(page, "/parent");
    await page.getByRole("navigation").getByRole("link", { name: "Subsidy", exact: true }).first().click();
    await page.waitForURL("**/parent/subsidy");
    await page.getByRole("main").getByText(S.subsidyNumber).first().waitFor();
    await page.getByRole("main").locator(`a[href="/parent/subsidy/${S.subsidyId}"]`).first().click();
    await page.waitForURL(`**/parent/subsidy/${S.subsidyId}`);
    await page.getByRole("main").getByText(S.subsidyNumber).first().waitFor();
    await go(page, "/parent");
    await page.getByRole("main").getByText(S.subsidyNumber).first().waitFor();
  });

  await step("parent: adoption application end to end", async () => {
    await go(page, "/parent");
    await page.getByRole("navigation").getByRole("link", { name: "Adoption and foster care" }).first().click();
    await page.waitForURL("**/adoption/track");
    await page.getByRole("main").getByRole("link", { name: /^(New application|Apply to adopt or foster)$/ }).first().click();
    await page.waitForURL("**/adoption/apply**");
    await startCleanIfDraft(page);
    // The first step's sample fill picks Adoption, Region 4 (the demo officer's region) and Married.
    await fillSampleStep(page);
    assert((await page.locator("#w-region").inputValue()) === "R4", "sample fill did not choose Region 4");
    assert((await page.locator("#w-marital").inputValue()) === "MARRIED", "sample fill did not choose Married");
    assert(
      (await page.getByRole("button", { name: "Adoption", exact: true }).getAttribute("aria-pressed")) === "true",
      "sample fill did not choose Adoption"
    );
    await page.getByRole("button", { name: "Continue" }).click();
    for (let i = 1; i <= 4; i++) {
      await fillSampleStep(page);
      await page.getByRole("button", { name: "Continue" }).click();
      await page.waitForTimeout(200);
    }
    await page.getByRole("button", { name: "Upload the sample PDF for every empty document field" }).click();
    await page.getByRole("button", { name: "Upload the sample PDF for every empty document field" }).waitFor({ state: "visible" });
    await page.waitForTimeout(500);
    await fillSampleStep(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#decl-a").check();
    await page.locator("#decl-b").check();
    await page.getByRole("button", { name: "Submit application" }).click();
    await page.getByRole("status").filter({ hasText: "Application sent" }).waitFor({ timeout: NAV_TIMEOUT });
    const ref = (await page.locator("p.font-mono").first().innerText()).trim();
    assert(/^CPA-/.test(ref), `adoption case number looks wrong: "${ref}"`);
    S.adoptionRef = ref;
  });

  await step("parent: adoption track page shows the new application", async () => {
    await page.getByRole("link", { name: /My applications|Track/ }).first().click();
    await page.waitForURL("**/adoption/track");
    await settle(page);
    await page.getByRole("main").getByText(S.adoptionRef).first().waitFor();
  });

  await page.context().close();
}

async function officerWorkflows(browser) {
  const page = await newRolePage(browser, "officer");
  currentPage = page;

  await step("officer: sign in", async () => {
    await apiLogin(page, "regulator@demo.gov");
    await go(page, "/regulator");
    await page.getByRole("heading", { level: 1, name: /Welcome/ }).waitFor();
  });

  await step("officer: sees the parent's new adoption application (Region 4)", async () => {
    if (!S.adoptionRef) return; // parent workflow not run
    await go(page, "/regulator/adoption");
    // The list renders a mobile card and a table row per case; wait for the one that is shown.
    await page.getByRole("main").getByText(S.adoptionRef, { exact: true }).locator("visible=true").first().waitFor();
    await go(page, "/regulator");
  });

  await step("officer: work queue → open the provider's new application", async () => {
    assert(S.appId, "no application from the provider workflow");
    await page.getByRole("tab", { name: /^New/ }).first().click();
    await page.getByRole("link", { name: `Open ${S.centreName}` }).first().click();
    await page.waitForURL(`**/regulator/applications/${S.appId}`);
    await page.getByRole("heading", { level: 1, name: S.centreName }).waitFor();
  });

  async function confirm(testId, fill) {
    await page.getByTestId(testId).click();
    const dlg = page.getByRole("dialog");
    await dlg.waitFor();
    if (fill) await fill(dlg);
    await page.getByTestId(`${testId}-confirm`).click();
    await dlg.waitFor({ state: "hidden", timeout: NAV_TIMEOUT });
    await settle(page);
  }

  await step("officer: start review", async () => {
    await confirm("act-start-review");
    await page.getByTestId("act-send-checks").waitFor();
  });

  await step("officer: request documents is offered while in review", async () => {
    await page.getByTestId("act-request-docs").waitFor();
  });

  await step("officer: accept every document", async () => {
    const docs = page.locator('section[aria-label="Documents"]');
    const accept = () => docs.getByRole("button", { name: /^Accept / });
    for (let guard = 0; guard < 40 && (await accept().count()) > 0; guard++) {
      const before = await accept().count();
      await accept().first().click();
      for (let i = 0; i < 100 && (await accept().count()) >= before; i++) await page.waitForTimeout(150);
      assert((await accept().count()) < before, "accepting a document did not update the list");
    }
    assert((await accept().count()) === 0, "documents are still waiting to be accepted");
    await docs.getByText("Accepted").first().waitFor();
  });

  await step("officer: send for Fire and health checks", async () => {
    await confirm("act-send-checks");
    await page.getByTestId("act-record-check").waitFor();
  });

  await step("officer: record Fire Service Passed", async () => {
    await confirm("act-record-check", async (dlg) => {
      await dlg.locator("#check-agency").selectOption("FIRE_SERVICE");
      await choose(dlg, "Passed");
      await dlg.locator("#check-ref").fill(`E2E-${RUN}-GFS`);
    });
    await page.getByTestId("change-check-FIRE_SERVICE").waitFor();
  });

  await step("officer: record public health Failed with a note; Record check result is then disabled", async () => {
    await confirm("act-record-check", async (dlg) => {
      const agencies = await dlg.locator("#check-agency option").evaluateAll((os) => os.map((o) => o.value));
      assert(agencies.join() === "PUBLIC_HEALTH", `only public health should be offered, got ${agencies.join()}`);
      await choose(dlg, "Failed");
      await dlg.locator("#check-note").fill("Kitchen sink has no hot water.");
    });
    await page.getByTestId("change-check-PUBLIC_HEALTH").waitFor();
    assert(await page.getByTestId("act-record-check").isDisabled(), "Record check result is still enabled with every check recorded");
    assert((await page.getByTestId("act-register").count()) === 0, "Register offered with a failed check");
  });

  await step("officer: Change result on public health to Passed with a reason", async () => {
    await confirm("change-check-PUBLIC_HEALTH", async (dlg) => {
      await choose(dlg, "Passed");
      await dlg.locator("#change-PUBLIC_HEALTH-reason").fill("Re-inspected: hot water fixed.");
    });
    await page.getByRole("main").getByText(/Changed by/).first().waitFor();
    await page.getByTestId("act-register").waitFor();
  });

  await step("officer: register the centre", async () => {
    await confirm("act-register");
    await page.getByTestId("act-schedule").waitFor();
  });

  await step("officer: schedule an assessment for Trevor Alleyne", async () => {
    await confirm("act-schedule", async (dlg) => {
      await dlg.locator("#sched-inspector").selectOption({ label: "Trevor Alleyne" });
    });
    await page.getByRole("main").getByText(/Trevor Alleyne/).first().waitFor();
  });

  await step("officer: Centres filters; no Licences menu item; /regulator/licenses goes to Centres", async () => {
    await go(page, "/regulator/facilities");
    await page.getByRole("heading", { level: 1, name: "Centres" }).waitFor();
    assert((await page.getByRole("navigation").getByRole("link", { name: "Licences", exact: true }).count()) === 0, "Licences is still in the menu");
    for (const key of ["licensed", "provisional", "expiring", "unpaid", "suspended", "none", "all"]) {
      await page.getByTestId(`filter-${key}`).click();
      await page.waitForURL(key === "all" ? /\/regulator\/facilities$/ : new RegExp(`filter=${key}$`));
      await settle(page);
      assert((await page.getByTestId(`filter-${key}`).getAttribute("aria-current")) === "page", `filter ${key} not marked current`);
    }
    await go(page, "/regulator/licenses");
    assert(/\/regulator\/facilities$/.test(new URL(page.url()).pathname), `Licences page landed on ${page.url()}`);
  });

  await step("officer: case search for the new CPA-LC number opens it", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Case search" }).click();
    await page.waitForURL("**/regulator/cases");
    await page.locator("#q").fill(S.caseNumber);
    await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
    await settle(page);
    if (!page.url().includes(`/regulator/applications/${S.appId}`)) {
      await page.getByRole("main").getByRole("link", { name: new RegExp(esc(S.centreName) + "|" + esc(S.caseNumber)) }).first().click();
    }
    await page.waitForURL(`**/regulator/applications/${S.appId}`);
    await page.getByRole("heading", { level: 1, name: S.centreName }).waitFor();
  });

  await step("officer: subsidy queue → open the parent's case → decide", async () => {
    assert(S.subsidyId, "no subsidy case from the parent workflow");
    await page.getByRole("navigation").getByRole("link", { name: "Childcare subsidy" }).click();
    await page.waitForURL("**/regulator/subsidy");
    await page.locator("#q").fill(S.subsidyNumber);
    await page.getByRole("button", { name: "Filter" }).click();
    await page.waitForURL(/q=/);
    await settle(page);
    await page.getByRole("row").filter({ hasText: S.subsidyNumber }).getByRole("link", { name: /Open/ }).first().click();
    await page.waitForURL(`**/regulator/subsidy/${S.subsidyId}`);
    await page.getByRole("main").getByText(S.subsidyNumber).first().waitFor();
    const review = page.getByRole("button", { name: "Mark under review" });
    if (await review.count()) {
      await review.click();
      await settle(page);
      await page.getByRole("main").getByText("Under review").first().waitFor();
    }
    await page.getByRole("button", { name: "Approve" }).click();
    await settle(page);
    await page.getByRole("main").getByText("Approved").first().waitFor();
    await page.getByRole("button", { name: "End subsidy" }).waitFor();
  });

  await step("officer: workforce training → Sunrise → To verify → verify the certificate", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Workforce training" }).click();
    await page.waitForURL("**/regulator/training");
    await page.getByRole("link", { name: "Open Sunrise Day Care Centre" }).click();
    await page.waitForURL(/\/regulator\/training\/[a-z0-9]+/);
    await page.getByRole("heading", { level: 1, name: /Sunrise Day Care Centre/ }).waitFor();
    const staffRow = page.getByRole("row").filter({ hasText: S.staffName });
    await staffRow.getByText("To verify").first().waitFor();
    await page.getByRole("main").getByRole("link", { name: "Workforce training" }).first().click();
    await page.waitForURL("**/regulator/training");
    await page.getByRole("tab", { name: /To verify/ }).click();
    const row = page.getByRole("row").filter({ hasText: S.staffName });
    await row.first().waitFor();
    await row.first().getByRole("button", { name: "Verify" }).click();
    const dlg = page.getByRole("dialog", { name: "Verify certificate" });
    await dlg.getByRole("button", { name: "Verify" }).click();
    await dlg.waitFor({ state: "hidden" });
    await settle(page);
    await page.getByRole("row").filter({ hasText: S.staffName }).getByRole("button", { name: "Verify" }).waitFor({ state: "detached", timeout: 15_000 });
  });

  await step("officer: workforce training Export CSV downloads", async () => {
    await go(page, "/regulator/training");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Export CSV" }).click()]);
    const csv = fs.readFileSync(await download.path(), "utf8");
    assert(csv.split(/\r?\n/).filter(Boolean).length > 1, "exported CSV has no data rows");
    assert(/Sunrise Day Care Centre/.test(csv), "exported CSV does not include Sunrise Day Care Centre");
  });

  await page.context().close();
}

async function inspectorWorkflows(browser) {
  const page = await newRolePage(browser, "inspector");
  currentPage = page;

  await step("inspector: My assessments shows the newly scheduled assessment", async () => {
    await apiLogin(page, "inspector@demo.gov");
    await go(page, "/inspector");
    await page.getByRole("heading", { level: 1, name: "My assessments" }).waitFor();
    await page.getByRole("main").getByText(S.centreName).first().waitFor();
  });

  await step("inspector: open the assessment, staff training card visible", async () => {
    await page.getByRole("main").getByRole("link", { name: new RegExp(esc(S.centreName)) }).first().click();
    await page.waitForURL(/\/inspector\/assessments\/[a-z0-9]+/);
    await page.getByRole("heading", { level: 1 }).filter({ hasText: S.centreName }).first().waitFor();
    await page.getByText(/Staff training/i).first().waitFor();
  });

  await step("inspector: add a finding", async () => {
    const btn = page.locator('[data-testid^="add-finding-"]').first();
    const testId = await btn.getAttribute("data-testid");
    await btn.click();
    const dlg = page.getByRole("dialog");
    await dlg.locator("fieldset label").first().click();
    await dlg.locator("textarea").fill(`E2E finding ${RUN}: first aid kit missing plasters.`);
    await page.getByTestId(`${testId}-confirm`).click();
    await dlg.waitFor({ state: "hidden" });
    await page.getByText(`E2E finding ${RUN}`).first().waitFor();
  });

  // Area codes as in STANDARD_AREAS (src/lib/standards.ts), read from the page.
  let areaCodes = [];
  async function markOk(code, note) {
    await page.getByTestId(`mark-ok-${code}`).click();
    const dlg = page.getByRole("dialog");
    await dlg.waitFor();
    if (note) await dlg.locator(`#mark-note-${code}`).fill(note);
    await page.getByTestId(`mark-ok-${code}-confirm`).click();
    await dlg.waitFor({ state: "hidden", timeout: NAV_TIMEOUT });
    await page.getByTestId(`unmark-${code}`).waitFor({ timeout: NAV_TIMEOUT });
  }

  await step("inspector: mark the area with the finding satisfactory, with a note", async () => {
    areaCodes = await page.locator('li[data-testid^="area-"]').evaluateAll((els) => els.map((e) => e.dataset.testid.slice(5)));
    assert(areaCodes.length > 1, `expected several standards areas, got ${areaCodes.length}`);
    const withFinding = areaCodes[0];
    assert((await page.getByTestId(`area-${withFinding}`).getAttribute("data-state")) === "FINDING", "area with a finding not shown as a finding");
    await markOk(withFinding, "Finding corrected on the day.");
    const state = await page.getByTestId(`area-${withFinding}`).getAttribute("data-state");
    assert(state === "SATISFACTORY_WITH_NOTES", `area state after marking: ${state}`);
  });

  await step("inspector: mark all but one area; Passed is not offered while one is unmarked", async () => {
    for (const code of areaCodes.slice(1, -1)) await markOk(code);
    await page.getByTestId("act-record-outcome").click();
    const dlg = page.getByRole("dialog");
    await dlg.waitFor();
    await page.getByTestId("outcome-passed-blocked").waitFor();
    assert((await dlg.locator("label").filter({ hasText: exact("Passed") }).count()) === 0, "Passed offered with an area unmarked");
    await dlg.getByRole("button", { name: "Cancel" }).click();
    await dlg.waitFor({ state: "hidden" });
  });

  await step("inspector: mark the last area and record Passed", async () => {
    await markOk(areaCodes.at(-1));
    await page.getByTestId("act-record-outcome").click();
    const dlg = page.getByRole("dialog");
    await choose(dlg, "Passed");
    await dlg.locator("#outcome-note").fill("Minor finding corrected on the day.");
    await page.getByTestId("act-record-outcome-confirm").click();
    await dlg.waitFor({ state: "hidden", timeout: NAV_TIMEOUT });
    await settle(page);
    await page.getByTestId("act-record-outcome").waitFor({ state: "detached", timeout: 15_000 });
  });

  await step("inspector: the assessment is read-only after the outcome", async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await settle(page);
    for (const sel of ['[data-testid^="mark-ok-"]', '[data-testid^="unmark-"]', '[data-testid^="add-finding-"]']) {
      assert((await page.locator(sel).count()) === 0, `${sel} still shown after the outcome`);
    }
    const states = await page.locator('li[data-testid^="area-"]').evaluateAll((els) => els.map((e) => e.dataset.state));
    assert(states.length === areaCodes.length && states.every((st) => st.startsWith("SATISFACTORY")), `area states after the outcome: ${states.join()}`);
  });

  await page.context().close();
}

async function licenceWorkflows(browser) {
  const officer = await newRolePage(browser, "officer");
  const provider = await newRolePage(browser, "provider");

  await step("officer: Issue licence explains the unpaid fee and stays disabled", async () => {
    currentPage = officer;
    assert(S.appId, "no application from the provider workflow");
    await apiLogin(officer, "regulator@demo.gov");
    await go(officer, `/regulator/applications/${S.appId}`);
    await officer.getByTestId("case-fee").filter({ hasText: "Fee: Due" }).waitFor();
    await officer.getByTestId("act-issue-full").click();
    const dlg = officer.getByRole("dialog");
    await dlg.getByTestId("issue-blockers").filter({ hasText: "The licence fee has not been paid." }).waitFor();
    assert(!(await dlg.getByTestId("issue-blockers").innerText()).includes("not yet accepted"), "documents reported as not accepted");
    assert(await officer.getByTestId("act-issue-full-confirm").isDisabled(), "Issue licence can be confirmed before the fee is paid");
    await dlg.getByRole("button", { name: "Cancel" }).click();
    await dlg.waitFor({ state: "hidden" });
  });

  await step("provider: Pay licence fee → Mark as paid (demo)", async () => {
    currentPage = provider;
    await apiLogin(provider, "applicant@demo.gov");
    await go(provider, `/applicant/applications/${S.appId}`);
    await provider.getByTestId("pay-licence-fee").first().click();
    await provider.waitForURL(`**/applicant/applications/${S.appId}/pay`);
    await provider.getByRole("heading", { level: 1, name: "Licence fee" }).waitFor();
    await provider.getByText("Target payment integration").waitFor();
    await provider.getByRole("img", { name: "MMG" }).waitFor();
    await provider.getByText("PayOS", { exact: true }).waitFor();
    if (S.caseNumber) await provider.getByText(S.caseNumber).first().waitFor();
    await provider.getByTestId("mark-paid").click();
    await provider.getByTestId("fee-status").filter({ hasText: /Paid on/ }).waitFor({ timeout: NAV_TIMEOUT });
    assert((await provider.getByTestId("mark-paid").count()) === 0, "Mark as paid is still offered after paying");
  });

  await step("provider: application shows the fee as paid", async () => {
    currentPage = provider;
    await provider.getByRole("main").getByRole("link", { name: "Application", exact: true }).first().click();
    await provider.waitForURL(`**/applicant/applications/${S.appId}`);
    await provider.getByRole("main").getByText(/Paid on/).first().waitFor();
    assert((await provider.getByTestId("pay-licence-fee").count()) === 0, "Pay licence fee is still offered after paying");
  });

  await step("officer: issue the licence", async () => {
    currentPage = officer;
    await go(officer, `/regulator/applications/${S.appId}`);
    await officer.getByTestId("case-fee").filter({ hasText: /Paid on/ }).waitFor();
    await officer.getByTestId("act-issue-full").click();
    const dlg = officer.getByRole("dialog");
    await dlg.waitFor();
    assert((await dlg.getByTestId("issue-blockers").count()) === 0, "Issue licence still lists blockers");
    await officer.getByTestId("act-issue-full-confirm").click();
    await dlg.waitFor({ state: "hidden", timeout: NAV_TIMEOUT });
    await settle(officer);
    const num = (await officer.getByTestId("licence-number").innerText()).trim();
    assert(/^CPA-[A-Z]{2}-R\d+-\d{6}$/.test(num), `licence number looks wrong: "${num}"`);
  });

  await officer.context().close();
  await provider.context().close();
}

async function adminWorkflows(browser) {
  const page = await newRolePage(browser, "admin");
  currentPage = page;

  await step("admin: sign in", async () => {
    await apiLogin(page, "admin@demo.gov");
    await go(page, "/admin");
    await page.getByRole("heading", { level: 1, name: "Administration" }).waitFor();
  });

  await step("admin: invite a CPA licensing officer", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Users" }).first().click();
    await page.waitForURL("**/admin/users");
    await page.getByRole("link", { name: "Invite user" }).click();
    await page.waitForURL("**/admin/users/invite");
    await page.locator("#invite-email").fill(S.inviteEmail);
    await page.locator("#invite-name").fill(`E2E Officer ${RUN}`);
    await choose(page.getByRole("form", { name: "Invite user" }), "CPA licensing officer");
    await page.getByLabel(/^Region 4/).click();
    await page.getByRole("button", { name: "Send invite" }).click();
    await page.waitForURL(/\/admin\/users\?invited=/);
    await settle(page);
    const row = page.getByRole("row").filter({ hasText: S.inviteEmail });
    await row.waitFor();
    await row.getByText("Invited").waitFor();
  });

  await step("admin: cancel the invite", async () => {
    S.cancelAt = new Date();
    const row = page.getByRole("row").filter({ hasText: S.inviteEmail });
    await row.getByRole("button", { name: "Cancel", exact: true }).click();
    const dlg = page.getByRole("dialog", { name: "Cancel invite" });
    await dlg.getByRole("button", { name: "Cancel invite" }).click();
    await dlg.waitFor({ state: "hidden" });
    await expectText(page, /Invite cancelled/);
    await settle(page);
    const left = page.getByRole("row").filter({ hasText: S.inviteEmail });
    if (await left.count()) await left.getByText("Invited").waitFor({ state: "detached", timeout: 10_000 });
  });

  await step("admin: training Sync now shows a result", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Training" }).first().click();
    await page.waitForURL("**/admin/training");
    await page.getByRole("button", { name: "Sync now" }).click();
    await page.getByRole("status").filter({ hasText: /\d/ }).first().waitFor({ timeout: NAV_TIMEOUT });
  });

  await step("admin: import a Coursera CSV with an unmatched row, confirm the suggested match", async () => {
    await go(page, "/admin/training");
    const href = await page.locator('a[href*="coursera.org/learn/"]').first().getAttribute("href");
    const slug = href.split("/").filter(Boolean).pop();
    const ext = `E2E-UNKNOWN-${RUN}`;
    const csv = [
      "External Id,Email,Content Id,Content Type,Overall Progress,Completed,Completion Time,Last Activity Time,Grade",
      `${ext},${S.staffEmail},${slug},Course,40,No,,${new Date().toISOString()},`,
    ].join("\r\n");
    await page.locator("#coursera-report").setInputFiles({ name: "coursera.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await page.getByRole("button", { name: "Import", exact: true }).click();
    await expectText(page, "Report imported", NAV_TIMEOUT);
    await settle(page);
    const row = page.getByRole("row").filter({ hasText: ext });
    await row.waitFor();
    await row.getByText(S.staffName).waitFor();
    await row.getByRole("button", { name: "Confirm match" }).click();
    const dlg = page.getByRole("dialog", { name: "Confirm match" });
    await dlg.getByRole("button", { name: "Confirm match" }).click();
    await dlg.waitFor({ state: "hidden" });
    await expectText(page, "Match confirmed");
    await page.getByRole("row").filter({ hasText: ext }).waitFor({ state: "detached", timeout: 15_000 });
  });

  await step("admin: edit a course setting and save", async () => {
    await go(page, "/admin/training");
    const due = page.locator('input[id^="due-"]').first();
    const before = await due.inputValue();
    const next = String(((Number(before) || 30) % 300) + 7);
    await due.fill(next);
    const item = page.getByRole("list", { name: "Recommended courses" }).getByRole("listitem").first();
    await item.getByRole("button", { name: "Save" }).click();
    await expectText(page, "Course saved");
    await go(page, "/admin/training");
    const after = await page.locator('input[id^="due-"]').first().inputValue();
    assert(after === next, `course due days after save is ${after}, expected ${next}`);
  });

  await step("admin: security and audit pages load", async () => {
    await page.getByRole("navigation").getByRole("link", { name: "Security overview" }).first().click();
    await page.waitForURL("**/admin/compliance");
    const links = await page.locator('main a[href^="/admin/compliance/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    assert(links.length >= 5, `only ${links.length} security pages linked`);
    for (const href of links) {
      const res = await go(page, href);
      assert(res && res.status() < 400, `${href} answered ${res && res.status()}`);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      const screen = await errorScreen(page);
      assert(!screen, `${href}: ${screen}`);
    }
  });

  await step("admin: audit log shows recent events from this run", async () => {
    await go(page, "/admin/compliance/audit");
    const rows = page.getByRole("row").filter({ hasText: "admin@demo.gov" });
    await rows.first().waitFor();
    const text = await page.getByRole("main").innerText();
    const m = /(\d{1,2} [A-Z][a-z]{2} \d{4}), (\d{1,2}):(\d{2})/.exec(text);
    assert(m, "audit log shows no event times");
    const at = new Date(`${m[1]} ${m[2]}:${m[3]}`);
    const ageMin = (Date.now() - at.getTime()) / 60000;
    assert(ageMin < 15 && ageMin > -2, `latest audit event is ${Math.round(ageMin)} minutes old`);
    // The cancelled invite is logged as an admin "Deleted" Account event, at or after the minute it was cancelled.
    const events = await page.getByRole("row").filter({ hasText: "admin@demo.gov" }).filter({ hasText: "Deleted" }).filter({ hasText: "Account" }).allInnerTexts();
    const since = S.cancelAt ? new Date(S.cancelAt).setSeconds(0, 0) : Date.now() - 15 * 60000;
    const fresh = events.some((t) => {
      const e = /(\d{1,2} [A-Z][a-z]{2} \d{4}), (\d{1,2}):(\d{2})/.exec(t);
      return e && new Date(`${e[1]} ${e[2]}:${e[3]}`).getTime() >= since;
    });
    assert(fresh, "audit log has no admin Deleted Account event for the invite cancelled in this run");
  });

  await step("admin: every console page in the navigation opens", async () => {
    await go(page, "/admin");
    const hrefs = await page
      .getByRole("navigation")
      .locator('a[href^="/admin"]')
      .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
    assert(hrefs.length >= 15, `only ${hrefs.length} admin pages in the navigation`);
    for (const href of hrefs) {
      const res = await go(page, href);
      assert(res && res.status() < 400, `${href} answered ${res && res.status()}`);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      const screen = await errorScreen(page);
      assert(!screen, `${href}: ${screen}`);
    }
  });

  await step("admin: change the day care fee with a reason; the public service page shows it; put back", async () => {
    const id = "FEE.LICENCE_FEE_DAY_CARE";
    const base = "setting-FEE-LICENCE_FEE_DAY_CARE";
    await go(page, "/admin/fees");
    await page.getByTestId(`edit-${base}`).click();
    const dlg = page.getByRole("dialog");
    const input = dlg.locator(`#${base}-value`);
    const original = Number(await input.inputValue());
    assert(Number.isInteger(original), `current fee reads "${original}"`);
    const next = original === 43210 ? 43211 : 43210;
    await input.fill(String(next));
    const save = page.getByTestId(`edit-${base}-confirm`);
    assert(await save.isDisabled(), "Save change is enabled before a reason is given");
    await dlg.locator(`#${base}-reason`).fill(`E2E fee check ${RUN}`);
    await save.click();
    await dlg.waitFor({ state: "hidden" });
    await expectText(page, "updated");
    try {
      await go(page, "/services/day-care-licence");
      await expectText(page, `G$${next.toLocaleString("en-US")}`);
    } finally {
      const r = await page.request.put("/api/admin/settings", { data: { id, value: original, reason: `E2E revert ${RUN}` } });
      assert(r.status() === 200, `putting the fee back answered ${r.status()}`);
    }
  });

  await step("admin: audit log filters by person and action, and opens an event with before and after", async () => {
    await go(page, "/admin/compliance/audit");
    await page.locator("#audit-q").fill("admin@demo.gov");
    await page.locator("#audit-action").selectOption("WRITE");
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await page.waitForURL(/[?&]action=WRITE/);
    await settle(page);
    const rows = page.locator("main tbody tr");
    const n = await rows.count();
    assert(n > 0 && n <= 50, `${n} rows on the first page`);
    const texts = await rows.allInnerTexts();
    assert(texts.every((t) => t.includes("admin@demo.gov")), "a filtered row is not from admin@demo.gov");
    await page.getByRole("link", { name: "Clear" }).waitFor();
    await rows.first().getByRole("link").first().click();
    await page.waitForURL(/\/admin\/compliance\/audit\/[^/?]+$/);
    await page.getByRole("heading", { level: 2, name: "Before and after" }).waitFor();
    await page.getByRole("heading", { level: 2, name: "Hash chain" }).waitFor();
  });

  await step("admin: region coverage saves from the grid and is put back", async () => {
    await go(page, "/admin/regions");
    await page.getByRole("heading", { level: 1, name: "Regions and coverage" }).waitFor();
    const testId = await page.locator('tr[data-testid^="coverage-"]').first().getAttribute("data-testid");
    const row = () => page.getByTestId(testId);
    const ticked = await row().getByRole("checkbox", { checked: true }).count();
    let box = row().getByRole("checkbox", { name: /covers Region 10,/ });
    // Unticking the only ticked region would leave none, which is refused: use Region 9 then.
    if ((await box.isChecked()) && ticked === 1) box = row().getByRole("checkbox", { name: /covers Region 9,/ });
    const label = await box.getAttribute("aria-label");
    const was = await box.isChecked();
    const toggleAndSave = async (want) => {
      const b = row().getByRole("checkbox", { name: label });
      await b.click();
      // Wait for the save itself: the button reads "Saving…" while the request runs.
      const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes("/api/admin/users/") && r.request().method() === "PATCH", { timeout: NAV_TIMEOUT }),
        row().getByRole("button", { name: "Save", exact: true }).click(),
      ]);
      assert(res.status() === 200, `saving coverage answered ${res.status()}`);
      await row().locator("button").first().waitFor({ state: "detached", timeout: NAV_TIMEOUT });
      await go(page, "/admin/regions");
      assert((await row().getByRole("checkbox", { name: label }).isChecked()) === want, `${label}: expected ${want} after saving`);
    };
    try {
      await toggleAndSave(!was);
    } finally {
      // Put the region back even if the first save failed part way.
      await go(page, "/admin/regions");
      if ((await row().getByRole("checkbox", { name: label }).isChecked()) !== was) await toggleAndSave(was);
    }
  });

  await page.context().close();
}

async function signInUx(browser) {
  const page = await newRolePage(browser, "sign-in");
  currentPage = page;

  await step("sign-in UX: Back after the persona picker does not show the sign-in form", async () => {
    await go(page, "/");
    await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
    await page.waitForURL("**/login");
    await page.getByRole("region", { name: "Try the demonstration" }).getByRole("button", { name: "Provider", exact: true }).click();
    await page.waitForURL("**/applicant", { timeout: NAV_TIMEOUT });
    await settle(page);
    await page.goBack();
    await settle(page);
    assert((await page.locator("#login-email").count()) === 0, `Back shows the sign-in form at ${page.url()}`);
  });

  await step("sign-in UX: public header shows the account menu with dashboard, switch and sign out", async () => {
    await go(page, "/");
    assert((await page.getByRole("banner").getByRole("link", { name: "Sign in", exact: true }).count()) === 0, "header still shows Sign in while signed in");
    await page.getByRole("banner").getByRole("button", { name: /^Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Go to my dashboard" }).waitFor();
    await page.getByRole("menuitem", { name: "Switch account" }).waitFor();
    await page.getByRole("menuitem", { name: "Sign out" }).waitFor();
    await page.getByRole("menuitem", { name: "Go to my dashboard" }).click();
    await page.waitForURL("**/applicant");
  });

  await step("sign-in UX: visiting /login while signed in offers to switch, not a dead end", async () => {
    await go(page, "/login");
    const body = await page.getByRole("main").innerText().catch(() => page.locator("body").innerText());
    const blocked = /already signed in/i.test(body) && !(await page.getByRole("button", { name: /Sign out|Switch|Use another account/i }).count());
    assert(!blocked, "the sign-in page blocks with 'already signed in' and offers no way to switch");
    if (!page.url().includes("/login")) return; // redirected to the dashboard: fine
  });

  await step("sign-in UX: Switch account signs in as another user", async () => {
    await go(page, "/");
    await page.getByRole("banner").getByRole("button", { name: /^Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Switch account" }).click();
    await page.waitForURL(/\/login/);
    await settle(page);
    await page.locator("#login-email").fill("parent@demo.gov");
    await page.locator("#login-password").fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL("**/parent", { timeout: NAV_TIMEOUT });
    await page.getByRole("heading", { level: 1, name: /Welcome, Candace/ }).waitFor();
  });

  await step("sign-in UX: Sign out from the public header shows Sign in again", async () => {
    await go(page, "/services");
    await page.getByRole("banner").getByRole("button", { name: /^Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.waitForURL(`${BASE}/`);
    await settle(page);
    await page.getByRole("banner").getByRole("link", { name: "Sign in", exact: true }).waitFor();
    const r = await page.request.get("/parent", { maxRedirects: 0 });
    assert(r.status() >= 300 && r.status() < 400, `after sign-out /parent answered ${r.status()}`);
  });

  await page.context().close();
}

async function mobileLayout(browser) {
  const context = await browser.newContext({ baseURL: BASE, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  watch(page);
  currentPage = page;
  const pages = ["/", "/services", "/services/childcare-subsidy", "/services/day-care-licence", "/services/adoption", "/services/foster-care",
    "/articles", "/articles/settling-into-day-care", "/search", "/search?region=4", "/public/report-concern", "/login", "/register", "/contact", "/about", "/adoption/track"];
  for (const p of pages) {
    await step(`mobile 390px: no horizontal overflow on ${p}`, async () => {
      await go(page, p);
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      assert(sw <= iw + 1, `page is ${sw}px wide in a ${iw}px viewport`);
    });
  }
  await context.close();
}

// ── Main ───────────────────────────────────────────────────────────────

const ONLY = (process.env.E2E_ONLY || "").split(",").filter(Boolean);
const want = (k) => ONLY.length === 0 || ONLY.includes(k);

const pw = await loadPlaywright();
const chromium = pw.chromium || pw.default?.chromium;
const browser = await chromium.launch({ executablePath: CHROMIUM, headless: true });
console.log(`e2e-ui against ${BASE} (run ${RUN})`);
try {
  if (want("public")) await publicWorkflows(browser);
  if (want("provider")) await providerWorkflows(browser);
  if (want("parent")) await parentWorkflows(browser);
  if (want("officer")) await officerWorkflows(browser);
  if (want("inspector")) await inspectorWorkflows(browser);
  // Needs the provider's application to have passed its assessment (provider, officer, inspector runs).
  if (want("licence") || (want("provider") && want("officer") && want("inspector"))) await licenceWorkflows(browser);
  if (want("admin")) await adminWorkflows(browser);
  if (want("signin")) await signInUx(browser);
  if (want("mobile")) await mobileLayout(browser);
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed, ${results.length} steps`);
process.exit(failed.length ? 1 : 0);
