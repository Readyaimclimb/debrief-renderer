// The 30/60/90 as a PDF. Three phases, each starting its own page.
const E = require("./debrief-engine.js");
const { esc, label, list } = E;

const PHASES = [
  { key: "learn", band: "Days 1 to 30", title: "Learn", tag: "Understand the business, the team, the tools and the role." },
  { key: "contribute", band: "Days 31 to 60", title: "Contribute", tag: "Do the work with growing independence." },
  { key: "own", band: "Days 61 to 90", title: "Own", tag: "Fully ramped and on pace for the 12-month goal." },
];

const milestone = (m) => {
  const v = m || {};
  if (!v.outcome && !v.hireKnows && !v.managerKnows) return "";
  const two = [["The new hire knows they're winning when", v.hireKnows], ["The manager knows they're on track when", v.managerKnows]].filter(([, t]) => t);
  return `<div class="dark"><b class="l">The milestone</b><p class="big">${esc(v.outcome || "Not written yet.")}</p>${two.length ? `<div class="two">${two.map(([l, t]) => `<div><b class="l">${esc(l)}</b><p>${esc(t)}</p></div>`).join("")}</div>` : ""}</div>`;
};
const part = (title, items) => ((items || []).filter(Boolean).length ? `<div class="card"><h3>${esc(title)}</h3>${list(items.filter(Boolean))}</div>` : "");
const people = (rels) => part("Who to get to know", (rels || []).filter((r) => r && (r.who || r.why)).map((r) => [r.who, r.why].filter(Boolean).join(": ")));
const note = (title, text) => (text ? `<div class="card"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>` : "");

function buildRoadmapHTML({ roadmap, ctx, brand, logoDark }) {
  const phases = (roadmap && roadmap.phases) || {}, role = (ctx && ctx.role) || "New hire";
  return E.shell([
    E.cover({ brand, logoDark, kind: "30/60/90 plan", title: role, lead: "What good looks like at day 30, day 60 and day 90, and who helps along the way.", meta: [["Company", brand.clientName], ["Date", brand.date]] }),
    ...PHASES.filter((p) => phases[p.key]).map((p) => {
      const v = phases[p.key];
      return E.flowPage({ brand, doc: `30/60/90 plan for ${role}`, eyebrow: p.band, title: p.title, intro: p.tag, blocks: [
        milestone(v.milestone), part("What to learn", v.learning), part("What to deliver", v.deliverables), people(v.relationships), note("Check-ins", v.checkInRhythm), note("When stuck", v.escalation),
      ] });
    }),
  ], brand);
}

module.exports = { buildRoadmapHTML };
