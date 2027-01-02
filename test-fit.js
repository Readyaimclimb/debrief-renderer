// Opens every document in real Chrome with normal, long and short content, and
// fails on anything a reader would call broken: text off the page, text in the
// footer, cut-off text, tiny type, a stretched logo. SHOTS=dir also saves pictures.
const fs = require("fs"), path = require("path"), puppeteer = require("puppeteer");
const { openDocument, problems } = require("./lib/pdf.js");
const { buildDebriefHTML } = require("./assemble.js");
const { buildRoadmapHTML } = require("./roadmap-engine.js");
const { buildDefinitionHTML } = require("./definition-engine.js");
const { buildJobAdHTML } = require("./jobad-engine.js");
const { buildOneSheetHTML } = require("./assemble-onesheet.js");
const { buildPlaybookHTML } = require("./assemble-playbook.js");
const { buildCultureHTML } = require("./assemble-culture.js");
const { buildHiringGuideHTML, buildInterviewKitHTML } = require("./assemble-hiring-guide.js");
const { buildRoleCardHTML } = require("./assemble-role-card.js");
const { buildOwnershipChartHTML } = require("./assemble-ownership-chart.js");
const { resolveDeckBrand } = require("./brand-read.js");

const TALK = [
  "Keep every install on schedule and every customer informed, so the field team starts each day ready and the office never has to guess where a job stands.",
  "Tell me about a time a job slipped and you had to call the customer before they called you. What did you say, and what happened next?",
  "Names the miss early, says what changed, and shows the number before and after.",
  "Talks about the team in general and never says what they did themselves.",
  "Close every open work order within 24 hours of the crew leaving the site",
  "Respond to new service requests within two business hours, with a date on the calendar",
  "Hold a fifteen minute stand-up with the lead installers every Monday, Wednesday and Friday",
  "Own the weekly capacity plan across four crews, and flag any week above 95% by Thursday noon",
];
const NAMES = ["Own the outcome", "Do the right thing", "Communicate early and clearly", "Leave it better than you found it", "Protect the customer", "Grow on purpose", "Work as one team"];
const SIZES = {
  normal: { n: 3, t: (i) => TALK[i % TALK.length] },
  long: { n: 7, t: (i) => [0, 1, 2].map((k) => TALK[(i + k) % TALK.length]).join(" ") },
  short: { n: 1, t: () => "Close the loop." },
};
const LOGO = "data:image/png;base64," + fs.readFileSync(path.join(__dirname, "seat-hiring-guide/images/rac-logo-on-light.png")).toString("base64");

function documents({ n, t }, size) {
  const many = (k, f) => Array.from({ length: Math.max(1, k) }, (_, i) => f(i)), lines = (k, from = 4) => many(k, (i) => t(from + i));
  const seat = size === "long" ? "Customer Experience and Field Operations Coordinator" : "Service Dispatcher", company = size === "long" ? "Lakeside Mechanical Heating and Air Conditioning Services" : "Lakeside Mechanical";
  const person = size === "long" ? "Alexandria Montgomery-Whitfield" : "Dana Whitfield", short = (i) => NAMES[i % NAMES.length];
  const brand = { clientName: company, navy: "#14213D", navyDark: "#0A1224", accent: "#B4302B", date: "January 4, 2027" }, ctx = { role: seat, company, candidate: person, interviewers: many(n, (i) => ["Marcus Reyes", "Lee Lead", "Jo Park", "Sam Cho", "Pat Diaz", "Kim Ortiz", "Ray Lund"][i]), theWin: t(0) };
  const logoDark = size === "short" ? "" : LOGO;
  const branding = { brandColor: "#B4302B", navy: "#14213D", accent: "#B4302B", logo: LOGO, logoDark: LOGO };
  const gauges = many(size === "long" ? 6 : n, (i) => ({ metric: ["Jobs closed on time", "First response time", "Callback rate", "Crew utilization", "Customer rating", "Records complete"][i], definition: t(4 + i), target: ["96%", "Under 2 hours", "Less than 3% a month", "85 to 95%", "4.8 or higher", "100%"][i] }));
  const definition = { rolePurpose: t(0), primaryGoal: { statement: t(7), line: t(7), target: "96%", timeframe: "12 months" }, winTheWeekKpis: gauges, obsessionsFull: many(Math.min(n, 5), (i) => ({ name: short(i), behaviors: lines(Math.min(n, 4), i + 4) })), whatGreatLooksLike: lines(n), playbooks: many(n, (i) => ({ name: ["Dispatch board", "Emergency calls", "Parts runs", "End of day close", "Warranty work", "New crew member", "Storm week"][i], mode: i % 2 ? "execute" : "own", notes: t(i) })), reportsTo: "Operations Manager", crossFunctional: ["Sales", "Warehouse", "Accounting", "Field crews"].slice(0, n + 1) };
  const values = many(Math.min(Math.max(n, 2), 6), (i) => ({ name: short(i), definition: t(i), excellence: lines(Math.min(n, 3)), mediocrity: lines(Math.min(n, 3), 5), antiValue: lines(Math.min(n, 3), 3), behaviors: lines(Math.min(n, 4)), actions: lines(Math.min(n, 3), 6), decisionLens: "Would I be proud to explain this to the customer?", questions: lines(Math.min(n, 3), 1) }));
  const ad = { company, branding, role: { title: seat, duties: lines(n + 2), expectations: lines(n, 5), pay: "$70,000-$80,000", benefits: ["Health, dental and vision", "401(k) with match", "Paid training", "Company phone"].slice(0, n + 1), location: "Pooler, GA", workArrangement: "On site, Monday to Friday", growthPath: t(6) }, why: { headline: "Keep the day running when everyone else is moving.", body: t(0) }, values: { intro: "How we work.", values: many(n, (i) => ({ name: short(i), line: t(i + 4) })) }, notFor: lines(n, 3), candidate: { summary: t(2), youThrive: lines(n, 4) }, cta: "Tell us about a day that went sideways and how you got it back.", screeningQuestion: t(1), eeoLine: `${company} is an equal opportunity employer.` };
  const competencies = many(Math.max(n, 3), (i) => ({ name: short(i), question: t(1 + i), listenFor: t(2), gate: i < 2 }));
  const guide = { company, vocabulary: "trueseat", branding, values, role: { title: seat, ...definition, competencies }, definition, jobAd: { sections: { why: ad.why, role: { responsibilities: ad.role.duties, expectations: ad.role.expectations, payRange: ad.role.pay }, candidate: ad.candidate, notFor: { points: ad.notFor }, cta: { cta: ad.cta } } }, piJobTarget: { A: { low: -0.4, high: 0.8 }, B: { low: -1.2, high: 0.2 }, C: { low: 0.1, high: 1.1 }, D: { low: 0.4, high: 1.4 }, summary: t(0) } };
  const block = (lane) => (i) => ({ lane, name: short(i), intro: t(i), purpose: t(2), questions: lines(n + 1, 1), green: lines(n, 2).map((text) => ({ text })), red: lines(n, 3).map((text) => ({ text })) });
  const prep = [...many(n, block("values")), ...many(n, block("competencies")), { lane: "pi", live: true, name: "How they work, and what the seat needs", intro: t(0), drives: many(Math.min(n + 1, 4), (i) => ({ label: ["Taking charge", "Working with people", "Steady pace", "Getting it exactly right"][i], direction: i % 2 ? "align" : "stretch", read: t(i), probe: t(1), first90: t(6) })) }, { lane: "skills", name: "Skills", intro: t(2), skills: many(n, (i) => ({ name: gauges[i % gauges.length].metric, probe: t(1), verify: t(5) })) }];
  const report = { criteria: many(n + 1, (i) => ({ name: short(i), signal: ["strong", "mixed", "concern", "insufficient"][i % 4], interviewers: ctx.interviewers.slice(0, 2), evidence: t(i) })), valuesSummary: t(0), valuesLane: many(n, (i) => ({ name: short(i), verdict: ["aligned", "watch", "veto"][i % 3], ratings: "3, 2, 3", evidence: t(i + 2) })), piNote: t(0), disagreements: many(Math.min(n, 3), (i) => ({ topic: t(i + 4), positions: [{ interviewer: "Marcus Reyes", view: t(2) }, { interviewer: "Lee Lead", view: t(3) }], whyItMatters: t(0) })), haloRisks: lines(n, 2), unknowns: many(n, (i) => ({ gap: t(4 + i), suggestedQuestion: t(1) })) };
  const phase = (i) => ({ milestone: { outcome: t(7 - i), hireKnows: t(2), managerKnows: t(4) }, learning: lines(n + 1), deliverables: lines(n + 1, 5), relationships: many(n, (k) => ({ who: ["Marcus Reyes, field lead", "Lee Lead, warehouse", "Jo Park, accounting", "Sam Cho", "Pat Diaz", "Kim Ortiz", "Ray Lund"][k], why: t(k + 4) })), checkInRhythm: t(6), escalation: t(5) });
  const chart = (k, view) => ({ company: { name: company, logo: LOGO, purpose: t(0), pinnacle: t(4), tagline: "On time. Every time." }, branding: { brandDeep: "#14213D", brandAccent: "#B4302B", brandText: "#8F2420", logo: LOGO }, vocabulary: "trueseat", view, leadership: [{ role: "Owner", owner: "Morgan Ellis", status: "filled", summary: "Vision and owner decisions", responsibilities: ["Set direction"] }], functions: [["sales", "Sales", "get-work"], ["operations", "Operations", "do-work"], ["finance", "Finance", "get-paid"], ["marketing", "Marketing", "get-work"], ["office", "Office administration", "do-work"], ["hr", "Human resources", "all"]].slice(0, k).map(([id, name, bucket]) => ({ id, name, bucket, icon: "flag", tagline: "On time", summary: name, owner: { name: "Priya Shah", status: "filled" }, mission: "Keep it clear.", responsibilities: ["Weekly numbers"] })), seats: many(size === "long" ? 18 : n + 2, (i) => ({ id: "s" + i, title: ["Service Dispatcher", "Field Sales", "Shop Lead", "Parts Counter", "Billing Clerk", "Office Coordinator"][i % 6], owner: i % 4 ? "Casey Nguyen" : "Open", status: i % 4 ? "filled" : "open", bucket: ["do-work", "get-work", "get-paid"][i % 3], functionId: ["operations", "sales", "finance"][i % 3], summary: "Weekly work", responsibilities: ["Own the weekly result", "Ask early"] })) });
  const deck = resolveDeckBrand({ ...branding, clientName: company, branding }, { company });
  const culture = { purpose: t(0), mission: t(4), vision: t(7), pinnacle: t(7) };
  return {
    "interview-guide": [buildOneSheetHTML({ prep_blocks: prep, ctx, brand, logoDark })],
    debrief: [buildDebriefHTML({ report, ctx, brand, logoDark })],
    "30-60-90": [buildRoadmapHTML({ roadmap: { phases: { learn: phase(0), contribute: phase(1), own: phase(2) } }, ctx, brand, logoDark })],
    definition: [buildDefinitionHTML({ definition, ctx, brand, logoDark })],
    "job-ad": [buildJobAdHTML(ad)],
    "hiring-guide": [buildHiringGuideHTML(guide)],
    "interview-kit": [buildInterviewKitHTML(guide)],
    culture: [buildCultureHTML({ ctx: { company }, brand: deck, values, culture })],
    playbook: [buildPlaybookHTML({ ctx: { company }, brand: deck, values })],
    "role-card": [buildRoleCardHTML({ ...guide, seat, facts: [{ label: "In this seat", value: person, status: "filled" }, { label: "Reports to", value: "Operations Manager" }], goal: { type: "text", status: "set", value: t(7), caption: "12 months" }, purpose: t(0), metrics: gauges.map((g) => ({ value: g.target, label: g.metric })), obsessions: many(Math.max(3, Math.min(n, 5)), (i) => ({ title: short(i), text: t(4 + i) })), responsibilities: lines(n + 1), playbooks: ["Dispatch board", "Emergency calls"], decisions: [], worksWith: ["Sales", "Warehouse"], great: lines(Math.min(n, 4)), statement: t(0), reviewQuestions: lines(3, 1) })],
    "ownership-chart": [buildOwnershipChartHTML(chart(3, "three-buckets")), { width: 1056, height: 816 }],
    "ownership-chart-six": [buildOwnershipChartHTML(chart(6, "six-functions")), { width: 1632, height: 1056 }],
  };
}

(async () => {
  const only = process.env.ONLY, shots = process.env.SHOTS;
  const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"], executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || "/usr/bin/google-chrome" });
  let bad = 0;
  for (const size of Object.keys(SIZES)) for (const [name, [html, viewport]] of Object.entries(documents(SIZES[size], size))) {
    if (only && !`${name}-${size}`.match(new RegExp(only))) continue;
    const page = await openDocument(browser, html, { title: name, viewport });
    const found = await page.evaluate(problems), pages = (await page.$$("section.page, .page, .sheet")).length;
    if (shots) { fs.mkdirSync(shots, { recursive: true }); const el = await page.$$("section.page, .page, .sheet"); for (let i = 0; i < el.length; i++) await el[i].screenshot({ path: path.join(shots, `${name}-${size}-${String(i + 1).padStart(2, "0")}.png`) }); }
    console.log(`  ${found.length ? "FAIL" : "ok  "} ${name}, ${size}: ${pages} pages${found.length ? "\n         " + found.slice(0, 12).join("\n         ") : ""}`);
    if (found.length) bad++;
    await page.close();
  }
  await browser.close();
  console.log(bad ? `${bad} documents need work` : "every document fits");
  process.exit(bad ? 1 : 0);
})();
