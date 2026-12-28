// ════════════════════════════════════════════════════════════════════════
//  Trueseat — Debrief PDF Rendering Service
//
//  A standalone rendering service that runs REAL Chrome (installed in the
//  Docker container) to turn debrief data into a branded PDF. Deployed on
//  Render. The Vercel app forwards portal requests here and streams the PDF
//  back, so this service stays invisible to the client.
//
//  Endpoints:
//    GET  /health        → { status: "ok" }   (Render health check)
//    POST /debrief-pdf   → application/pdf     (the real work)
//    POST /roadmap-pdf   → application/pdf
//    POST /definition-pdf → application/pdf
//    POST /site-colors   → { colors: ["#..", ...] }   (brand colors from a URL)
//    POST /role-card     → application/pdf     (Know Your Role Card)
//    POST /ownership-chart → application/pdf   (Results Ownership Chart)
//    POST /jobad         → application/pdf     (2027 Job Ad)
//
//  Why this exists: headless Chromium on Vercel's serverless runtime is
//  library-fragile (the libnss3 saga). Here, Chrome is installed the normal
//  Linux way via the Dockerfile, so it just works — permanently.
// ════════════════════════════════════════════════════════════════════════
const express = require("express");
const puppeteer = require("puppeteer");
const fs = require("fs");
const { buildDebriefHTML } = require("./assemble.js");
const { buildRoadmapHTML } = require("./roadmap-engine.js");
const { buildDefinitionHTML } = require("./definition-engine.js");
const { buildJobAdHTML } = require("./jobad-engine.js");
const { buildOneSheetHTML } = require("./assemble-onesheet.js");
const { buildPlaybookHTML } = require("./assemble-playbook.js"); // PROOF: one-page Arimo font test — remove with its route after verifying
const { buildCultureHTML } = require("./assemble-culture.js"); // Culture Codified deck — /culture-proof now; authed route at collapse
const { buildHiringGuideHTML, buildInterviewKitHTML } = require("./assemble-hiring-guide.js");
const { buildRoleCardHTML } = require("./assemble-role-card.js");
const { buildOwnershipChartHTML, readOwnershipChart } = require("./assemble-ownership-chart.js");
const { extractDominantColors } = require("./sampler.js");
const { resolveDeckBrand } = require("./brand-read.js");

const app = express();
app.use(express.json({ limit: "2mb" }));

// White-label safety: there is NO baked-in fallback logo. If a request does not
// supply brand.logoDark, we pass an empty value downstream and the page builders
// render the client's NAME as a styled wordmark instead. A missing logo must
// never cause one client's PDF to borrow another client's (or RAC's) logo.
// (The old CD_FALLBACK_LOGO_DARK was removed for exactly this reason.)

// ── optional shared secret: only requests that know this token are served.
//    Set RENDER_SHARED_SECRET on Render; the Vercel forwarder sends it. ──
const SHARED_SECRET = process.env.RENDER_SHARED_SECRET || null;

// keep one browser warm across requests (faster; Render service stays up)
let browserPromise = null;
function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  }
  return browserPromise;
}

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.post("/debrief-pdf", async (req, res) => {
  // auth check (if a secret is configured)
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const { report, ctx, brand } = req.body || {};
    if (!report || !ctx || !brand) {
      return res.status(400).json({ error: "report, ctx, and brand are required" });
    }
    const logoDark = brand.logoDark || "";
    const safeBrand = {
      clientName: brand.clientName || ctx.company || "Client",
      clientShort: brand.clientShort || undefined,
      navy: brand.navy || "#171758",
      navyDark: brand.navyDark || "#0A0A34",
      accent: brand.accent || "#EA6B47",
      blue: brand.blue || "#4F79C2",
      date: brand.date || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    };
    const html = buildDebriefHTML({ report, ctx, brand: safeBrand, logoDark });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();

    // page.pdf() returns a Uint8Array in modern Puppeteer. Express's res.send()
    // only treats a true Node Buffer as binary — a bare Uint8Array falls through
    // to its object path and gets JSON-serialized ({"0":37,"1":80,...}), which
    // is a corrupt "PDF" no viewer can open. Wrap it so it streams as real bytes.
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);

    const fname = `${(ctx.candidate || "candidate").replace(/[^a-z0-9]+/gi, "_")}_Debrief.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("debrief-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});

// ── /onesheet-pdf ──────────────────────────────────────────────────────────
//  The One Sheet interview guide. Same shape as /debrief-pdf: takes the refined
//  prep_blocks (from the app's /api/onesheet-draft), builds the HTML via the
//  One Sheet assembler (which reuses debrief-engine.js for one shared styling
//  system), renders with the same warm Chrome, streams the PDF back.
app.post("/onesheet-pdf", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const { prep_blocks, ctx, brand } = req.body || {};
    if (!prep_blocks || !ctx || !brand) {
      return res.status(400).json({ error: "prep_blocks, ctx, and brand are required" });
    }
    const logoDark = brand.logoDark || "";
    const safeBrand = {
      clientName: brand.clientName || ctx.company || "Client",
      navy: brand.navy || "#171758",
      navyDark: brand.navyDark || "#0A0A34",
      accent: brand.accent || "#EA6B47",
      contact: brand.contact || "Powered by Trueseat",
    };
    const html = buildOneSheetHTML({ prep_blocks, ctx, brand: safeBrand, logoDark });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const who = (ctx.candidate || "candidate").replace(/[^a-z0-9]+/gi, "_");
    const fname = `${who}_OneSheet.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("onesheet-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});

// ── /culture-pdf ─────────────────────────────────────────────────────────
//  The app's forwarder (api/culture-pdf.js) POSTs the live client record:
//  values, culture, branding, and vocabulary. A body with only { code } still
//  resolves a built-in demo client. Same warm Chrome, same 8.5×11, streamed
//  back as a download. The renderer NEVER calls a model.
app.post("/culture-pdf", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const body = req.body || {};
    const code = body.code;
    if (!code && !body.values && !body.company && !body.culture) {
      return res.status(400).json({ error: "code is required" });
    }
    const clientsMod = await import("./clients.js");
    const client = await clientsMod.resolveClient(body);
    if (!client) return res.status(404).json({ error: "client not found" });

    const values = Array.isArray(client.values) ? client.values : [];
    const culture = client.culture || {};
    if (values.length === 0 && !culture.purpose) {
      return res.status(422).json({ error: "no_content", detail: "Add core values or a purpose before generating the Culture Codified." });
    }

    const brand = resolveDeckBrand({
      ...(client.branding || {}),
      code: code || "",
      clientName: client.company || (client.branding && client.branding.clientName) || "Client",
      vocabulary: client.vocabulary,
      branding: client.branding || {},
    }, { company: client.company });
    const html = buildCultureHTML({ ctx: { company: brand.clientName }, brand, values, culture });

    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056 });
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const slug = (brand.clientName || "company").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${slug}-culture.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("culture-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});

// ── /playbook-pdf ────────────────────────────────────────────────────────
//  Same live-payload contract as /culture-pdf. A body with only { code } still
//  resolves a built-in demo client. The Hiring Playbook is built from the
//  tenant's core values[]. Streamed back as a download.
app.post("/playbook-pdf", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const body = req.body || {};
    const code = body.code;
    if (!code && !body.values && !body.company) {
      return res.status(400).json({ error: "code is required" });
    }
    const clientsMod = await import("./clients.js");
    const client = await clientsMod.resolveClient(body);
    if (!client) return res.status(404).json({ error: "client not found" });

    const values = Array.isArray(client.values) ? client.values : [];
    if (values.length === 0) {
      return res.status(422).json({ error: "no_content", detail: "Add core values before generating the Hiring Playbook." });
    }

    const brand = resolveDeckBrand({
      ...(client.branding || {}),
      code: code || "",
      clientName: client.company || (client.branding && client.branding.clientName) || "Client",
      vocabulary: client.vocabulary,
      branding: client.branding || {},
    }, { company: client.company });
    const html = buildPlaybookHTML({ ctx: { company: brand.clientName }, brand, values });

    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const slug = (brand.clientName || "company").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${slug}-hiring-playbook.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("playbook-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});

app.post("/roadmap-pdf", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const { roadmap, ctx, brand } = req.body || {};
    if (!roadmap || !ctx || !brand) {
      return res.status(400).json({ error: "roadmap, ctx, and brand are required" });
    }
    const logoDark = brand.logoDark || "";
    const safeBrand = {
      clientName: brand.clientName || ctx.company || "Client",
      navy: brand.navy || "#171758",
      navyDark: brand.navyDark || "#0A0A34",
      accent: brand.accent || "#EA6B47",
      blue: brand.blue || "#4F79C2",
      date: brand.date || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    };
    const html = buildRoadmapHTML({ roadmap, ctx, brand: safeBrand, logoDark });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const fname = `${(ctx.role || "role").replace(/[^a-z0-9]+/gi, "_")}_Roadmap.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("roadmap-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});

// ── /definition-pdf ────────────────────────────────────────────────────────
//  The branded Role Definition PDF. Same shape as the other endpoints: takes
//  the role's resolved Definition object (the app's forwarder resolves the
//  same fallbacks RolesHub.jsx uses — goalLine, great, legacyOwns — so the PDF
//  mirrors the on-screen Definition), builds the HTML via the definition engine
//  (which reuses debrief-engine.js for one shared styling system), renders with
//  the same warm Chrome, streams the PDF back.
app.post("/definition-pdf", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const { definition, ctx, brand } = req.body || {};
    if (!definition || !ctx || !brand) {
      return res.status(400).json({ error: "definition, ctx, and brand are required" });
    }
    const logoDark = brand.logoDark || "";
    const safeBrand = {
      clientName: brand.clientName || ctx.company || "Client",
      navy: brand.navy || "#171758",
      navyDark: brand.navyDark || "#0A0A34",
      accent: brand.accent || "#EA6B47",
      blue: brand.blue || brand.brandColor || "#4F79C2",
      date: brand.date || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      vocabulary: brand.vocabulary,
    };
    const html = buildDefinitionHTML({ definition, ctx, brand: safeBrand, logoDark });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const fname = `${(ctx.role || "role").replace(/[^a-z0-9]+/gi, "_")}_Definition.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("definition-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
});
function jobAdReady(body) {
  const src = body && typeof body === "object" ? body : {};
  if (src.jobad && src.ctx && src.brand) return true;
  if (src.jobAd && src.ctx && src.brand) return true;
  return !!(src.company || src.role || src.jobad || src.jobAd || src.sections
    || src.duties || src.hook || src.ctx
    || (src.brand && (src.brand.clientName || src.brand.company)));
}

async function renderJobAdPdf(req, res) {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const body = req.body || {};
    if (!jobAdReady(body)) {
      return res.status(400).json({ error: "jobad, ctx, and brand are required" });
    }
    const html = buildJobAdHTML(body);
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056 });
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      width: "8.5in",
      height: "11in",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const role = (body.ctx && body.ctx.role)
      || (body.role && (body.role.title || body.role.name || body.role))
      || (body.jobad && body.jobad.role)
      || (body.jobAd && body.jobAd.role)
      || "role";
    const fname = `${String(role).replace(/[^a-z0-9]+/gi, "_")}_JobAd.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("jobad-pdf error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
}

//  The branded Job Ad PDF. Accepts the older { jobad, ctx, brand } shape and
//  the live 2027 seat payload. Older ads without screeningQuestion or eeoLine
//  still render. Same warm Chrome, US Letter, streamed back as a download.
app.post("/jobad-pdf", renderJobAdPdf);
app.post("/jobad", renderJobAdPdf);
app.post("/job-ad", renderJobAdPdf);
app.post("/job-ad-pdf", renderJobAdPdf);

// ── /playbook-proof ─────────────────────────────────────────────────────────
//  TEMPORARY one-page proof. Renders page 6 of the Hiring Playbook ("No
//  Scorecard. No Search.") to confirm the embedded Arimo webfont + table +
//  navy callout render correctly in this service's headless Chrome before the
//  full Playbook/Culture decks are built. GET so it opens directly in a browser.
//  No auth on purpose (throwaway). DELETE this route + its require +
//  assemble-playbook.js/playbook-pages.js are kept for the full build; this
//  route is the only throwaway. Remove after the diff passes.
app.get("/playbook-proof", async (req, res) => {
  try {
    // Summit's 3 core values, transcribed verbatim off the reference decks
    // (Hiring Playbook pp.16-18 + Culture Codified pp.5-7). Inlined here because
    // this route is throwaway — deleted once the render diff passes. The real
    // build reads values[] from the tenant's live clients.js config.
    const PROOF_VALUES = [
      {
        name: "Extreme Ownership",
        definition: "We own outcomes, not excuses. When something fails on our watch, we fix it and we say so.",
        question: "Tell me about a time something failed and it was your fault. What happened next?",
        probes: [
          "What did it cost \u2014 you, the team, the customer?",
          "What specifically did you change afterward, and is it still in place?",
          "Who else could confirm the story the way you're telling it?",
        ],
        listenFor: [
          "Describes the failure in first person, without blaming circumstances or predecessors",
          "Names what they changed after the failure \u2014 not just what went wrong",
          "Can point to a system or habit that exists today because of it",
        ],
        rubric: {
          concern: "Describes the failure in third person. Circumstances, predecessors, or teammates carry the blame.",
          developing: "Owns the miss when pressed, but cannot name what specifically changed afterward.",
          strong: "First-person ownership, a specific change that followed, and a system or habit still in place today.",
        },
      },
      {
        name: "Do What You Say",
        definition: "Commitments are sacred. We close every loop \u2014 or renegotiate it out loud before the deadline.",
        question: "Tell me about a commitment you realized you couldn't keep. What did you do, and when?",
        probes: [
          "At what point did you know it was at risk?",
          "Who did you tell, and how early?",
          "What did it cost you to raise it instead of staying quiet?",
        ],
        listenFor: [
          "Gives examples of keeping commitments at personal cost",
          "Renegotiates proactively rather than going quiet when a commitment is at risk",
          "Flags risk early \u2014 the timeline in the story is measured in days, not hours before the deadline",
        ],
        rubric: {
          concern: "Went quiet, hoped nobody noticed, or reframes the miss as someone else's misunderstanding.",
          developing: "Told someone eventually, but late \u2014 closer to the deadline than to the moment they knew.",
          strong: "Flagged it early, renegotiated openly, and can name what it cost them to do so.",
        },
      },
      {
        name: "We Before Me",
        definition: "The team's win outranks personal credit. We share information, share credit, and back decisions we argued against.",
        question: "Tell me about a decision you argued hard against \u2014 and lost. What did you do after?",
        probes: [
          "How did you argue it \u2014 and when did you stop arguing?",
          "What did you say to the team once the decision was made?",
          "Did you execute it fully, or slow-walk it?",
        ],
        listenFor: [
          "Credits others by name when describing wins",
          "Supports majority decisions they personally opposed",
          "Separates the disagreement (before) from the execution (after) cleanly",
        ],
        rubric: {
          concern: "Wins are \u201cI,\u201d failures are \u201cthey.\u201d Undermined or slow-walked decisions they disagreed with.",
          developing: "Backed the decision publicly but you can hear lingering resentment or half-effort.",
          strong: "Names teammates in wins without prompting; executed the opposed decision fully and says why that mattered.",
        },
      },
    ];
    const html = buildPlaybookHTML({
      ctx: { company: "Summit Mechanical" },
      brand: { code: "summit-2026", clientName: "Summit Mechanical", navy: "#171758", blue: "#1F6FB2" },
      values: PROOF_VALUES,
    });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="playbook-proof.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("playbook-proof error:", err);
    res.status(500).json({ error: "proof failed", detail: String(err && err.message || err) });
  }
});

// ── /culture-proof ───────────────────────────────────────────────────────
//  TEMPORARY full-deck proof for Culture Codified. THROWAWAY like
//  /playbook-proof — no auth, GET so it opens in a browser; both proofs
//  collapse into authed routes together. Deliberately feeds Summit's values in
//  the STORED clients.js shape (name/definition/behaviors/question/anchor1/
//  anchor4 — NOT the enriched standards/hiringQuestions shape), because that
//  is what a real tenant's record carries today: this proves the assembler's
//  defensive adapter derives the ladder + hiring pages from live-shaped data.
//  culture {purpose, mission} mirrors the seeded summit-2026 client record.
app.get("/culture-proof", async (req, res) => {
  try {
    const PROOF_STORED_VALUES = [
      {
        name: "Extreme Ownership",
        definition: "We own outcomes, not excuses. When something fails on our watch, we fix it and we say so.",
        behaviors: [
          "Describes failures in first person, without blaming circumstances or predecessors",
          "Names what they changed after a failure \u2014 not just what went wrong",
        ],
        question: "Tell me about a time something failed and it was your fault. What happened next?",
        anchor1: "Blames the team, the market, or the boss. \u201cFailure\u201d story is really a story about other people.",
        anchor4: "Unprompted ownership, names the cost, and describes the specific system or habit they changed afterward.",
      },
      {
        name: "Do What You Say",
        definition: "Commitments are sacred. We close every loop \u2014 or renegotiate it out loud before the deadline.",
        behaviors: [
          "Gives examples of keeping commitments at personal cost",
          "Renegotiates proactively rather than going quiet when a commitment is at risk",
        ],
        question: "Tell me about a commitment you realized you couldn't keep. What did you do, and when?",
        anchor1: "Went quiet, hoped nobody noticed, or reframes the miss as someone else's misunderstanding.",
        anchor4: "Flagged it early, renegotiated openly, and can name what it cost them to do so.",
      },
      {
        name: "We Before Me",
        definition: "The team's win outranks personal credit. We share information, share credit, and back decisions we argued against.",
        behaviors: [
          "Credits others by name when describing wins",
          "Supports majority decisions they personally opposed",
        ],
        question: "Tell me about a decision you argued hard against \u2014 and lost. What did you do after?",
        anchor1: "Wins are \u201cI,\u201d failures are \u201cthey.\u201d Undermined or slow-walked decisions they disagreed with.",
        anchor4: "Names teammates in wins without prompting; executed the opposed decision fully and says why that mattered.",
      },
    ];
    // Read Summit's REAL enriched record from clients.js (ESM → dynamic import
    // from CommonJS) so the proof renders the live data — verbatim ladders,
    // manager tips, coaching scripts, multi-hiring, acronym field — exactly what
    // the authed route will feed. Previously this route inlined a thin stub,
    // which is why enriched clients.js changes didn't surface. Falls back to the
    // inline stub only if the import/lookup fails, so the route never hard-errors.
    let proofValues, proofCulture;
    try {
      const clientsMod = await import("./clients.js");
      const summit = clientsMod.getClient("summit-2026");
      proofValues = summit.values;
      proofCulture = summit.culture;
    } catch (e) {
      console.error("culture-proof: clients.js load failed, using inline stub:", e && e.message);
      proofValues = PROOF_STORED_VALUES;
      proofCulture = {
        acronym: null,
        purpose: "To hold a standard most companies only talk about \u2014 in every install, every service call, every conversation between teammates.",
        mission: "At Summit Mechanical, commitments mean something and execution is a discipline, not a hope. We build heating, cooling, and controls systems that last \u2014 and a team that lasts alongside them.",
      };
    }
    const html = buildCultureHTML({
      ctx: { company: "Summit Mechanical" },
      brand: { code: "summit-2026", clientName: "Summit Mechanical", navy: "#171758", blue: "#1F6FB2" },
      values: proofValues,
      culture: proofCulture,
    });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056 });
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ width: "8.5in", height: "11in", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="culture-proof.pdf"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error("culture-proof error:", err);
    res.status(500).json({ error: "proof failed", detail: String(err && err.message || err) });
  }
});

function hiringPayloadReady(body) {
  const src = body && typeof body === "object" ? body : {};
  return !!(src.company || src.name || src.code || src.seat || src.role || src.definition
    || src.jobad || src.jobAd || src.ctx || (src.brand && (src.brand.clientName || src.brand.company)));
}

async function renderSeatPdf(req, res, kind) {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const body = req.body || {};
    if (!hiringPayloadReady(body)) {
      return res.status(400).json({ error: "company, seat, role, definition, or ctx is required" });
    }
    const html = kind === "kit" ? buildInterviewKitHTML(body) : buildHiringGuideHTML(body);
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 816, height: 1056 });
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      width: "8.5in",
      height: "11in",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const seat = (body.seat && (body.seat.title || body.seat)) || (body.role && (body.role.title || body.role.name))
      || (body.ctx && body.ctx.role) || (body.definition && body.definition.role) || "seat";
    const slug = String(seat).replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const fname = slug + (kind === "kit" ? "-interview-kit.pdf" : "-hiring-guide.pdf");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error((kind === "kit" ? "interview-kit-pdf" : "hiring-guide-pdf") + " error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
}

// ── /hiring-guide-pdf and /interview-kit-pdf ──────────────────────────────
//  Seat Hiring Guide and Printable Interview Kit. Accepts the live client
//  record plus a seat (definition, job ad, scorecard, PI Job Target). Older
//  definition-pdf and jobad-pdf shapes still render. Same warm Chrome, US
//  Letter, streamed back as a download. The renderer NEVER calls a model.
app.post("/hiring-guide-pdf", (req, res) => renderSeatPdf(req, res, "guide"));
app.post("/interview-kit-pdf", (req, res) => renderSeatPdf(req, res, "kit"));
app.post("/seat-hiring-guide-pdf", (req, res) => renderSeatPdf(req, res, "guide"));
app.post("/hiring-kit-pdf", (req, res) => renderSeatPdf(req, res, "kit"));

function seatToolsReady(body) {
  const src = body && typeof body === "object" ? body : {};
  return !!(src.company || src.name || src.seat || src.seats || src.functions || src.chart
    || src.card || (src.brand && (src.brand.clientName || src.brand.company)));
}

async function renderSeatToolsPdf(req, res, kind) {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    const body = req.body || {};
    if (!seatToolsReady(body)) {
      return res.status(400).json({ error: "company, seat, seats, functions, or chart is required" });
    }
    const html = kind === "chart" ? buildOwnershipChartHTML(body) : buildRoleCardHTML(body);
    const chart = kind === "chart" ? readOwnershipChart(body) : null;
    const six = chart && chart.view === "six-functions";
    const viewport = kind === "role"
      ? { width: 816, height: 1056 }
      : (six ? { width: 1632, height: 1056 } : { width: 1056, height: 816 });
    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.setContent(html, { waitUntil: "networkidle0" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      width: kind === "role" ? "8.5in" : (six ? "17in" : "11in"),
      height: kind === "role" ? "11in" : (six ? "11in" : "8.5in"),
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    await page.close();
    const pdfBuffer = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const slugSrc = kind === "chart"
      ? ((chart && chart.company && chart.company.name) || "company")
      : ((body.seat && (body.seat.title || body.seat)) || body.role || "seat");
    const slug = String(slugSrc).replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const fname = slug + (kind === "chart"
      ? (six ? "-ownership-chart-six-functions.pdf" : "-ownership-chart.pdf")
      : "-role-card.pdf");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    res.status(200).end(pdfBuffer);
  } catch (err) {
    console.error((kind === "chart" ? "ownership-chart" : "role-card") + " error:", err);
    res.status(500).json({ error: "PDF generation failed", detail: String(err && err.message || err) });
  }
}

// ── /role-card and /ownership-chart ──────────────────────────────────────
//  Know Your Role Card (2 Letter portrait pages) and Results Ownership Chart
//  (Letter landscape three-bucket view, or 11x17 six-function view). Same
//  warm Chrome as the other 2027 decks. The renderer NEVER calls a model.
app.post("/role-card-pdf", (req, res) => renderSeatToolsPdf(req, res, "role"));
app.post("/role-card", (req, res) => renderSeatToolsPdf(req, res, "role"));
app.post("/know-your-role-pdf", (req, res) => renderSeatToolsPdf(req, res, "role"));
app.post("/ownership-chart-pdf", (req, res) => renderSeatToolsPdf(req, res, "chart"));
app.post("/ownership-chart", (req, res) => renderSeatToolsPdf(req, res, "chart"));
app.post("/results-ownership-chart-pdf", (req, res) => renderSeatToolsPdf(req, res, "chart"));

// ── /site-colors ─────────────────────────────────────────────────────────
//  Load a URL in REAL Chrome (so JS-applied color, image logos, and external
//  stylesheets all render), screenshot the above-the-fold view, and sample the
//  dominant BRAND colors a human actually sees. This is the reliable version of
//  "pull colors from the website" — it sees the rendered page, not the raw HTML,
//  so it gets a brand's true green/purple instead of structural framework hexes.
//
//  Request:  { url }                       (plus x-render-secret if configured)
//  Response: { colors: ["#aabbcc", ...], readable: true }
//            { colors: [], readable: false, reason }   on failure (never throws
//            up the stack so the caller can fall back to logo-color extraction).
app.post("/site-colors", async (req, res) => {
  if (SHARED_SECRET && req.get("x-render-secret") !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }
  const { url } = req.body || {};
  if (!url || typeof url !== "string") {
    return res.status(400).json({ error: "url is required" });
  }

  // Normalize: prepend https:// when no scheme; reject anything that isn't a
  // valid http(s) URL so we never hand Chrome garbage.
  let target;
  try {
    const withScheme = /^https?:\/\//i.test(url.trim()) ? url.trim() : "https://" + url.trim();
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return res.status(200).json({ colors: [], readable: false, reason: "bad_url" });
    }
    target = u.toString();
  } catch {
    return res.status(200).json({ colors: [], readable: false, reason: "bad_url" });
  }

  let page;
  try {
    const browser = await getBrowser();
    page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    // A real UA helps with sites that sniff for bots.
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
    );
    // Bounded navigation: give the page up to 15s to reach a settled state.
    await page.goto(target, { waitUntil: "networkidle2", timeout: 15000 });
    // Small settle for fonts/hero imagery to paint.
    await new Promise((r) => setTimeout(r, 600));

    const shot = await page.screenshot({ type: "png", fullPage: false });
    await page.close(); page = null;

    const colors = await extractDominantColors(shot, 6);
    if (!colors.length) {
      return res.status(200).json({ colors: [], readable: false, reason: "empty" });
    }
    return res.status(200).json({ colors, readable: true });
  } catch (err) {
    if (page) { try { await page.close(); } catch (_) {} }
    // Classify the failure so the caller can show an honest message.
    const msg = String((err && err.message) || err);
    let reason = "unreachable";
    if (/timeout/i.test(msg)) reason = "timeout";
    else if (/net::ERR_NAME_NOT_RESOLVED|ENOTFOUND/i.test(msg)) reason = "unreachable";
    else if (/net::ERR_CONNECTION|ECONNREFUSED/i.test(msg)) reason = "server_down";
    console.error("site-colors error:", msg);
    return res.status(200).json({ colors: [], readable: false, reason });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Debrief PDF service listening on ${PORT}`));
