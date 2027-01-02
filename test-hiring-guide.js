// Seat Hiring Guide and Interview Kit checks. Builds HTML only.

const { buildHiringGuideHTML, buildInterviewKitHTML } = require("./assemble-hiring-guide.js");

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

function pageCount(html) {
  return (String(html).match(/<section /g) || []).length;
}

const VALUES = [
  {
    name: "Own the outcome",
    definition: "We finish what we start.",
    excellence: ["Names the miss and the fix in the same conversation"],
    mediocrity: ["Owns the miss when asked"],
    antiValue: ["Hands the miss to someone else"],
    decisionLens: "Did they own the result?",
    questions: [
      { question: "Tell me about a result you owned after it went wrong.", listenFor: "Named the miss.", watchFor: "Blamed the crew." },
      { question: "Tell me about a promise you could not keep.", listenFor: "Said it early.", watchFor: "Went quiet." },
    ],
  },
  {
    name: "Check the work",
    definition: "We inspect before it moves.",
    excellence: ["Finds the miss and the reason"],
    mediocrity: ["Checks the box"],
    antiValue: ["Skips the check"],
    question: "Tell me about a time you caught a miss before it left.",
  },
  {
    name: "Help the crew",
    definition: "We lift each other.",
    standards: {
      aPlayer: ["Steps in without being asked"],
      meets: ["Helps when asked"],
      unacceptable: ["Lets a teammate fail"],
    },
    question: "Tell me about a teammate you helped.",
  },
];

function payload(overrides) {
  return {
    company: "Acme Field Co",
    vocabulary: "trueseat",
    branding: {
      brandColor: "#C45C26",
      logo: "data:image/png;base64,LIVELOGOAAA",
      logoDark: "data:image/png;base64,LIVELOGODARKBBB",
    },
    values: VALUES,
    role: {
      title: "Operations Manager",
      rolePurpose: "Keep every job moving without dropping the standard.",
      primaryGoal: { line: "Jobs closed on time", target: "96%", timeframe: "weekly" },
      winTheWeekKpis: [
        { metric: "96%", definition: "jobs closed on time" },
        { metric: "0", definition: "safety misses" },
        { metric: "100%", definition: "records complete" },
      ],
      obsessionsFull: [
        { name: "Close the loop", behaviors: ["Finish the job the same day."] },
        { name: "Tell the truth", behaviors: ["Say the miss early."] },
        { name: "Leave it usable", behaviors: ["The next person can act."] },
      ],
      competencies: [
        { name: "Own the miss", question: "Tell me about a time a job went wrong on your watch. What did you do?", listenFor: "Named the miss.", gate: true },
        { name: "Hold the standard", question: "Tell me about a time you stopped work because it was not right.", listenFor: "Stopped and said why.", gate: true },
        { name: "Keep the record", question: "Tell me about a time someone had to act on what you wrote down.", listenFor: "The note stood alone." },
        { name: "Ask early", question: "Tell me about a time you called for help before the day got away.", listenFor: "Called with facts in hand." },
        { name: "Finish on time", question: "Tell me about a day you could not get everything done. What did you do first?", listenFor: "Spoke up early." },
      ],
    },
    definition: {
      rolePurpose: "Keep every job moving without dropping the standard.",
      primaryGoal: { line: "Jobs closed on time", target: "96%", timeframe: "weekly" },
      winTheWeekKpis: [
        { metric: "96%", definition: "jobs closed on time" },
        { metric: "0", definition: "safety misses" },
        { metric: "100%", definition: "records complete" },
      ],
      obsessionsFull: [
        { name: "Close the loop", behaviors: ["Finish the job the same day."] },
        { name: "Tell the truth", behaviors: ["Say the miss early."] },
        { name: "Leave it usable", behaviors: ["The next person can act."] },
      ],
    },
    jobAd: {
      sections: {
        why: { headline: "The crew is waiting on a clear plan.", body: "You keep the day honest." },
        role: { responsibilities: ["Run the weekly board", "Clear blocked jobs", "Coach the leads"], expectations: ["96% of jobs closed on time"], payRange: "$70,000 to $82,000" },
        candidate: { summary: "You like a clean board.", youThrive: ["You write it down", "You ask early"] },
        cta: { cta: "Apply with three sentences on a job you saved." },
      },
    },
    piJobTarget: {
      A: { low: -0.4, high: 0.8 },
      B: { low: -1.2, high: 0.2 },
      C: { low: 0.1, high: 1.1 },
      D: { low: 0.4, high: 1.4 },
      summary: "This seat needs someone who can hold a plan and still work with the crew.",
    },
    ...overrides,
  };
}

function banned(html, label) {
  ok(label + " has no Hire2Scale", !includes(html, "Hire2Scale") && !includes(html, "Hire 2 Scale"));
  ok(label + " has no Panel Verdict", !includes(html, "Panel Verdict"));
  ok(label + " has no em dash", !includes(html, "\u2014") && !includes(html, "\u2013"));
  ok(label + " has no numeric candidate score", !/\b([1-5]\s*\/\s*5|score[d]?\s+\d|out of 10)\b/i.test(html));
  ok(label + " has no Peak Ride leak", !includes(html, "Peak Ride") && !includes(html, "Summit Mechanical") && !includes(html, "Peak Ride Bicycles"));
  ok(label + " has no predict copy", !/predicting performance issues/i.test(html) && !includes(html, "It can predict") && !includes(html, "Predicted problems"));
}

console.log("seat hiring guide and interview kit");

const guidePi = buildHiringGuideHTML(payload());
const kitPi = buildInterviewKitHTML(payload());
const guideNoPi = buildHiringGuideHTML(payload({ piJobTarget: null, pi: false, role: { ...payload().role, jobTarget: "" } }));
const kitNoPi = buildInterviewKitHTML(payload({ piJobTarget: null, pi: false }));
const guidePin = buildHiringGuideHTML(payload({ vocabulary: "pinnacle" }));
const kitPin = buildInterviewKitHTML(payload({ vocabulary: "pinnacle", usePinnacleTerms: true }));
const guideRac = buildHiringGuideHTML(payload({
  branding: { brandColor: "#C45C26", logo: "data:image/png;base64,LIVELOGOAAA", poweredBy: "Powered by Ready Aim Climb" },
  isRacDirectClient: true,
}));
const kitRac = buildInterviewKitHTML(payload({ showRacPoweredBy: true }));
const guideWhite = buildHiringGuideHTML(payload());
const kitWhite = buildInterviewKitHTML(payload());
const guideLegacy = buildHiringGuideHTML({
  definition: payload().definition,
  ctx: { role: "Operations Manager", company: "Acme Field Co" },
  brand: { clientName: "Acme Field Co", navy: "#171758", accent: "#EA6B47", blue: "#C45C26" },
  jobad: payload().jobAd,
});

ok("guide with PI renders html", includes(guidePi, "<html") && includes(guidePi, "Operations Manager"));
ok("kit with PI renders html", includes(kitPi, "<html") && includes(kitPi, "Interview kit"));
ok("guide with PI shows Job Target", includes(guidePi, "Job Target") && includes(guidePi, 'class="pic'));
ok("kit with PI shows job fit sheet", includes(kitPi, "Predictive Index job fit"));
ok("guide without PI omits Job Target band", !includes(guideNoPi, 'class="pic'));
ok("kit without PI omits job fit sheet", !includes(kitNoPi, "Predictive Index job fit"));
ok("guide with PI uses may language", includes(guidePi, "May, not will.") && includes(guidePi, "What to watch for"));
ok("guide with PI connects reference Q5", includes(guidePi, "Question 5"));
ok("guide with PI connects first 90 coaching", includes(guidePi, "weekly 1:1") || includes(guidePi, "1:1"));
ok("trueseat guide hides Obsessions", !includes(guidePi, "Obsessions") && !includes(guidePi, "Win the Week"));
ok("trueseat guide uses The Right Levers", includes(guidePi, "The Right Levers"));
ok("trueseat guide uses The Gauges", includes(guidePi, "The Gauges"));
ok("pinnacle guide uses Obsessions", includes(guidePin, "obsessions") || includes(guidePin, "Obsessions"));
ok("pinnacle guide uses Win the Week", includes(guidePin, "Win the Week"));
ok("pinnacle kit still uses Strong Mixed Concern", includes(kitPin, "Strong") && includes(kitPin, "Mixed") && includes(kitPin, "Concern"));
ok("direct RAC guide shows Powered by Ready Aim Climb", includes(guideRac, "Powered by Ready Aim Climb"));
ok("direct RAC kit shows Powered by Ready Aim Climb", includes(kitRac, "Powered by Ready Aim Climb"));
ok("white-label guide hides Powered by Ready Aim Climb", !includes(guideWhite, "Powered by Ready Aim Climb"));
ok("white-label kit hides Powered by Ready Aim Climb", !includes(kitWhite, "Powered by Ready Aim Climb"));
ok("guide uses Strong Mixed Concern", includes(guidePi, ">Strong<") && includes(guidePi, ">Mixed<") && includes(guidePi, ">Concern<"));
ok("kit uses Strong Mixed Concern", includes(kitPi, "Strong") && includes(kitPi, "Mixed") && includes(kitPi, "Concern"));
ok("guide has no 1-5 grade marks", !includes(guidePi, "1 to 5") && !includes(guidePi, "/ 5"));
ok("guide points to YourHRCoach", includes(guidePi, "https://yourhrcoach.ai/"));
ok("guide decision page is a discussion prompt", includes(guidePi, "discussion prompts") && includes(guidePi, "Discuss and write"));
ok("kit decision sheet is a discussion prompt", includes(kitPi, "Discussion prompt"));
ok("kit decision sheet has no computed no hire", !includes(kitPi, "Any Concern: no hire") && !includes(kitPi, ">No hire<"));
ok("legacy definition payload still renders", includes(guideLegacy, "Operations Manager") && includes(guideLegacy, "Acme Field Co"));
ok("guide uses live brand color token", includes(guidePi, "#C45C26") || /--acc:#C45C26/i.test(guidePi) || /--acc:#c45c26/i.test(guidePi));
ok("guide derives accT token", /--accT:#[0-9a-f]{6}/i.test(guidePi));
ok("guide embeds Barlow", includes(guidePi, "font-family:Barlow") && includes(guidePi, "woff2"));
ok("guide page box is present", includes(guidePi, 'class="page'));
ok("guide with PI has more pages than without", pageCount(guidePi) > pageCount(guideNoPi));
ok("kit with PI has more pages than without", pageCount(kitPi) > pageCount(kitNoPi));
ok("guide prints live company", includes(guidePi, "Acme Field Co"));
ok("kit prints live company", includes(kitPi, "Acme Field Co"));
ok("guide prints a live role question", includes(guidePi, "Tell me about a time a job went wrong on your watch."));
ok("kit prints a live role question", includes(kitPi, "Tell me about a time a job went wrong on your watch."));
ok("guide prints a 2027 value question", includes(guidePi, "Tell me about a result you owned after it went wrong."));
ok("guide prints a legacy value question", includes(guidePi, "Tell me about a teammate you helped."));

banned(guidePi, "guide PI");
banned(kitPi, "kit PI");
banned(guideNoPi, "guide no PI");
banned(kitNoPi, "kit no PI");
banned(guidePin, "guide pinnacle");
banned(kitWhite, "kit white-label");

console.log("");
console.log(passed + " passed, " + failed + " failed");
if (failed) process.exit(1);
