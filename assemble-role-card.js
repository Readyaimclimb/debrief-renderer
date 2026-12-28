// Know Your Role Card, 2027 Claude Design layout. Two Letter portrait pages.
// Model-free. Live seat data fills the pages. No candidate scores or verdicts.

const fs = require("fs");
const path = require("path");
const { readRoleCard } = require("./lib/role-card-read.js");
const { esc, themeCss } = require("./lib/seat-tools-safe.js");

const ROOT = path.join(__dirname, "seat-tools");
const TOKENS = fs.readFileSync(path.join(ROOT, "css", "tokens.css"), "utf8");
const STYLE = fs.readFileSync(path.join(ROOT, "css", "seat-tools.css"), "utf8");

function b64File(file, mime) {
  return "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
}

const FONT_CSS = [400, 700].map((w) => {
  const file = path.join(ROOT, "fonts", "arimo-latin-" + w + "-normal.woff2");
  return '@font-face{font-family:Arimo;font-weight:' + w + ";font-style:normal;src:url("
    + b64File(file, "font/woff2") + ") format('woff2')}";
}).join("");

const RAC_DARK = b64File(path.join(ROOT, "images", "rac-logo-on-dark.png"), "image/png");

function iconFile(name) {
  const file = path.join(ROOT, "icons", name + ".svg");
  if (!fs.existsSync(file)) return "";
  const raw = fs.readFileSync(file, "utf8");
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return inner;
}

const ICONS = {
  check: iconFile("check"),
  users: iconFile("users"),
  star: iconFile("star"),
  mountain: iconFile("mountain"),
};

function svg(name) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.check) + "</svg>";
}

function logoBlock(card) {
  if (card.company.logo) {
    return '<img class="masthead__logo" src="' + esc(card.company.logo) + '" alt="' + esc(card.company.name) + '">';
  }
  return '<div class="masthead__wordmark">' + esc(card.company.name) + "</div>";
}

function powered(card) {
  if (card.rac) {
    return '<span class="powered">Powered by Ready Aim Climb <img src="' + RAC_DARK + '" alt="Ready Aim Climb"></span>';
  }
  return '<span class="powered">Powered by Trueseat</span>';
}

function bullets(items) {
  return '<ul class="bullets">' + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}

function numberWord(n) {
  return ({ 4: "four", 5: "five", 6: "six" })[n] || String(n);
}

function frontPage(card) {
  const metricClass = card.metrics.length >= 6 ? "metrics metrics--six" : "metrics";
  const goalClass = card.goal.type === "text" ? "goal goal--text" : "goal";
  const goalLabel = "The #1 goal" + (card.goal.status === "proposed" ? " · proposed" : "");
  const metricsLabel = card.vocab.winTheWeek + ": the " + numberWord(card.metrics.length || 4) + " numbers this seat owns";
  return '<article class="sheet sheet--letter">'
    + '<header class="masthead">' + logoBlock(card)
    + '<h1 class="masthead__title">Know your role. <span>' + esc(card.seat) + ".</span></h1></header>"
    + '<dl class="facts">' + card.facts.map((f) => '<div data-status="' + esc(f.status) + '"><dt class="label">'
      + esc(f.label) + "</dt><dd>" + esc(f.value) + "</dd></div>").join("") + "</dl>"
    + '<section class="' + goalClass + '"><div><span class="label">' + esc(goalLabel) + "</span>"
    + '<div class="goal__value">' + esc(card.goal.value || "Set the goal") + "</div>"
    + (card.goal.caption ? '<p class="goal__caption">' + esc(card.goal.caption) + "</p>" : "")
    + '</div><div class="goal__why"><span class="label">Why this seat exists</span><p>' + esc(card.purpose) + "</p></div></section>"
    + '<h2 class="section-label">' + esc(metricsLabel) + "</h2>"
    + '<dl class="' + metricClass + '">' + (card.metrics.length ? card.metrics : [
      { value: "1", label: "clear weekly number" },
      { value: "0", label: "misses left unowned" },
      { value: "100%", label: "commitments closed" },
      { value: "1", label: "honest weekly review" },
    ]).map((m) => "<div><dt>" + esc(m.value) + "</dt><dd>" + esc(m.label) + "</dd></div>").join("") + "</dl>"
    + '<h2 class="section-label">' + esc(card.vocab.obsessions) + "</h2>"
    + '<div class="obsessions">' + card.obsessions.map((o, i) => '<div class="card card--topped"><b>' + (i + 1)
      + "</b><h3>" + esc(o.title) + "</h3><p>" + esc(o.text) + "</p></div>").join("") + "</div>"
    + '<div class="work grow"><section class="card"><h2 class="label">What you do</h2>' + bullets(card.responsibilities)
    + '</section><section class="card"><h2 class="label">Playbooks you own</h2>' + bullets(card.playbooks)
    + "</section></div>"
    + '<footer class="brandbar"><span>Know Your Role · ' + esc(card.seat) + " · 1 of 2</span>" + powered(card) + "</footer>"
    + "</article>";
}

function decisionIcon(tone) {
  if (tone === "coordinate") return svg("users");
  if (tone === "escalate") return svg("mountain");
  return svg("check");
}

function backPage(card) {
  return '<article class="sheet sheet--letter sheet--paper back">'
    + "<header><p class=\"eyebrow\">Know your role · " + esc(card.seat) + "</p>"
    + '<h1 class="back__title">Know what is yours to decide.</h1><i class="rule"></i></header>'
    + '<h2 class="section-label">Who makes the call</h2><div class="decisions">'
    + card.decisions.map((d) => '<section class="decision" data-tone="' + esc(d.tone) + '"><header>'
      + decisionIcon(d.tone) + "<div><h3>" + esc(d.title) + "</h3><small>" + esc(d.note) + "</small></div></header>"
      + bullets(d.items) + "</section>").join("")
    + "</div>"
    + '<div class="works-with"><span class="label">You work with</span><ul>'
    + card.worksWith.map((n) => "<li>" + esc(n) + "</li>").join("") + "</ul></div>"
    + '<section class="great"><header>' + svg("star")
    + "<div><h3>What great looks like</h3><small>You can see it without asking</small></div></header>"
    + '<ul class="bullets bullets--two">' + card.great.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></section>"
    + '<blockquote class="statement">' + esc(card.statement) + "</blockquote>"
    + '<h2 class="section-label">Every quarter: five questions, one honest conversation</h2>'
    + '<ol class="questions grow">' + card.reviewQuestions.map((q, i) => "<li><b>" + (i + 1) + "</b><p>"
      + esc(q) + "</p><i></i></li>").join("") + "</ol>"
    + '<div class="signoff"><span>Team member</span><span>Leader</span><span>Date reviewed</span></div>'
    + '<footer class="brandbar"><span>' + esc(card.company.name) + " · 2 of 2</span>" + powered(card) + "</footer>"
    + "</article>";
}

function buildRoleCardHTML(payload) {
  const card = readRoleCard(payload);
  const css = FONT_CSS + TOKENS + STYLE + themeCss(card.tokens);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Know Your Role · '
    + esc(card.seat) + "</title><style>" + css + "</style></head><body>"
    + frontPage(card) + backPage(card) + "</body></html>";
}

module.exports = { buildRoleCardHTML, readRoleCard };
