// Job Ad PDF, 2027 Claude Design layout. One or two US Letter portrait pages.
// Model-free. Live seat data fills the pages. Renders all 9 sections in order,
// including notFor, the optional screening question, and the EEO line.

const fs = require("fs");
const path = require("path");
const { readJobAd, DEFAULT_EEO } = require("./lib/jobad-read.js");
const { esc, themeCss } = require("./lib/seat-tools-safe.js");

const ROOT = path.join(__dirname, "seat-tools");
const TOKENS = fs.readFileSync(path.join(ROOT, "css", "tokens.css"), "utf8");

function b64File(file, mime) {
  return "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
}

const FONT_CSS = [400, 700].map((w) => {
  const file = path.join(ROOT, "fonts", "arimo-latin-" + w + "-normal.woff2");
  return '@font-face{font-family:Arimo;font-weight:' + w + ";font-style:normal;src:url("
    + b64File(file, "font/woff2") + ") format('woff2')}";
}).join("");

const RAC_DARK = b64File(path.join(ROOT, "images", "rac-logo-on-dark.png"), "image/png");

const STYLE = `
@page{size:8.5in 11in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:14px/1.45 "Arimo","Helvetica Neue",Helvetica,Arial,sans-serif;color:var(--body);background:#e9e6e0}
h1,h2,h3{color:var(--ink);letter-spacing:-.015em}
.sheet{position:relative;display:flex;flex-direction:column;width:816px;height:1056px;margin:24px auto;padding:30px 36px 0;background:var(--paper);overflow:hidden;break-after:page;page-break-after:always}
.sheet:last-child{break-after:auto;page-break-after:auto}
.masthead{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:16px}
.masthead__logo{height:78px;max-width:220px;object-fit:contain}
.masthead__wordmark{display:flex;align-items:center;min-height:78px;max-width:240px;font-weight:700;font-size:22px;line-height:1.15;letter-spacing:-.02em;color:var(--ink)}
.masthead__copy{text-align:right;flex:1}
.eyebrow{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--brand-text)}
.masthead h1{margin-top:6px;font-size:34px;line-height:1.02;letter-spacing:-.03em}
.rule{display:block;width:56px;height:4px;margin:10px 0 0 auto;background:var(--brand-accent)}
.facts{display:grid;grid-template-columns:repeat(4,1fr);border-block:1px solid var(--line);margin-bottom:16px}
.facts>div{padding:10px 12px}
.facts>div+div{border-left:1px solid var(--line)}
.facts dt{display:block;font-size:10px;font-weight:700;letter-spacing:.11em;text-transform:uppercase;color:var(--muted);line-height:1.4}
.facts dd{margin-top:3px;font-size:14px;font-weight:700;line-height:1.3;color:var(--ink)}
.stack{display:flex;flex-direction:column;justify-content:space-between;gap:12px;flex:1;min-height:0;padding-bottom:14px}
.block{background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);padding:14px 16px}
.block--hook{border-left:4px solid var(--brand-accent);background:#fff}
.block--hook h2{font-size:22px;line-height:1.22;margin-bottom:8px}
.block--hook p{font-size:14px;line-height:1.48}
.block h2{font-size:16px;line-height:1.2;margin-bottom:10px}
.kicker{display:block;font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
.lead{font-size:13.4px;line-height:1.45;margin-bottom:8px}
.bullets{list-style:none;display:grid;gap:7px}
.bullets li{position:relative;padding-left:16px;font-size:13.4px;line-height:1.38}
.bullets li:before{content:"";position:absolute;left:0;top:6px;width:7px;height:7px;background:var(--brand-accent)}
.two{grid-template-columns:1fr 1fr;column-gap:18px}
.values{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.value{background:var(--off);border:1px solid var(--line);padding:12px 13px;min-height:78px}
.value b{display:block;font-size:13.5px;color:var(--ink);margin-bottom:4px}
.value p{font-size:12.6px;line-height:1.38;color:var(--body)}
.split{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.block--not{border-top:3px solid #2b3138;background:#f4f2ee}
.block--fit{border-top:3px solid var(--good);background:var(--good-tint)}
.block--fit .bullets li:before{background:var(--good)}
.pay{display:grid;grid-template-columns:1.1fr 1fr;gap:16px;align-items:center;background:linear-gradient(180deg,var(--brand-deep),var(--brand-deeper));color:#fff;padding:18px 18px;border-left:5px solid var(--brand-accent)}
.pay .kicker,.pay h2,.pay p,.pay li{color:#fff}
.pay .kicker{color:var(--brand-accent-on-dark)}
.pay h2{font-size:18px;margin:2px 0 8px}
.pay .amount{font-size:28px;font-weight:700;letter-spacing:-.03em;line-height:1.1;margin:0 0 8px}
.pay .bullets li:before{background:var(--brand-accent)}
.pay .meta{font-size:13px;line-height:1.4;color:rgba(255,255,255,.86)}
.apply{border-left:4px solid var(--brand-accent)}
.apply p{font-size:15px;line-height:1.45;color:var(--ink);font-weight:700}
.apply .url{margin-top:8px;font-size:12.5px;font-weight:400;color:var(--muted);word-break:break-all}
.callout{background:var(--open-tint);border:1px solid var(--line);border-left:4px solid var(--brand-accent);padding:14px 16px}
.callout .kicker{color:var(--brand-text)}
.callout p{font-size:15px;line-height:1.4;font-weight:700;color:var(--ink)}
.eeo{font-size:11.6px;line-height:1.45;color:var(--muted);padding:2px 2px 0}
.brandbar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:auto -36px 0;padding:9px 36px;color:#fff;background:var(--brand-deeper);font-size:12px;font-weight:700}
.powered{display:flex;align-items:center;gap:12px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8);white-space:nowrap}
.powered img{height:34px}
.continue{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px}
.continue h1{font-size:26px;line-height:1.08;margin-top:4px}
.continue .masthead__logo{height:58px}
.continue .rule{margin:8px 0 0}
@media print{body{background:#fff}.sheet{margin:0}}
`;

function logoBlock(ad) {
  if (ad.company.logo) {
    return '<img class="masthead__logo" src="' + esc(ad.company.logo) + '" alt="' + esc(ad.company.name) + '">';
  }
  return '<div class="masthead__wordmark">' + esc(ad.company.name) + "</div>";
}

function powered(ad) {
  if (ad.rac) {
    return '<span class="powered">Powered by Ready Aim Climb <img src="' + RAC_DARK + '" alt="Ready Aim Climb"></span>';
  }
  return '<span class="powered">Powered by Trueseat</span>';
}

function bullets(items, extra) {
  return '<ul class="bullets' + (extra ? " " + extra : "") + '">'
    + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}

function fact(label, value) {
  return "<div><dt>" + esc(label) + "</dt><dd>" + esc(value || "To confirm") + "</dd></div>";
}

function pageOne(ad) {
  const dutyClass = ad.duties.length > 4 ? "two" : "";
  return '<article class="sheet" data-page="1">'
    + '<header class="masthead">' + logoBlock(ad)
    + '<div class="masthead__copy"><div class="eyebrow">Now hiring</div>'
    + "<h1>" + esc(ad.title) + '</h1><i class="rule"></i></div></header>'
    + '<dl class="facts">'
    + fact("Company", ad.company.name)
    + fact("Location", ad.location)
    + fact("Arrangement", ad.arrangement)
    + fact("Pay", ad.pay)
    + "</dl>"
    + '<div class="stack">'
    + '<section class="block block--hook" data-section="hook">'
    + '<span class="kicker">The work, up close</span>'
    + "<h2>" + esc(ad.hookHeadline) + "</h2>"
    + "<p>" + esc(ad.hookBody) + "</p></section>"
    + '<section class="block" data-section="duties">'
    + "<h2>What you'll actually do</h2>"
    + bullets(ad.duties, dutyClass) + "</section>"
    + '<section class="block" data-section="expectations">'
    + '<span class="kicker">' + esc(ad.vocab.weekly) + "</span>"
    + "<h2>How you'll know you're winning</h2>"
    + bullets(ad.expectations) + "</section>"
    + '<section class="block" data-section="values">'
    + "<h2>How we operate</h2>"
    + (ad.valuesIntro ? '<p class="lead">' + esc(ad.valuesIntro) + "</p>" : "")
    + '<div class="values">' + ad.values.map((v) => '<div class="value"><b>' + esc(v.name) + "</b>"
      + (v.line ? "<p>" + esc(v.line) + "</p>" : "") + "</div>").join("") + "</div></section>"
    + "</div>"
    + '<footer class="brandbar"><span>' + esc(ad.company.name) + " · Job ad · 1 of 2</span>" + powered(ad) + "</footer>"
    + "</article>";
}

function pageTwo(ad) {
  const payBits = [];
  if (ad.location) payBits.push(ad.location);
  if (ad.arrangement) payBits.push(ad.arrangement);
  if (ad.growthPath) payBits.push(ad.growthPath);
  return '<article class="sheet" data-page="2">'
    + '<header class="continue"><div><div class="eyebrow">Now hiring · ' + esc(ad.company.name) + "</div>"
    + "<h1>" + esc(ad.title) + '</h1><i class="rule"></i></div>' + logoBlock(ad) + "</header>"
    + '<div class="stack">'
    + '<div class="split">'
    + '<section class="block block--not" data-section="notFor">'
    + "<h2>This role is not for you if</h2>"
    + bullets(ad.notFor) + "</section>"
    + '<section class="block block--fit" data-section="candidate">'
    + "<h2>This role is for you if</h2>"
    + (ad.candidateSummary ? '<p class="lead">' + esc(ad.candidateSummary) + "</p>" : "")
    + bullets(ad.forYou)
    + (ad.piFit.length ? '<p class="lead" style="margin-top:8px">' + ad.piFit.map(esc).join(" ") + "</p>" : "")
    + "</section></div>"
    + '<section class="pay" data-section="pay">'
    + "<div><span class=\"kicker\">Compensation</span><h2>Pay and details</h2>"
    + '<div class="amount">' + esc(ad.pay || "Pay shared with qualified applicants") + "</div>"
    + (payBits.length ? '<p class="meta">' + esc(payBits.join(" · ")) + "</p>" : "")
    + "</div><div>"
    + (ad.benefits.length ? bullets(ad.benefits) : '<p class="meta">Benefits are confirmed with the offer.</p>')
    + "</div></section>"
    + '<section class="block apply" data-section="apply">'
    + "<h2>How to apply</h2>"
    + "<p>" + esc(ad.cta) + "</p>"
    + (ad.applyUrl ? '<div class="url">' + esc(ad.applyUrl) + "</div>" : "")
    + "</section>"
    + (ad.screeningQuestion
      ? '<aside class="callout" data-section="screening"><span class="kicker">One question on the application</span><p>'
        + esc(ad.screeningQuestion) + "</p></aside>"
      : "")
    + '<p class="eeo" data-section="eeo">' + esc(ad.eeoLine) + "</p>"
    + "</div>"
    + '<footer class="brandbar"><span>' + esc(ad.company.name) + " · Job ad · 2 of 2</span>" + powered(ad) + "</footer>"
    + "</article>";
}

function buildJobAdHTML(input) {
  const ad = readJobAd(input);
  const css = FONT_CSS + TOKENS + STYLE + themeCss(ad.tokens)
    + ":root{--brand-gold:" + ad.gold + ";}";
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Now hiring · '
    + esc(ad.title) + "</title><style>" + css + "</style></head><body>"
    + pageOne(ad) + pageTwo(ad) + "</body></html>";
}

module.exports = { buildJobAdHTML, readJobAd, DEFAULT_EEO };
