// The shared look for the Debrief, Interview Guide, 30/60/90 and Role Definition
// PDFs: one cover, one page, one set of parts. Pages here are written as a list
// of blocks. lib/pdf.js measures the real text in Chrome and carries what does
// not fit onto another page, so nothing in this file guesses at heights.
const { FONT_CSS } = require("./lib/pdf.js");

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hex = (c, fallback) => (/^#[0-9a-f]{3,8}$/i.test(String(c || "").trim()) ? String(c).trim() : fallback);

// What the app's signals mean, in color. Never the client's brand color.
const SIGNAL_TOKEN = { strong: "good", mixed: "mixed", concern: "danger", insufficient: "muted" };
const SIGNAL_LABEL = { strong: "Strong signal", mixed: "Mixed", concern: "Concern", insufficient: "Not enough yet" };
const VALUE_VERDICT_TOKEN = { aligned: "good", watch: "mixed", veto: "danger" };
const VALUE_VERDICT_LABEL = { aligned: "Aligned", watch: "Watch", veto: "Veto" };
const RATING_TOKEN = (n) => (n >= 3 ? "good" : n === 2 ? "mixed" : "danger");

const CSS = `
*{margin:0;padding:0;box-sizing:border-box}
@page{size:8.5in 11in;margin:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Barlow,'Helvetica Neue',Arial,sans-serif;font-size:15px;line-height:1.5;color:#26323F}
.page{width:816px;height:1056px;position:relative;overflow:hidden;background:#fff;break-after:page}
.page:last-child{break-after:auto}
.pg-body{position:absolute;inset:56px 64px auto;display:flex;flex-direction:column;gap:14px}
.pg-body>*{flex:none}
.pg-foot{position:absolute;left:64px;right:64px;bottom:30px;display:flex;justify-content:space-between;border-top:1px solid #DDD9D0;padding-top:11px;font-size:11.5px;font-weight:500;color:#5D6874}
.eb{font-size:13px;font-weight:600;color:var(--acc-text)}
.pg-title{margin-bottom:6px}
.pg-title h2{margin-top:4px;font-family:'Barlow Condensed',Barlow,sans-serif;font-weight:700;font-size:42px;line-height:1.05;color:#0B1D34}
.pg-title i{display:block;width:52px;height:4px;background:var(--acc);margin-top:14px}
.pg-cont{font-family:Barlow,sans-serif;font-size:16px;font-weight:500;color:#5D6874}
.pg-intro{margin-top:14px;font-size:16.5px;line-height:1.5;max-width:640px}
.keep{font-size:16px;font-weight:700;color:#0B1D34;margin-top:10px}
.card{border:1px solid #DDD9D0;border-radius:8px;padding:16px 20px;break-inside:avoid}
.card h3{font-size:17px;line-height:1.3;font-weight:700;color:#0B1D34}
.card p,.card ul{margin-top:6px}
.card .small{font-size:14px;color:#4D5B6E;margin-top:2px}
.card .ask{margin-top:10px;font-weight:600;font-size:14px;color:var(--acc-text)}
.card .ask+p{margin-top:2px}
ul{list-style:none}
li{position:relative;padding-left:16px;margin-top:5px}
li:before{content:"";position:absolute;left:0;top:9px;width:6px;height:6px;border-radius:50%;background:var(--acc)}
.good{--tone:#2E7D32;--wash:#EDF5EE}.mixed{--tone:#8A5A12;--wash:#FBF4E5}.danger{--tone:#A3261C;--wash:#FBEDEB}.muted{--tone:#4D5B6E;--wash:#F0F1F2}
.row{display:flex;align-items:flex-start;justify-content:space-between;gap:18px}
.tag{flex:none;background:var(--wash);color:var(--tone);font-size:13px;font-weight:700;border-radius:6px;padding:5px 11px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.dark{background:var(--navy);color:rgba(255,255,255,.9);border:0;border-radius:8px;padding:22px 26px;break-inside:avoid}
.dark b.l{display:block;font-size:14px;font-weight:600;color:var(--on-dark)}
.dark p{margin-top:5px}
.dark p.big{font-size:20px;line-height:1.4;font-weight:600;color:#fff}
.dark .two{margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.2);gap:26px}
.flags{border:1px solid #DDD9D0;border-radius:8px;overflow:hidden}
.flags h4{background:var(--tone);color:#fff;font-size:15px;font-weight:700;padding:9px 16px}
.flags ul{padding:9px 16px 14px;font-size:14.5px;line-height:1.45}
.flags li:before{background:var(--tone);top:8px}
.qs>div{display:grid;grid-template-columns:26px 1fr;padding:9px 0;border-top:1px solid #E7E4DC;font-size:16px;line-height:1.45;color:#0B1D34;font-weight:500}
.qs>div:first-child{border-top:0;padding-top:0}
.qs b{color:var(--acc-text)}
.star{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.star b{display:block;font-family:'Barlow Condensed',Barlow,sans-serif;font-size:34px;line-height:1;color:var(--acc-text)}
.star h3{margin-top:6px}.star p{font-size:14px;line-height:1.4}
.num{display:grid;grid-template-columns:44px 1fr;align-items:start}
.num>b{font-family:'Barlow Condensed',Barlow,sans-serif;font-size:32px;line-height:1;color:var(--acc-text)}
.pg-notes{margin-top:8px}.pg-notes b{font-size:14px;color:#4D5B6E}.pg-notes i{display:block;height:34px;border-bottom:1px solid #CFCBC1}
.fine{font-size:13.5px;color:#4D5B6E}
.cover{background:var(--navy);color:#fff}
.cv{position:absolute;inset:64px;display:flex;flex-direction:column}
.cv .mid{margin:auto 0}
.cv .kind{font-size:18px;font-weight:600;color:var(--on-dark)}
.cv h1{font-family:'Barlow Condensed',Barlow,sans-serif;font-weight:700;font-size:84px;line-height:.98;margin-top:10px;overflow-wrap:break-word}
.cv h1.long{font-size:62px}
.cv .mid i{display:block;width:72px;height:5px;background:var(--acc);margin:28px 0 24px}
.cv .mid p{font-size:20px;line-height:1.5;max-width:580px;color:rgba(255,255,255,.88)}
.cv .meta{display:flex;gap:34px;border-top:1px solid rgba(255,255,255,.24);padding-top:20px}
.cv .meta div{flex:1;font-size:16px;line-height:1.4}.cv .meta b{display:block;font-size:13.5px;font-weight:500;color:rgba(255,255,255,.7);margin-bottom:3px}
.cv .by{margin-top:24px;font-size:13px;color:rgba(255,255,255,.7)}
.logo{display:block;align-self:flex-start;max-height:84px;max-width:300px;width:auto;height:auto;object-fit:contain}
.logo.plate{background:#fff;border-radius:10px;padding:14px 18px;max-height:112px;max-width:336px}
.word{font-size:30px;font-weight:700;color:#fff}
`;

// Brand color that can be read on white, and on the navy.
const rgb = (c) => { const h = c.slice(1).length < 6 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lum = (v) => { const f = v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
function readable(color, ground) {
  const g = lum(rgb(ground)), to = g > 0.4 ? [0, 0, 0] : [255, 255, 255], from = rgb(color);
  for (let t = 0; t <= 1; t += 0.04) {
    const v = from.map((x, i) => Math.round(x + (to[i] - x) * t)), l = lum(v);
    if ((Math.max(l, g) + 0.05) / (Math.min(l, g) + 0.05) >= 4.6) return `rgb(${v.join(",")})`;
  }
  return g > 0.4 ? "#0B1D34" : "#fff";
}

const logoOf = (brand, logo) => (logo ? `<img class="logo on-dark" src="${esc(logo)}" alt="${esc(brand.clientName)}">` : `<div class="word">${esc(brand.clientName)}</div>`);

function cover({ brand, logoDark, kind, title, lead, meta = [] }) {
  const facts = meta.filter(([, v]) => v).map(([l, v]) => `<div><b>${esc(l)}</b>${esc(v)}</div>`).join("");
  return `<section class="page cover"><div class="cv">${logoOf(brand, logoDark)}
    <div class="mid"><div class="kind">${esc(kind)}</div><h1${String(title).length > 24 ? ' class="long"' : ""}>${esc(title)}</h1><i></i><p>${esc(lead)}</p></div>
    ${facts ? `<div class="meta">${facts}</div>` : ""}<div class="by">${esc(brand.contact || "Powered by Trueseat")}</div></div></section>`;
}

function titleBlock(eyebrow, title, intro) {
  return `<header class="pg-title"><div class="eb">${esc(eyebrow)}</div><h2>${esc(title)}</h2><i></i>${intro ? `<p class="pg-intro">${esc(intro)}</p>` : ""}</header>`;
}

// One page to start with. It becomes as many as its blocks need.
function flowPage({ brand, doc, eyebrow, title, intro, blocks, notes = false }) {
  return `<section class="page flow"${notes ? " data-notes" : ""}><div class="pg-body">${titleBlock(eyebrow, title, intro)}${blocks.filter(Boolean).join("")}</div>
    <div class="pg-foot"><span>${esc(brand.clientName)}, ${esc(doc)}</span><span data-page-no></span></div></section>`;
}

const label = (t) => `<div class="keep">${esc(t)}</div>`;
const list = (items) => `<ul data-split>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

function shell(pages, brand) {
  const navy = hex(brand.navy, "#0B1D34"), acc = hex(brand.accent, "#2E7D32");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>${FONT_CSS}${CSS}:root{--navy:${navy};--acc:${acc};--acc-text:${readable(acc, "#ffffff")};--on-dark:${readable(acc, navy)}}</style></head><body>${pages.filter(Boolean).join("\n")}</body></html>`;
}

module.exports = { esc, SIGNAL_TOKEN, SIGNAL_LABEL, VALUE_VERDICT_TOKEN, VALUE_VERDICT_LABEL, RATING_TOKEN, cover, flowPage, label, list, shell };
