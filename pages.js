// The Candidate Debrief, page by page. It shows what the panel saw. The hiring
// team makes the decision.
const E = require("./debrief-engine.js");
const { esc, label } = E;

const WORDS = { 1: "one interviewer's scorecard", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six" };
const some = (v) => (Array.isArray(v) ? v : []).filter(Boolean);
const doc = (ctx) => `Debrief for ${ctx.candidate || "candidate"}`;

function coverPage(report, ctx, brand, logoDark) {
  const who = some(ctx.interviewers), n = who.length;
  const from = n === 1 ? WORDS[1] : `${WORDS[n] || n} separate scorecards`;
  return E.cover({ brand, logoDark, kind: "Candidate debrief", title: ctx.candidate || "Candidate", lead: `What ${from} say about this candidate for the ${ctx.role || "open"} seat.`, meta: [["Seat", ctx.role], ["Interviewed by", who.join(", ")], ["Date", brand.date]] });
}

function competencyPages(report, ctx, brand) {
  const rows = some(report.criteria);
  if (!rows.length) return "";
  return E.flowPage({ brand, doc: doc(ctx), eyebrow: "Outcomes and competencies", title: "Where the signal is, and isn't", blocks: rows.map((c) => {
    const who = some(c.interviewers);
    return `<div class="card ${E.SIGNAL_TOKEN[c.signal] || "muted"}"><div class="row"><div><h3>${esc(c.name)}</h3>${who.length ? `<div class="small">Seen by ${esc(who.join(", "))}</div>` : ""}</div><span class="tag">${E.SIGNAL_LABEL[c.signal] || "Not rated"}</span></div><p>${esc(c.evidence)}</p></div>`;
  }) });
}

function valuesPages(report, ctx, brand) {
  const rows = some(report.valuesLane);
  if (!rows.length && !report.piNote) return "";
  return E.flowPage({ brand, doc: doc(ctx), eyebrow: "Core values", title: report.vetoTriggered ? "Veto-level evidence found" : "Values alignment", intro: report.valuesSummary, blocks: [
    ...rows.map((v) => `<div class="card ${E.VALUE_VERDICT_TOKEN[v.verdict] || "muted"}"><div class="row"><div><h3>${esc(v.name)}</h3>${v.ratings ? `<div class="small">Ratings: ${esc(String(v.ratings).split(/[,\s]+/).filter(Boolean).join(", "))}</div>` : ""}</div><span class="tag">${E.VALUE_VERDICT_LABEL[v.verdict] || "Not rated"}</span></div><p>${esc(v.evidence)}</p></div>`),
    report.piNote && `<div class="card"><h3>Job Target note</h3><p>${esc(report.piNote)}</p></div>`,
  ] });
}

function splitsPage(report, ctx, brand) {
  const splits = some(report.disagreements), halo = some(report.haloRisks);
  return E.flowPage({ brand, doc: doc(ctx), eyebrow: "Where the panel splits", title: "Talk these through", blocks: [
    ...(splits.length ? splits.flatMap((d) => [
      label(d.topic),
      `<div class="two">${some(d.positions).slice(0, 4).map((p) => `<div class="card"><h3>${esc(p.interviewer)}</h3><p>${esc(p.view)}</p></div>`).join("")}</div>`,
      d.whyItMatters && `<div class="dark"><b class="l">Why it matters</b><p>${esc(d.whyItMatters)}</p></div>`,
    ]) : ['<div class="card"><p style="margin:0">The panel did not disagree on anything that matters.</p></div>']),
    ...(halo.length ? [label("Where liking them outruns the evidence"), ...halo.map((h) => `<div class="card"><p style="margin:0">${esc(h)}</p></div>`)] : []),
  ] });
}

function closingPage(report, ctx, brand) {
  const gaps = some(report.unknowns);
  return E.flowPage({ brand, doc: doc(ctx), eyebrow: "Still untested", title: gaps.length ? "What to ask next" : "Before you decide", notes: true, blocks: [
    ...gaps.map((u) => `<div class="card"><h3>${esc(u.gap)}</h3>${u.suggestedQuestion ? `<div class="ask">Ask</div><p>${esc(u.suggestedQuestion)}</p>` : ""}</div>`),
    '<div class="dark"><p class="big" style="margin:0">This brings the evidence together. The hiring team makes the decision.</p></div>',
  ] });
}

module.exports = { coverPage, competencyPages, valuesPages, splitsPage, closingPage };
