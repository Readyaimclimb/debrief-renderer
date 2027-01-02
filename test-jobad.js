// Job Ad PDF checks. Builds HTML only. Fixtures are fictional Northline Field Co
// and Cedar Pine Workshop. No real client names or numbers.

const { buildJobAdHTML, readJobAd, DEFAULT_EEO } = require("./jobad-engine.js");
const { safeLogo, hexColor, esc } = require("./lib/seat-tools-safe.js");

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

function sectionOrder(html) {
  const keys = ["hook", "duties", "expectations", "values", "notFor", "candidate", "pay", "apply", "eeo"];
  let last = -1;
  for (let i = 0; i < keys.length; i += 1) {
    const at = String(html).indexOf('data-section="' + keys[i] + '"');
    if (at < 0 || at < last) return false;
    last = at;
  }
  return true;
}

function banned(html, label) {
  ok(label + " has no em dash", !includes(html, "\u2014") && !includes(html, "\u2013"));
  ok(label + " has no Hire2Scale", !includes(html, "Hire2Scale") && !includes(html, "Hire 2 Scale"));
  ok(label + " has no real-client leak", !/Brilliant Equipment|Peak Ride|Peak Ride Bicycles|Nick Yaws/i.test(html));
}

const LOGO = "data:image/png;base64,NORTHLINELOGOAAA";

function livePayload(overrides) {
  return {
    company: "Northline Field Co",
    branding: {
      brandColor: "#C45C26",
      navy: "#1b3a4b",
      accent: "#d97706",
      gold: "#e0b15a",
      logo: LOGO,
    },
    role: {
      title: "Field Service Lead",
      duties: [
        "Run the morning board",
        "Close jobs the same day",
        "Coach the crew on the standard",
        "Write the handoff before you leave",
      ],
      expectations: [
        "96% of jobs closed on time",
        "0 safety misses",
        "100% of records complete",
      ],
      pay: "$68,000 to $76,000",
      benefits: ["Health coverage", "Paid training", "Tool allowance"],
      location: "Boise, Idaho",
      workArrangement: "On site, Monday to Friday",
    },
    why: {
      headline: "The crew is waiting on a clear plan.",
      body: "You keep the day honest and leave every job ready for the next person.",
    },
    values: {
      intro: "We work the same way on every job.",
      values: [
        { name: "Own the outcome", line: "Finish what you start." },
        { name: "Check the work", line: "Inspect before it moves." },
        { name: "Help the crew", line: "Lift the person beside you." },
      ],
    },
    notFor: [
      "You want a seat with no weekly numbers.",
      "You leave misses for someone else to find.",
      "You skip the check when the day gets loud.",
    ],
    candidate: {
      summary: "You like a clean board and a written handoff.",
      youThrive: ["You write it down", "You ask early", "You own the weekly result"],
    },
    cta: "Apply with three sentences on a job you saved.",
    screeningQuestion: "Tell us about a miss you caught before it reached the customer.",
    eeoLine: "Northline Field Co is an equal opportunity employer.",
    location: "Boise, Idaho",
    workArrangement: "On site, Monday to Friday",
    ...overrides,
  };
}

function legacyPayload(overrides) {
  return {
    jobad: {
      role: "Inside Sales Lead",
      sections: {
        why: { headline: "Open quotes should not go quiet.", body: "You turn a clear quote into a repeat account." },
        values: {
          intro: "We keep the promise we write down.",
          values: [{ name: "Follow through", line: "Every open quote has a next step." }],
        },
        candidate: { summary: "You like a tidy pipeline.", youThrive: ["You follow up", "You protect margin"] },
        role: {
          responsibilities: ["Prepare accurate quotes", "Follow up the same day"],
          expectations: ["18 quotes a week", "72% of calls become sales"],
          payRange: "$54,000 to $62,000",
          benefits: ["Health coverage"],
        },
        cta: { cta: "Send a short note on a quote you saved." },
        notFor: ["You want a desk with no follow-up.", "You hide a missed quote."],
      },
    },
    ctx: {
      role: "Inside Sales Lead",
      company: "Cedar Pine Workshop",
      location: "Spokane, Washington",
      type: "Hybrid",
      applyUrl: "https://jobs.example.com/inside-sales",
    },
    brand: {
      clientName: "Cedar Pine Workshop",
      navy: "#1b3a4b",
      accent: "#1F6FB2",
      blue: "#1F6FB2",
      logoDark: LOGO,
    },
    ...overrides,
  };
}

console.log("job ad pdf");

ok("safeLogo rejects javascript", safeLogo("javascript:alert(1)") === "");
ok("hexColor rejects css injection", hexColor("red;}</style><script>", "#000000") === "#000000");
ok("esc encodes tags", esc("<script>alert(1)</script>") === "&lt;script&gt;alert(1)&lt;/script&gt;");

const live = buildJobAdHTML(livePayload());
const rac = buildJobAdHTML(livePayload({
  branding: { brandColor: "#C45C26", navy: "#1b3a4b", logo: LOGO, poweredBy: "Powered by Ready Aim Climb" },
  isRacDirectClient: true,
}));
const white = buildJobAdHTML(livePayload());
const legacy = buildJobAdHTML(legacyPayload());
const noScreen = buildJobAdHTML(livePayload({ screeningQuestion: "", eeoLine: "" }));
const escaped = buildJobAdHTML(livePayload({
  company: "Northline <script>alert(1)</script>",
  role: { ...livePayload().role, title: "Lead <img src=x onerror=alert(1)>" },
  branding: { brandColor: "red;}</style>", logo: "javascript:alert(1)", navy: "#1b3a4b" },
  notFor: ["Skip <b>this</b> check"],
  screeningQuestion: "Ask <script>alert(1)</script> this",
}));
const capped = readJobAd(livePayload({
  role: {
    ...livePayload().role,
    duties: Array.from({ length: 20 }, (_, i) => "Duty " + (i + 1)),
    expectations: Array.from({ length: 12 }, (_, i) => "Win " + (i + 1)),
    benefits: Array.from({ length: 16 }, (_, i) => "Benefit " + (i + 1)),
  },
  notFor: Array.from({ length: 12 }, (_, i) => "Not for " + (i + 1)),
  values: {
    values: Array.from({ length: 10 }, (_, i) => ({ name: "Value " + (i + 1), line: "Line " + (i + 1) })),
  },
}));
const pin = buildJobAdHTML(livePayload({ vocabulary: "pinnacle", pinnacleEnabled: true }));
const tru = buildJobAdHTML(livePayload({ vocabulary: "trueseat", pinnacleEnabled: false }));
const dashed = buildJobAdHTML(livePayload({
  why: { headline: "Keep the day honest — every time.", body: "Write it down – then hand it off." },
}));
const noLogo = buildJobAdHTML(livePayload({ branding: { brandColor: "#C45C26", navy: "#1b3a4b" } }));

ok("live ad is two letter pages", (live.match(/class="sheet"/g) || []).length === 2);
ok("live ad prints all 9 sections in order", sectionOrder(live));
ok("live ad prints now hiring eyebrow", includes(live, "Now hiring"));
ok("live ad prints role title", includes(live, "Field Service Lead"));
ok("live ad prints facts strip", includes(live, "Northline Field Co") && includes(live, "Boise, Idaho") && includes(live, "$68,000 to $76,000"));
ok("live ad prints hook", includes(live, "The crew is waiting on a clear plan."));
ok("live ad prints duties heading", includes(live, "What you'll actually do") && includes(live, "Run the morning board"));
ok("live ad prints winning heading", includes(live, "How you'll know you're winning") && includes(live, "96% of jobs closed on time"));
ok("live ad prints operate heading", includes(live, "How we operate") && includes(live, "Own the outcome"));
ok("live ad prints notFor heading and lines", includes(live, "This role is not for you if") && includes(live, "You skip the check when the day gets loud."));
ok("live ad prints for you heading", includes(live, "This role is for you if") && includes(live, "You ask early"));
ok("live ad prints pay and details", includes(live, "Pay and details") && includes(live, "Health coverage"));
ok("live ad prints how to apply", includes(live, "How to apply") && includes(live, "Apply with three sentences on a job you saved."));
ok("live ad prints screening question callout", includes(live, "One question on the application") && includes(live, "Tell us about a miss you caught before it reached the customer."));
ok("live ad prints custom eeo line", includes(live, "Northline Field Co is an equal opportunity employer."));
ok("legacy ad still renders without screeningQuestion", includes(legacy, "Inside Sales Lead") && includes(legacy, "Prepare accurate quotes"));
ok("legacy ad prints notFor from sections", includes(legacy, "You hide a missed quote."));
ok("legacy ad defaults eeo line", includes(legacy, DEFAULT_EEO) || includes(noScreen, DEFAULT_EEO));
ok("omitted screening question stays off the page", !includes(noScreen, "One question on the application"));
ok("omitted eeo uses the standard line", includes(noScreen, "equal opportunity employer"));
ok("RAC ad shows Powered by Ready Aim Climb", includes(rac, "Powered by Ready Aim Climb"));
ok("white-label ad hides RAC", !includes(white, "Powered by Ready Aim Climb"));
ok("white-label ad shows Trueseat", includes(white, "Powered by Trueseat"));
ok("ad escapes company markup", !includes(escaped, "<script>alert(1)</script>") && includes(escaped, "Northline &lt;script&gt;"));
ok("ad escapes title markup", !includes(escaped, "<img src=x onerror=alert(1)>"));
ok("ad drops unsafe logo", !includes(escaped, "javascript:alert(1)"));
ok("ad ignores unsafe brand color", !includes(escaped, "red;}</style>"));
ok("ad escapes notFor markup", !includes(escaped, "<b>this</b>") && includes(escaped, "Skip &lt;b&gt;this&lt;/b&gt; check"));
ok("ad prints every duty", capped.duties.length > 8 && capped.duties[8] === "Duty 9");
ok("ad prints every expectation", capped.expectations.length > 6);
ok("ad prints every not-for-you line", capped.notFor.length > 6);
ok("ad caps values at 6", capped.values.length === 6);
ok("ad prints every benefit", capped.benefits.length > 8);
ok("a long sentence is never cut", readJobAd({ ...livePayload(), role: { ...livePayload().role, duties: ["word ".repeat(60).trim()] } }).duties[0].split(" ").length === 60);
ok("pinnacle ad uses Win the week", includes(pin, "Win the week"));
ok("trueseat ad uses Weekly numbers", includes(tru, "Weekly numbers"));
ok("trueseat ad hides Win the week", !includes(tru, "Win the week"));
ok("ad strips em dashes from copy", !includes(dashed, "\u2014") && !includes(dashed, "\u2013") && includes(dashed, "Keep the day honest"));
ok("ad uses typographic mark when no logo", includes(noLogo, "masthead__wordmark") && includes(noLogo, "Northline Field Co"));
ok("ad embeds Barlow 400 and 700", includes(live, "font-weight:400") && includes(live, "font-weight:700") && includes(live, "woff2"));
ok("ad uses live brand token", includes(live, "#d97706") || includes(live, "#c45c26") || includes(live, "#1b3a4b"));
ok("ad page box is US Letter", includes(live, "8.5in 11in") && includes(live, "816px") && includes(live, "1056px"));
ok("legacy route shape still builds html", includes(legacy, "<html") && includes(legacy, "Cedar Pine Workshop"));

banned(live, "live ad");
banned(rac, "RAC ad");
banned(white, "white-label ad");
banned(legacy, "legacy ad");
banned(pin, "pinnacle ad");

console.log("");
console.log(passed + " passed, " + failed + " failed");
if (failed) process.exit(1);
