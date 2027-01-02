// Live forwarded payload + 2027 deliverable checks. Builds HTML only.
// No Chrome, no network, no Redis.

const { buildCultureHTML } = require("./assemble-culture.js");
const { buildPlaybookHTML } = require("./assemble-playbook.js");
const { buildDebriefHTML } = require("./assemble.js");
const { buildOneSheetHTML } = require("./assemble-onesheet.js");
const { buildDefinitionHTML } = require("./definition-engine.js");
const { resolveDeckBrand } = require("./brand-read.js");
const { adaptValue } = require("./value-read.js");

let passed = 0;
let failed = 0;

function ok(name, cond, detail) {
  if (cond) {
    passed += 1;
    console.log("  ok   " + name);
  } else {
    failed += 1;
    console.log("  FAIL " + name + (detail ? " :: " + detail : ""));
  }
}

function includes(html, needle) {
  return String(html || "").includes(needle);
}

const LIVE_LOGO = "data:image/png;base64,LIVELOGOAAA";
const LIVE_LOGO_DARK = "data:image/png;base64,LIVELOGODARKBBB";
const LIVE_COLOR = "#C45C26";
const LIVE_TAGLINE = "Care that holds";

const VALUES_2027 = [
  {
    name: "Own the outcome",
    definition: "We finish what we start.",
    excellence: ["Names the miss and the fix in the same conversation"],
    mediocrity: ["Owns the miss when asked"],
    antiValue: ["Hands the miss to someone else"],
    behaviors: ["Closes the loop without being chased"],
    actions: ["Ask what they changed afterward"],
    decisionLens: "Did they own the result?",
    questions: ["Tell me about a result you owned after it went wrong."],
  },
];

const VALUES_LEGACY = [
  {
    name: "Keep the promise",
    definition: "A commitment is a commitment.",
    standards: {
      aPlayer: ["Renegotiates early and out loud"],
      meets: ["Keeps most promises"],
      unacceptable: ["Goes quiet when a promise slips"],
    },
    question: "Tell me about a promise you could not keep.",
    behaviors: ["Flags risk before the deadline"],
  },
];

function livePayload(overrides) {
  return {
    code: "live-acme-2027",
    company: "Acme Field Co",
    values: VALUES_2027,
    culture: {
      purpose: "Keep every job honest.",
      mission: "Acme Field Co builds work that lasts.",
    },
    branding: {
      brandColor: LIVE_COLOR,
      logo: LIVE_LOGO,
      logoDark: LIVE_LOGO_DARK,
      tagline: LIVE_TAGLINE,
    },
    vocabulary: "trueseat",
    ...overrides,
  };
}

function renderCulture(payload) {
  const brand = resolveDeckBrand({
    ...(payload.branding || {}),
    code: payload.code,
    clientName: payload.company,
    vocabulary: payload.vocabulary,
    branding: payload.branding || {},
  }, { company: payload.company });
  return buildCultureHTML({
    ctx: { company: payload.company },
    brand,
    values: payload.values,
    culture: payload.culture,
  });
}

function renderPlaybook(payload) {
  const brand = resolveDeckBrand({
    ...(payload.branding || {}),
    code: payload.code,
    clientName: payload.company,
    vocabulary: payload.vocabulary,
    branding: payload.branding || {},
  }, { company: payload.company });
  return buildPlaybookHTML({
    ctx: { company: payload.company },
    brand,
    values: payload.values,
  });
}

async function main() {
  const clients = await import("./clients.js");

  console.log("live payload resolution");
  const live = await clients.resolveClient(livePayload());
  ok("live payload resolves without a demo code", !!(live && live.company === "Acme Field Co"));
  ok("live payload keeps 2027 values", !!(live && live.values && live.values[0] && live.values[0].excellence));
  ok("live payload keeps brandColor", !!(live && live.branding && live.branding.brandColor === LIVE_COLOR));
  ok("live payload keeps logo", !!(live && live.branding && live.branding.logo === LIVE_LOGO));
  ok("live payload keeps logoDark", !!(live && live.branding && live.branding.logoDark === LIVE_LOGO_DARK));
  ok("live payload keeps tagline", !!(live && live.branding && live.branding.tagline === LIVE_TAGLINE));
  ok("unknown live code does not 404 when values are forwarded", !!(live && live.values.length === 1));

  const demo = await clients.resolveClient({ code: "summit-2026" });
  ok("code-only demo client still resolves", !!(demo && demo.company === "Summit Mechanical"));
  ok("code-only demo client still has values", !!(demo && Array.isArray(demo.values) && demo.values.length > 0));

  const missing = await clients.resolveClient({ code: "not-a-real-client" });
  ok("unknown code-only request stays missing", missing == null);

  console.log("value shapes");
  const read2027 = adaptValue(VALUES_2027[0]);
  ok("2027 excellence fills standards.aPlayer", read2027.standards.aPlayer[0] === VALUES_2027[0].excellence[0]);
  ok("2027 mediocrity fills standards.meets", read2027.standards.meets[0] === VALUES_2027[0].mediocrity[0]);
  ok("2027 antiValue fills standards.unacceptable", read2027.standards.unacceptable[0] === VALUES_2027[0].antiValue[0]);
  ok("2027 questions fill question", read2027.question === VALUES_2027[0].questions[0]);
  const readLegacy = adaptValue(VALUES_LEGACY[0]);
  ok("legacy aPlayer fills excellence", readLegacy.excellence[0] === VALUES_LEGACY[0].standards.aPlayer[0]);
  ok("legacy meets fills mediocrity", readLegacy.mediocrity[0] === VALUES_LEGACY[0].standards.meets[0]);
  ok("legacy unacceptable fills antiValue", readLegacy.antiValue[0] === VALUES_LEGACY[0].standards.unacceptable[0]);

  console.log("culture and playbook branding");
  const culture2027 = renderCulture(livePayload());
  const playbook2027 = renderPlaybook(livePayload());
  const cultureLegacy = renderCulture(livePayload({ values: VALUES_LEGACY }));
  const playbookLegacy = renderPlaybook(livePayload({ values: VALUES_LEGACY }));

  for (const [label, html] of [
    ["culture 2027", culture2027],
    ["playbook 2027", playbook2027],
    ["culture legacy", cultureLegacy],
    ["playbook legacy", playbookLegacy],
  ]) {
    ok(label + " renders html", typeof html === "string" && html.includes("<html"));
    ok(label + " uses live company", includes(html, "Acme Field Co"));
    ok(label + " uses live brandColor", includes(html, LIVE_COLOR));
    ok(label + " uses live logo", includes(html, LIVE_LOGO_DARK) || includes(html, LIVE_LOGO));
    ok(label + " uses live tagline", includes(html, LIVE_TAGLINE));
    ok(label + " has no Heating tagline", !includes(html, "Heating · Cooling · Controls"));
  }
  ok("culture 2027 prints excellence", includes(culture2027, "Names the miss and the fix in the same conversation"));
  ok("culture legacy prints aPlayer", includes(cultureLegacy, "Renegotiates early and out loud"));
  ok("playbook 2027 prints the 2027 question", includes(playbook2027, "Tell me about a result you owned after it went wrong."));
  ok("playbook legacy prints the legacy question", includes(playbookLegacy, "Tell me about a promise you could not keep."));

  const xss = renderCulture(livePayload({
    company: "Acme <script>alert(1)</script>",
    branding: {
      brandColor: LIVE_COLOR,
      logo: LIVE_LOGO,
      logoDark: LIVE_LOGO_DARK,
      tagline: "Hold <b>fast</b>",
    },
  }));
  ok("culture escapes company markup", !includes(xss, "<script>alert(1)</script>") && includes(xss, "Acme &lt;script&gt;alert(1)&lt;/script&gt;"));
  ok("culture escapes tagline markup", !includes(xss, "Hold <b>fast</b>") && includes(xss, "Hold &lt;b&gt;fast&lt;/b&gt;"));

  console.log("vocabulary");
  const cultureTrue = renderCulture(livePayload({ vocabulary: "trueseat" }));
  const culturePin = renderCulture(livePayload({ vocabulary: "pinnacle" }));
  const playbookTrue = renderPlaybook(livePayload({ vocabulary: "trueseat" }));
  const playbookPin = renderPlaybook(livePayload({ vocabulary: "pinnacle" }));
  ok("trueseat culture uses Our foundation", includes(cultureTrue, "Our foundation"));
  ok("trueseat culture hides Our pinnacle", !includes(cultureTrue, "Our pinnacle") && !includes(cultureTrue, "Our Pinnacle"));
  ok("pinnacle culture uses Our pinnacle", includes(culturePin, "Our pinnacle"));
  ok("trueseat culture uses Team Assessment", includes(cultureTrue, "Team Assessment"));
  ok("trueseat culture hides Talent Assessment", !includes(cultureTrue, "Talent Assessment"));
  ok("pinnacle culture uses Talent Assessment", includes(culturePin, "Talent Assessment"));
  ok("trueseat culture uses priorities", includes(cultureTrue, "priorities"));
  ok("pinnacle culture uses Rocks", includes(culturePin, "Rocks"));
  ok("trueseat playbook hides Talent Assessment", !includes(playbookTrue, "Talent Assessment"));
  ok("pinnacle playbook uses Talent Assessment", includes(playbookPin, "Talent Assessment"));
  ok("trueseat playbook keeps Predictive Index label", includes(playbookTrue, "Predictive Index Behavioral Assessment"));

  const defBase = {
    definition: {
      rolePurpose: "Keep the seat clear.",
      obsessionsFull: [{ name: "Follow through", behaviors: ["Close the loop"] }],
      winTheWeekKpis: [{ metric: "Jobs closed", definition: "Finished work", target: "12" }],
    },
    ctx: { role: "Lead", company: "Acme Field Co" },
    logoDark: "",
  };
  const defTrue = buildDefinitionHTML({
    ...defBase,
    brand: { clientName: "Acme Field Co", navy: "#171758", navyDark: "#0A0A34", accent: "#EA6B47", vocabulary: "trueseat" },
  });
  const defPin = buildDefinitionHTML({
    ...defBase,
    brand: { clientName: "Acme Field Co", navy: "#171758", navyDark: "#0A0A34", accent: "#EA6B47", vocabulary: "pinnacle" },
  });
  ok("trueseat definition uses The Right Levers", includes(defTrue, "The Right Levers"));
  ok("trueseat definition hides Obsessions", !includes(defTrue, "Obsessions"));
  ok("trueseat definition uses The Gauges", includes(defTrue, "The Gauges"));
  ok("trueseat definition hides Win the Week", !includes(defTrue, "Win the Week"));
  ok("pinnacle definition uses Obsessions", includes(defPin, "Obsessions"));
  ok("pinnacle definition uses Win the Week", includes(defPin, "Win the Week"));

  console.log("powered by Ready Aim Climb");
  const racCulture = renderCulture(livePayload({
    branding: {
      brandColor: LIVE_COLOR,
      logo: LIVE_LOGO,
      logoDark: LIVE_LOGO_DARK,
      tagline: LIVE_TAGLINE,
      poweredBy: "Powered by Ready Aim Climb",
    },
  }));
  const racPlaybook = renderPlaybook(livePayload({
    branding: {
      brandColor: LIVE_COLOR,
      logo: LIVE_LOGO,
      logoDark: LIVE_LOGO_DARK,
      tagline: LIVE_TAGLINE,
      poweredBy: "Powered by Ready Aim Climb",
    },
  }));
  ok("direct RAC culture shows Powered by Ready Aim Climb", includes(racCulture, "Powered by Ready Aim Climb"));
  ok("direct RAC playbook shows Powered by Ready Aim Climb", includes(racPlaybook, "Powered by Ready Aim Climb"));
  ok("white-label culture hides Powered by Ready Aim Climb", !includes(culture2027, "Powered by Ready Aim Climb"));
  ok("white-label playbook hides Powered by Ready Aim Climb", !includes(playbook2027, "Powered by Ready Aim Climb"));

  console.log("2027 culture codified sections");
  const VALUES_FIVE = [
    VALUES_2027[0],
    VALUES_LEGACY[0],
    { name: "Help the crew", definition: "We lift each other.", excellence: ["Steps in without being asked"], mediocrity: ["Helps when asked"], antiValue: ["Lets a teammate fail"], behaviors: ["Shares the load"], actions: ["Ask who needs help"], decisionLens: "Did this help the crew?", questions: [{ question: "Tell me about a teammate you helped.", listenFor: "Got close and helped.", watchFor: "Left it to the boss." }, { question: "Tell me about a disagreement at work.", listenFor: "Went to the person.", watchFor: "Kept score." }], underPressure: "A teammate is behind and people are starting to talk.", excellenceDoes: "Go over and finish the work together.", coachingScript: "You were right about the miss. The way it was handled left them on their own. What will you say today?" },
    { name: "Check the work", definition: "We inspect before it moves.", excellence: ["Finds the miss and the reason"], mediocrity: ["Checks the box"], antiValue: ["Skips the check"], behaviors: ["Follows the process"], actions: ["Record the number"], decisionLens: "Have we checked the details?" },
    { name: "Get better", definition: "We improve every week.", excellence: ["Tests one change and measures it"], mediocrity: ["Has the idea, never says it"], antiValue: ["Shoots down every new idea"], behaviors: ["Looks for a better way"], actions: ["Bring one idea"], decisionLens: "Is this the best way to serve?" },
  ];
  const cultureFive = renderCulture(livePayload({ values: VALUES_FIVE }));
  const sections = [
    "Culture",
    "Codified",
    "Why we exist and what we protect.",
    "You are the culture. Own it.",
    "Every value gets four layers and three lines.",
    "How we operate.",
    "How we show up. Every time.",
    "Hold every hard call up to the light.",
    "Four formats. Ten minutes a week.",
    "Mark the behavior. Then grade the pattern.",
    "Quarterly Culture grade",
    "What a finished grade looks like.",
    "Two grades. One clear picture.",
    "Six people. One picture. Clear next steps.",
    "Coach the behavior. Point to the value.",
    "Words for the hard ones.",
    "Hire the character. Train the skill.",
    "Values are gates, not tiebreakers.",
    "A playbook in a binder is dead.",
    "Seven things we expect from every leader.",
    "The standard",
  ];
  for (const section of sections) {
    ok("culture five prints " + section, includes(cultureFive, section));
  }
  ok("culture five uses body class n5", includes(cultureFive, 'class="n5"'));
  ok("culture five has 26 pages", (cultureFive.match(/<section class="page/g) || []).length === 26);
  ok("culture five embeds Barlow", includes(cultureFive, "font-family:Barlow") && includes(cultureFive, "woff2"));
  ok("culture five uses page box class", includes(cultureFive, 'class="page raw "') && includes(cultureFive, 'class="page poster "'));
  ok("culture 2027 prints under pressure prompt", includes(culture2027, "Under pressure"));
  ok("culture legacy prints aPlayer as excellence", includes(cultureLegacy, "Renegotiates early and out loud"));
  ok("culture five labels fictional grade example", includes(cultureFive, "Fictional sample example"));
  ok("culture five people page is a discussion prompt", includes(cultureFive, "Discussion prompt") && includes(cultureFive, "Person / role"));
  ok("culture five has no computed verdict language", !includes(cultureFive, "Trueseat computes") && !includes(cultureFive, "Panel Verdict"));
  ok("culture five has no Peak Ride leak", !includes(cultureFive, "Peak Ride") && !includes(cultureFive, "Mason Carter") && !includes(cultureFive, "Safety First"));
  ok("culture five has no HVAC leak", !includes(cultureFive, "HVAC") && !includes(cultureFive, "Heating") && !includes(cultureFive, "Summit Mechanical"));
  ok("culture five has no em dash", !includes(cultureFive, "\u2014") && !includes(cultureFive, "\u2013"));
  ok("culture five derives deeper token", /--deeper:#[0-9a-f]{6}/i.test(cultureFive));
  ok("culture five derives accT token", /--accT:#[0-9a-f]{6}/i.test(cultureFive));

  console.log("legacy verdict copy removed");
  const debrief = buildDebriefHTML({
    report: {
      recommendation: "probe",
      recommendationRationale: "The panel still has open questions.",
      candidateSummary: "The scorecards agree on the work history.",
      criteria: [{ name: "Owns the work", signal: "strong", evidence: "Closed the last three jobs.", interviewers: ["Alex"] }],
      valuesLane: [{ name: "Own the outcome", verdict: "aligned", ratings: "5", evidence: "Named the miss." }],
      disagreements: [],
      haloRisks: [],
      unknowns: [{ gap: "Night coverage", suggestedQuestion: "Walk me through the last after-hours call." }],
    },
    ctx: { candidate: "Jordan Hale", role: "Lead", company: "Acme Field Co", interviewers: ["Alex", "Sam"] },
    brand: { clientName: "Acme Field Co", navy: "#171758", navyDark: "#0A0A34", accent: "#EA6B47", blue: "#4F79C2", date: "December 28, 2026" },
    logoDark: "",
  });
  ok("debrief html has no Panel Verdict", !includes(debrief, "Panel Verdict"));
  ok("debrief html has no Advance to Probe Further", !includes(debrief, "Advance to Probe Further"));

  const onesheet = buildOneSheetHTML({
    prep_blocks: [{ lane: "pi", locked: true }],
    ctx: { candidate: "Jordan Hale", role: "Lead", company: "Acme Field Co" },
    brand: { clientName: "Acme Field Co", navy: "#171758", accent: "#EA6B47" },
    logoDark: "",
  });
  ok("onesheet html has no whether they'll do it well", !includes(onesheet, "whether they'll do it well"));

  ok("playbook html has no highest qualified scorer wins", !includes(playbook2027, "highest qualified scorer wins"));
  ok("playbook html has no score PI alignment out of 10", !includes(playbook2027, "score PI alignment out of 10"));
  ok("playbook PI row is not scored out of 10", /PI Alignment[\s\S]{0,800}Discuss/.test(playbook2027) && !/PI Alignment[\s\S]{0,800}__ \/ 10/.test(playbook2027));

  console.log("");
  console.log(passed + " passed, " + failed + " failed");
  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
