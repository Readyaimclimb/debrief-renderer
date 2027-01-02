// Normalize a Know Your Role Card payload. Caps lists and strings.
// Never invents candidate scores, ranks, verdicts, or predictions.

const {
  text, firstText, statusOf, capList, pinnacleOn, racOn, themeTokens, companyOf,
} = require("./seat-tools-safe.js");

const DEFAULT_FACTS = [
  { label: "In this seat", value: "Open", status: "open" },
  { label: "Bucket", value: "To confirm", status: "filled" },
  { label: "Reports to", value: "To confirm", status: "filled" },
  { label: "Day to day with", value: "To confirm", status: "filled" },
];

const DEFAULT_QUESTIONS = [
  "Is your responsibility and expected result clear?",
  "What decisions are you still waiting on that you believe you could own?",
  "Where does work stall between you and another person?",
  "What authority, information, training, or resources do you need?",
  "Does this card reflect the work you own? What should be updated?",
];

const DEFAULT_DECISIONS = [
  { tone: "own", title: "You decide", note: "No need to ask", items: ["Daily work of this seat"] },
  { tone: "coordinate", title: "Take it to your lead", note: "When work gets stuck", items: ["Handoffs that stall"] },
  { tone: "escalate", title: "Take it to the owner", note: "When it is above the seat", items: ["Decisions outside written limits"] },
];

function pairMetric(item) {
  if (item && typeof item === "object") {
    return {
      value: firstText(24, item.value, item.metric, item.target, item.number),
      label: firstText(80, item.label, item.definition, item.name, item.caption),
    };
  }
  return { value: text(item, 24), label: "" };
}

function obsessionOf(item) {
  if (item && typeof item === "object") {
    return {
      title: firstText(80, item.title, item.name),
      text: firstText(220, item.text, item.body, item.definition, (Array.isArray(item.behaviors) && item.behaviors[0]) || ""),
    };
  }
  return { title: text(item, 80), text: "" };
}

function decisionOf(item, index) {
  const fallback = DEFAULT_DECISIONS[index] || DEFAULT_DECISIONS[0];
  const src = item && typeof item === "object" ? item : {};
  const tone = ["own", "coordinate", "escalate"].includes(text(src.tone, 20)) ? text(src.tone, 20) : fallback.tone;
  const items = capList(src.items || src.lines || src.bullets, 8).map((line) => text(line, 140)).filter(Boolean);
  return {
    tone,
    title: firstText(60, src.title, src.name, fallback.title),
    note: firstText(80, src.note, src.caption, fallback.note),
    items: items.length ? items : fallback.items,
  };
}

function readRoleCard(body) {
  const src = body && typeof body === "object" ? body : {};
  const card = src.card && typeof src.card === "object" ? src.card : src;
  const company = companyOf({ ...src, ...card, company: card.company || src.company });
  const pinnacle = pinnacleOn(src) || pinnacleOn(card);
  const rac = racOn(src) || racOn(card);
  const tokens = themeTokens(src);

  const factsIn = capList(card.facts, 4).map((fact) => {
    const row = fact && typeof fact === "object" ? fact : { value: fact };
    return {
      label: firstText(40, row.label, row.name, "Fact"),
      value: firstText(60, row.value, row.text, "To confirm"),
      status: statusOf(row.status, "filled"),
    };
  });
  while (factsIn.length < 4) factsIn.push({ ...DEFAULT_FACTS[factsIn.length] });

  const goalSrc = card.goal && typeof card.goal === "object" ? card.goal : {};
  const goalType = text(goalSrc.type, 12).toLowerCase() === "text" ? "text" : "number";
  const goalStatus = text(goalSrc.status, 20).toLowerCase() === "proposed" ? "proposed" : "set";
  const goal = {
    type: goalType,
    status: goalStatus,
    value: firstText(goalType === "text" ? 160 : 24, goalSrc.value, goalSrc.target, goalSrc.line, card.primaryGoal),
    caption: firstText(120, goalSrc.caption, goalSrc.label, goalSrc.timeframe),
  };

  let metrics = capList(card.metrics || card.winTheWeek || card.kpis, 6).map(pairMetric).filter((m) => m.value);
  if (metrics.length > 6) metrics = metrics.slice(0, 6);

  let obsessions = capList(card.obsessions || card.priorities, 5).map(obsessionOf).filter((o) => o.title);
  while (obsessions.length < 3) {
    obsessions.push({ title: "Add this " + (pinnacle ? "obsession" : "priority"), text: "Write the weekly behavior this seat owns." });
  }

  const responsibilities = capList(card.responsibilities || card.work, 8).map((x) => text(typeof x === "object" ? (x.text || x.name || x.line) : x, 140)).filter(Boolean);
  const playbooks = capList(card.playbooks, 8).map((x) => text(typeof x === "object" ? (x.name || x.title || x.text) : x, 80)).filter(Boolean);

  const decisionsIn = capList(card.decisions, 3);
  const decisions = [0, 1, 2].map((i) => decisionOf(decisionsIn[i], i));

  const worksWith = capList(card.worksWith, 6).map((x) => text(typeof x === "object" ? (x.name || x.title) : x, 40)).filter(Boolean);
  const great = capList(card.great || card.whatGreatLooksLike, 8).map((x) => text(typeof x === "object" ? (x.text || x.line) : x, 140)).filter(Boolean);

  let questions = capList(card.reviewQuestions || card.questions, 5).map((x) => text(typeof x === "object" ? (x.q || x.question || x.text) : x, 160)).filter(Boolean);
  while (questions.length < 5) questions.push(DEFAULT_QUESTIONS[questions.length]);

  const seat = firstText(80, card.seat && card.seat.title, typeof card.seat === "string" ? card.seat : "", card.role, card.title, "Open seat");
  const purpose = firstText(260, card.purpose, card.why, card.rolePurpose, "Do the work this seat owns, to the standard the customer feels.");

  return {
    company,
    seat,
    facts: factsIn,
    goal,
    purpose,
    metrics,
    obsessions,
    responsibilities: responsibilities.length ? responsibilities : ["Own the weekly work of this seat"],
    playbooks: playbooks.length ? playbooks : ["Seat playbook"],
    decisions,
    worksWith: worksWith.length ? worksWith : ["Team lead"],
    great: great.length ? great : ["The weekly numbers are met without being chased"],
    statement: firstText(280, card.statement, "This seat owns a clear result, and the weekly numbers show whether the work is winning."),
    reviewQuestions: questions,
    pinnacle,
    rac,
    tokens,
    vocab: {
      winTheWeek: pinnacle ? "Win the week" : "Weekly numbers",
      obsessions: (obsessions.length === 5 ? "Five " : obsessions.length === 4 ? "Four " : "Three ") + (pinnacle ? "obsessions" : "priorities"),
    },
  };
}

module.exports = { readRoleCard };
