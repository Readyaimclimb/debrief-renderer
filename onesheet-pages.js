// The Interview Guide, page by page. It is a working document: what to ask, what
// to listen for, and room to write. It sells nothing, to anyone.
const E = require("./debrief-engine.js");
const { esc, label } = E;

const some = (v) => (Array.isArray(v) ? v : []).filter(Boolean);
const text = (v) => (v && typeof v === "object" ? v.text || v.question || "" : v || "");
const doc = (ctx) => `Interview guide for ${[ctx.candidate, ctx.interview].filter(Boolean).join(", ") || "candidate"}`;

function coverPage(ctx, brand, logoDark) {
  return E.cover({ brand, logoDark, kind: "Interview guide", title: ctx.candidate || ctx.interview || "Candidate", lead: "What to ask, what to listen for, and room to write it down.", meta: [["Seat", ctx.role], ...(ctx.interview && ctx.candidate ? [["Interview", ctx.interview]] : []), ...(ctx.interviewer ? [["Interviewer", ctx.interviewer]] : []), ["Company", brand.clientName]] });
}

function howToPage(ctx, brand) {
  const star = [["S", "Situation", "What was going on?"], ["T", "Task", "What was their part in it?"], ["A", "Action", "What did they do? This matters most."], ["R", "Result", "What happened, in numbers?"]];
  const win = ctx.theWin || ctx.jobTarget;
  return E.flowPage({ brand, doc: doc(ctx), notes: true, eyebrow: "Before you start", title: "Listen for all four parts", intro: "A real answer has a situation, a task, an action and a result. Keep asking until you have all four.", blocks: [
    `<div class="star">${star.map(([k, t, d]) => `<div class="card"><b>${k}</b><h3>${t}</h3><p>${d}</p></div>`).join("")}</div>`,
    '<div class="card"><h3>When an answer is vague</h3><ul><li>Can you give me one specific example?</li><li>What was your part in it?</li><li>What was the result? Can you put a number on it?</li></ul></div>',
    win && `<div class="dark"><b class="l">What winning looks like in this seat</b><p class="big">${esc(win)}</p></div>`,
  ] });
}

const flags = (items, tone, title) => (some(items).length ? `<div class="flags ${tone}"><h4>${title}</h4><ul>${some(items).map((f) => `<li>${esc(text(f))}</li>`).join("")}</ul></div>` : "");

// One value or one competency to a page, with the rest of the page for notes.
function blockPage(b, eyebrow, ctx, brand) {
  const both = [flags(b.green, "good", "Good signs"), flags(b.red, "danger", "Warning signs")].filter(Boolean);
  return E.flowPage({ brand, doc: doc(ctx), notes: true, eyebrow, title: b.name, intro: b.intro, blocks: [
    b.purpose && `<p class="fine">${esc(b.purpose)}</p>`,
    some(b.questions).length && label("Ask"),
    some(b.questions).length && `<div class="qs" data-split>${some(b.questions).map((q, i) => `<div><b>${i + 1}</b><span>${esc(text(q))}</span></div>`).join("")}</div>`,
    both.length && `<div class="two"${both.length === 1 ? ' style="grid-template-columns:1fr"' : ""}>${both.join("")}</div>`,
  ] });
}

function skillsPage(b, ctx, brand) {
  return E.flowPage({ brand, doc: doc(ctx), notes: true, eyebrow: "Skills", title: "Can they do the work?", intro: b.intro || "Have them walk you through it, then check it for real.", blocks: some(b.skills).map((s) => `<div class="card"><h3>${esc(s.name)}</h3>${s.probe ? `<div class="ask">Ask them to walk you through it</div><p>${esc(s.probe)}</p>` : ""}${s.verify ? `<div class="ask">Then check it</div><p>${esc(s.verify)}</p>` : ""}</div>`) });
}

// The behavioral read, only when there is a real one for this person. No read
// means no page: a locked feature has no place in someone's interview guide.
function fitPage(b, ctx, brand) {
  if (b.needsMatch === true && b.live !== true) {
    const m = b.match || {}, who = b.candidateName || ctx.candidate || "this candidate";
    return E.flowPage({ brand, doc: doc(ctx), notes: true, eyebrow: "Behavioral fit", title: "Not matched yet", blocks: [`<div class="card mixed"><h3>${esc(m.headline || `We couldn't match ${who} to their assessment`)}</h3>${m.body ? `<p>${esc(m.body)}</p>` : ""}<div class="ask">What to do</div><p>${esc(m.fix || `Add ${who}'s email, then make this guide again.`)}</p></div>`] });
  }
  if (b.live !== true || b.locked === true || !some(b.drives).length) return "";
  const drives = [...some(b.drives).filter((d) => d.direction !== "align"), ...some(b.drives).filter((d) => d.direction === "align")];
  return E.flowPage({ brand, doc: doc(ctx), eyebrow: "Behavioral fit", title: b.name || "How they work, and what the seat needs", intro: b.intro, blocks: [
    ...drives.map((d) => { const fit = d.direction === "align"; return `<div class="card ${fit ? "good" : "mixed"}"><div class="row"><h3>${esc(d.label)}</h3><span class="tag">${fit ? "Comes naturally" : "Worth asking about"}</span></div><p>${esc(d.read)}</p>${d.probe ? `<div class="ask">Ask</div><p>${esc(d.probe)}</p>` : ""}${d.first90 ? `<div class="ask">In their first 90 days</div><p>${esc(d.first90)}</p>` : ""}</div>`; }),
    '<p class="fine">This helps you ask better questions. It is never a verdict on a person.</p>',
  ] });
}

function debriefPage(ctx, brand) {
  const qs = [["Trust", "Would I trust this person in a hard situation, on their own?"], ["The bar", "Would they raise the standard on our team?"], ["Respect", "Would our strongest people respect working next to them?"]];
  return E.flowPage({ brand, doc: doc(ctx), notes: true, eyebrow: "Before you compare notes", title: "Three questions to answer", intro: "Answer these on your own first, from what you heard, before you talk with the others.", blocks: [
    ...qs.map(([t, d], i) => `<div class="card num"><b>${i + 1}</b><div><h3>${t}</h3><p>${d}</p></div></div>`),
    '<div class="card mixed"><p style="margin:0">If you can\'t say yes to all three, take more time. A wrong hire costs far more than a slow one.</p></div>',
  ] });
}

module.exports = { coverPage, howToPage, blockPage, skillsPage, fitPage, debriefPage };
