// Results Ownership Chart, 2027 Claude Design layout.
// One payload, two views: three buckets (Letter landscape) and six functions (11x17).
// Model-free. No candidate scores or verdicts.

const fs = require("fs");
const path = require("path");
const { readOwnershipChart } = require("./lib/ownership-chart-read.js");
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
  const fallback = path.join(ROOT, "icons", "flag.svg");
  const raw = fs.readFileSync(fs.existsSync(file) ? file : fallback, "utf8");
  return raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
}

function svg(name) {
  return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + iconFile(name) + "</svg>";
}

function logoBlock(chart) {
  if (chart.company.logo) {
    return '<img class="masthead__logo" src="' + esc(chart.company.logo) + '" alt="' + esc(chart.company.name) + '">';
  }
  return '<div class="masthead__wordmark">' + esc(chart.company.name) + "</div>";
}

function powered(chart) {
  if (chart.rac) {
    return '<span class="powered">Powered by Ready Aim Climb <img src="' + RAC_DARK + '" alt="Ready Aim Climb"></span>';
  }
  return '<span class="powered">Powered by Trueseat</span>';
}

function bullets(items, two) {
  return '<ul class="bullets' + (two ? " bullets--two" : "") + '">'
    + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}

function ownerAttrs(status, shared) {
  return ' data-status="' + esc(status) + '"' + (shared ? " data-shared" : "");
}

function tag(note) {
  return note ? '<span class="tag">' + esc(note) + "</span>" : "";
}

function purposeBlock(chart) {
  const bits = [];
  if (chart.company.purpose) bits.push('<span class="label">Our purpose</span> ' + esc(chart.company.purpose));
  if (chart.company.pinnacle) bits.push('<span class="label">' + esc(chart.vocab.pinnacleLabel) + "</span> " + esc(chart.company.pinnacle));
  if (chart.view === "six-functions" && chart.company.tagline) bits.push(esc(chart.company.tagline));
  if (!bits.length) return "";
  return '<p class="masthead__purpose">' + bits.join("<br>") + "</p>";
}

function leaderBlock(lead, six, rank) {
  const open = lead.status === "open";
  const name = open ? "Open" : lead.owner;
  const body = six
    ? bullets(lead.responsibilities.length ? lead.responsibilities : [lead.summary || "Own this leadership seat"], true)
    : "<p>" + esc(lead.summary || lead.responsibilities[0] || "") + "</p>";
  return '<section class="leader leader--' + rank + '"' + ownerAttrs(lead.status, false) + "><div><span class=\"label\">"
    + esc(lead.role) + "</span><h2>" + esc(name)
    + (lead.note ? ' <span class="tag">' + esc(lead.note) + "</span>" : "")
    + "</h2></div>" + body + "</section>";
}

function isTopLead(role) {
  return /\b(ceo|owner|founder|president)\b/i.test(String(role || ""));
}

function isSecondLead(role) {
  return /\b(2ic|2-i-c|second[- ]in[- ]command|general manager|\bgm\b|integrator|coo)\b/i.test(String(role || ""));
}

function rankedLeaders(leadership) {
  const list = Array.isArray(leadership) ? leadership.slice() : [];
  const top = list.find((lead) => isTopLead(lead.role)) || list[0] || null;
  const second = list.find((lead) => lead !== top && isSecondLead(lead.role))
    || list.find((lead) => lead !== top)
    || null;
  return { top, second: second && second !== top ? second : null };
}

function chain(chart, six) {
  const ranked = rankedLeaders(chart.leadership);
  if (!ranked.top) return "";
  let html = '<div class="chain chain--stack">' + leaderBlock(ranked.top, six, "top");
  html += '<i class="chain__link" aria-hidden="true"></i>';
  if (ranked.second) {
    html += leaderBlock(ranked.second, six, "second");
    html += '<i class="chain__link" aria-hidden="true"></i>';
  }
  return html + "</div>";
}

function resultRow(item) {
  return '<article class="result"><div><h3>' + esc(item.title) + "</h3><p>" + esc(item.summary) + "</p></div>"
    + '<div class="result__owner"' + ownerAttrs(item.status, item.shared) + "><b>" + esc(item.owner) + "</b>"
    + tag(item.note) + "</div></article>";
}

function bucketItems(chart, bucketId) {
  const rows = [];
  chart.functions.filter((fn) => fn.bucket === bucketId).forEach((fn) => {
    rows.push({
      title: fn.displayName || fn.name,
      summary: fn.summary,
      owner: fn.status === "open" && (!fn.owner || fn.owner === "Open") ? (fn.displayName || fn.name) : fn.owner,
      status: fn.status,
      note: fn.ownerNote,
      shared: false,
    });
  });
  chart.seats.filter((seat) => seat.bucket === bucketId).forEach((seat) => rows.push(seat));
  chart.extraRows.filter((row) => row.bucket === bucketId).forEach((row) => rows.push(row));
  return rows;
}

function threeBuckets(chart) {
  const lastId = chart.buckets[2] && chart.buckets[2].id;
  const buckets = chart.buckets.map((bucket) => {
    const rows = bucketItems(chart, bucket.id);
    const settle = bucket.id === lastId && chart.stillToSettle.length
      ? '<section class="settle"><h3 class="label">Still to settle</h3><dl>'
        + chart.stillToSettle.map((item) => "<div><dt>" + esc(item.title) + "</dt><dd>" + esc(item.note) + "</dd></div>").join("")
        + "</dl></section>"
      : "";
    return '<section class="bucket" id="' + esc(bucket.id) + '"><header class="band">' + svg(bucket.icon)
      + "<div><h2>" + esc(bucket.name) + "</h2><small>" + esc(bucket.tagline) + "</small></div><b>"
      + esc(bucket.number) + "</b></header><div class=\"results\">"
      + rows.map(resultRow).join("") + "</div>" + settle + "</section>";
  }).join("");

  const acrossPeople = chart.across.map((fn) => '<div><span class="icon-tile">' + svg(fn.icon || "users")
    + "</span><p><b>" + esc(fn.name) + " across all three: " + esc(fn.owner)
    + (fn.ownerNote ? ", " + esc(fn.ownerNote) : "") + "</b><br>" + esc(fn.summary || fn.mission) + "</p></div>").join("");

  const special = chart.specialAssignments.length
    ? '<div><span class="icon-tile">' + svg("flag") + "</span><p><b>Special assignments</b><br>"
      + chart.specialAssignments.map((item) => esc(item.name) + ": "
        + (item.status === "open"
          ? '<b class="needs-owner">' + esc(item.owner) + "</b>"
          : "<b>" + esc(item.owner) + "</b>")).join(" · ")
      + "</p></div>"
    : "";

  const across = (acrossPeople || special)
    ? '<div class="across">' + acrossPeople + special + "</div>"
    : "";

  const subtitle = chart.pinnacle
    ? "Get work. Do work. Get paid."
    : "Who owns what.";

  return '<article class="sheet sheet--landscape chart' + (chart.dense ? " chart--dense" : "") + '">'
    + '<header class="masthead">' + logoBlock(chart) + purposeBlock(chart)
    + '<h1 class="masthead__title">' + esc(chart.vocab.chartTitle) + ". <span>" + esc(subtitle) + "</span></h1></header>"
    + chain(chart, false)
    + '<div class="buckets">' + buckets + "</div>"
    + across
    + '<footer class="brandbar"><span class="legend"><span class="is-open">Open: needs an owner</span>'
    + '<span class="is-cover">Covered for now, or scope to confirm</span>'
    + '<span class="is-shared">One person, two buckets</span></span>' + powered(chart) + "</footer></article>";
}

function functionCard(fn) {
  return '<section class="function" id="' + esc(fn.id) + '"><header class="band">' + svg(fn.icon)
    + "<div><h2>" + esc(fn.name) + "</h2><small>" + esc(fn.tagline) + "</small></div></header>"
    + '<div class="function__owner"' + ownerAttrs(fn.status, false) + '><span class="label">Owner</span><b>'
    + esc(fn.owner) + "</b>" + tag(fn.ownerNote) + "</div>"
    + (fn.mission ? "<p>" + esc(fn.mission) + "</p>" : "")
    + bullets(fn.responsibilities.length ? fn.responsibilities : [fn.summary || "Own this function"])
    + "</section>";
}

function seatCard(seat) {
  return '<section class="seat" id="' + esc(seat.id) + '"><header' + ownerAttrs(seat.status, seat.shared) + "><h3>"
    + esc(seat.status === "open" ? (seat.owner || "Open") : seat.owner) + "</h3><p>" + esc(seat.title) + "</p>"
    + tag(seat.note) + "</header>"
    + bullets(seat.responsibilities.length ? seat.responsibilities : [seat.summary || "Own this seat"])
    + "</section>";
}

function sixFunctions(chart) {
  const functions = chart.functions.slice(0, 6);
  const salesSeats = chart.seats.filter((s) => {
    const fn = chart.functions.find((f) => f.id === s.functionId);
    return (fn && fn.bucket === "get-work") || s.functionId === "sales";
  });
  const opsSeats = chart.seats.filter((s) => salesSeats.indexOf(s) === -1);
  const teams = [];
  if (salesSeats.length) {
    teams.push('<section class="team"><h2>Sales team <small>Seats under Sales leadership</small></h2><div class="team__seats">'
      + salesSeats.map(seatCard).join("") + "</div></section>");
  }
  if (opsSeats.length) {
    teams.push('<section class="team"><h2>Operations team <small>Seats under Operations and fulfillment</small></h2><div class="team__seats">'
      + opsSeats.map(seatCard).join("") + "</div></section>");
  }

  const special = chart.specialAssignments.length
    ? "<div><span class=\"label\">Special assignments</span>"
      + chart.specialAssignments.map((item) => "<b>" + esc(item.name) + ":</b> "
        + (item.status === "open" ? '<b class="needs-owner">' + esc(item.owner) + "</b>" : esc(item.owner))
        + (item.note ? ", " + esc(item.note) : "")).join("<br>")
      + "</div>"
    : "<div><span class=\"label\">Special assignments</span>None listed</div>";

  const impact = chart.growthImpact.value
    ? '<div class="impact"><b>' + esc(chart.growthImpact.value) + '</b><p><span class="label">Growth impact</span>'
      + esc(chart.growthImpact.text) + "</p></div>"
    : '<div class="impact"><b>' + esc(chart.company.name.split(/\s+/)[0]) + '</b><p><span class="label">Growth impact</span>'
      + "Clear owners give leadership capacity to grow.</p></div>";

  const subtitle = chart.pinnacle ? "Six functions. Every seat." : "Every seat. Who owns what.";

  return '<article class="sheet sheet--tabloid chart' + (chart.seats.length > 10 ? " chart--many" : "") + '">'
    + '<header class="masthead">' + logoBlock(chart) + purposeBlock(chart)
    + '<h1 class="masthead__title">' + esc(chart.vocab.chartTitle) + ". <span>" + esc(subtitle) + "</span></h1></header>"
    + chain(chart, true)
    + '<div class="functions" style="grid-template-columns:repeat(' + Math.max(functions.length, 1) + ',1fr)">'
    + functions.map(functionCard).join("") + "</div>"
    + (teams.length ? '<div class="teams">' + teams.join("") + "</div>" : "")
    + '<div class="notes">' + special
    + '<div><span class="label">Key ownership principles</span>' + bullets(chart.principles, true) + "</div>"
    + impact + "</div>"
    + '<footer class="brandbar"><span class="legend"><span class="is-open">Open: needs an owner</span>'
    + '<span class="is-cover">Covered for now, or scope to confirm</span>'
    + '<span class="is-shared">One person, two seats</span></span>' + powered(chart) + "</footer></article>";
}

function buildOwnershipChartHTML(payload) {
  const chart = readOwnershipChart(payload);
  const css = FONT_CSS + TOKENS + STYLE + themeCss(chart.tokens);
  const body = chart.view === "six-functions" ? sixFunctions(chart) : threeBuckets(chart);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'
    + esc(chart.vocab.chartName) + " · " + esc(chart.company.name)
    + "</title><style>" + css + "</style></head><body>" + body + "</body></html>";
}

module.exports = { buildOwnershipChartHTML, readOwnershipChart, rankedLeaders };
