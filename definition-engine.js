// The Role Definition as a PDF. An empty part is left out, never printed blank.
const E = require("./debrief-engine.js");
const { esc, label, list } = E;
const { lex, vocabularyOf } = require("./lexicon.js");

const some = (v) => (Array.isArray(v) ? v : []).filter(Boolean);
const group = (title, cards) => (cards.length ? [label(title), ...cards] : []);

function purpose(v) {
  const g = v.primaryGoal || {}, goal = String(g.statement || "").trim() || g.line || "";
  const meta = [g.target && `Target: ${g.target}`, g.timeframe].filter(Boolean).join(", ");
  if (!v.rolePurpose && !goal && !meta) return "";
  return `<div class="dark"><b class="l">Why this seat exists</b>${v.rolePurpose ? `<p class="big">${esc(v.rolePurpose)}</p>` : ""}${goal || meta ? `<div class="two" style="grid-template-columns:1fr"><div><b class="l">12-month goal</b><p class="big">${esc(goal || "Not set yet")}</p>${meta ? `<p>${esc(meta)}</p>` : ""}</div></div>` : ""}</div>`;
}

function buildDefinitionHTML({ definition, ctx, brand, logoDark }) {
  const v = definition || {}, role = (ctx && ctx.role) || "The role", vocab = { vocabulary: brand && brand.vocabulary };
  const pinnacle = vocabularyOf(vocab.vocabulary) === "pinnacle";
  const blocks = [
    purpose(v),
    ...group(pinnacle ? `The ${some(v.obsessionsFull).filter((o) => o.name || some(o.behaviors).length).length || 3} Obsessions` : lex(vocab, "obsession"), some(v.obsessionsFull).filter((o) => o.name || some(o.behaviors).length)
      .map((o) => `<div class="card"><h3>${esc(o.name || "")}</h3>${some(o.behaviors).length ? list(some(o.behaviors)) : ""}</div>`)),
    ...group(pinnacle ? "Win the Week scorecard" : lex(vocab, "kpi"), some(v.winTheWeekKpis).filter((k) => k.metric || k.definition || k.target)
      .map((k) => `<div class="card"><div class="row"><h3>${esc(k.metric || "")}</h3>${k.target ? `<span class="tag good">${esc(k.target)}</span>` : ""}</div>${k.definition ? `<p>${esc(k.definition)}</p>` : ""}</div>`)),
    ...(some(v.whatGreatLooksLike).length ? [label("What great looks like"), `<div class="card">${list(some(v.whatGreatLooksLike))}</div>`] : []),
    ...group("Playbooks and processes", some(v.playbooks).filter((p) => p.name).map((p) => {
      const own = String(p.mode || "").toLowerCase() === "own";
      return `<div class="card"><div class="row"><h3>${esc(p.name)}</h3><span class="tag ${own ? "good" : "muted"}">${own ? "Owns it" : "Follows it"}</span></div>${own ? '<p class="small">Keeps it current and trains others on it.</p>' : ""}${p.notes ? `<p>${esc(p.notes)}</p>` : ""}</div>`;
    })),
    ...(v.reportsTo || some(v.crossFunctional).length ? [label("Where this seat sits"), `<div class="card">${v.reportsTo ? `<h3>Reports to ${esc(v.reportsTo)}</h3>` : ""}${some(v.crossFunctional).length ? `<p>Works closely with ${esc(some(v.crossFunctional).join(", "))}</p>` : ""}</div>`] : []),
    ...(some(v.legacyOwns).length ? [label("What this seat owns"), `<div class="card">${list(some(v.legacyOwns))}</div>`] : []),
  ];
  const any = blocks.some(Boolean);
  return E.shell([
    E.cover({ brand, logoDark, kind: "Role definition", title: role, lead: "What this seat is for, what great looks like, and how it wins.", meta: [["Company", brand.clientName], ["Date", brand.date]] }),
    E.flowPage({ brand, doc: `Role definition for ${role}`, eyebrow: role, title: "The role, defined", intro: any ? "" : "This role's definition is still being written.", blocks }),
  ], brand);
}

module.exports = { buildDefinitionHTML };
