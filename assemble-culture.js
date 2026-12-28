// ════════════════════════════════════════════════════════════════════════
//  TRUESEAT — Culture Codified assembler (2027 Claude Design layout)
//  Model-free. Ports culture-codified/build.py + style.css. Live client data
//  fills logo, colors, values, and the words written from them.
// ════════════════════════════════════════════════════════════════════════
const fs = require("fs");
const path = require("path");
const { adaptValues } = require("./value-read.js");
const { resolveDeckBrand } = require("./brand-read.js");

const ROOT = path.join(__dirname, "culture-codified");
const ICONS = JSON.parse(fs.readFileSync(path.join(ROOT, "images", "icons.json"), "utf8"));
const STYLE = fs.readFileSync(path.join(ROOT, "css", "culture-codified.css"), "utf8");

const ICON_CYCLE = ["shield-check", "user-check", "search", "users", "trending-up", "mountain"];

function b64File(file, mime) {
  return "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
}

const FONT_CSS = [400, 700].flatMap((w) => ["normal", "italic"].map((s) => {
  const file = path.join(ROOT, "fonts", "arimo-latin-" + w + "-" + s + ".woff2");
  return '@font-face{font-family:Arimo;font-weight:' + w + ";font-style:" + s
    + ";src:url(" + b64File(file, "font/woff2") + ") format('woff2')}";
})).join("");

const RAC_DARK = b64File(path.join(ROOT, "images", "rac-logo-on-dark.png"), "image/png");
const RAC_LIGHT = b64File(path.join(ROOT, "images", "rac-logo-on-light.png"), "image/png");

const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => esc(s).replace(/"/g, "&quot;");

function rgb(h) {
  const s = String(h || "").replace("#", "");
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 0);
}
function hx(c) {
  return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}
function lum(h) {
  const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = rgb(h).map((v) => f(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function mix(a, b, t) {
  return hx(rgb(a).map((x, i) => x + (rgb(b)[i] - x) * t));
}
function legible(c, ground, want) {
  const target = want == null ? 4.6 : want;
  const to = lum(ground) > 0.4 ? "#000000" : "#ffffff";
  for (let i = 0; i <= 100; i += 2) {
    const m = mix(c, to, i / 100);
    if (contrast(m, ground) >= target) return m;
  }
  return to;
}

function icon(name, size, weight) {
  const n = ICONS[name] ? name : "mountain";
  const s = size || 20;
  const w = weight || 2;
  return '<svg class="ic" width="' + s + '" height="' + s
    + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w
    + '" stroke-linecap="round" stroke-linejoin="round">' + ICONS[n] + "</svg>";
}

function words(n) {
  return ({ 3: "three", 4: "four", 5: "five", 6: "six" })[n] || String(n);
}

function firstText() {
  for (let i = 0; i < arguments.length; i += 1) {
    const t = String(arguments[i] == null ? "" : arguments[i]).trim();
    if (t) return t;
  }
  return "";
}

function take3(list, fallback) {
  const src = Array.isArray(list) ? list.map((x) => String(x || "").trim()).filter(Boolean) : [];
  const out = src.slice(0, 3);
  while (out.length < 3) out.push(fallback || "Add this line in the client record.");
  return out;
}

function shortName(full) {
  const name = String(full || "").trim();
  if (!name) return "the company";
  const parts = name.split(/\s+/);
  if (parts.length < 2) return name;
  const generic = new Set(["inc", "inc.", "llc", "co", "co.", "company", "corp", "corp.", "group"]);
  const last = parts[parts.length - 1].toLowerCase().replace(/[.,]/g, "");
  if (parts.length === 2 && generic.has(last)) return parts[0];
  return name;
}

function hiringQuestions(value) {
  const raw = [];
  const pushQ = (q) => {
    if (!q) return;
    if (typeof q === "string" && q.trim()) raw.push({ q: q.trim(), listen: "", watch: "" });
    else if (typeof q === "object") {
      raw.push({
        q: firstText(q.q, q.question),
        listen: firstText(q.listen, q.listenFor),
        watch: firstText(q.watch, q.watchFor),
      });
    }
  };
  (Array.isArray(value.questions) ? value.questions : []).forEach(pushQ);
  (Array.isArray(value.hiringQuestions) ? value.hiringQuestions : []).forEach(pushQ);
  if (!raw.length && value.question) pushQ(value.question);
  const excellence = take3(value.excellence, "A specific story with a clear action.");
  const anti = take3(value.antiValue, "A vague story with no action.");
  const out = [];
  for (let i = 0; i < 2; i += 1) {
    const src = raw[i] || {};
    out.push({
      q: src.q || ("Tell me about a time you lived " + (value.name || "this value") + "."),
      listen: src.listen || excellence[i] || excellence[0],
      watch: src.watch || anti[i] || anti[0],
    });
  }
  return out;
}

function mapValue(value, index, acronym) {
  const v = value || {};
  const name = firstText(v.name, "Core value");
  const phrase = firstText(v.phrase, v.definition, "How we show up.");
  const letter = acronym ? acronym.replace(/[^A-Za-z]/g, "").charAt(index) : (name.charAt(0) || "V");
  const iconName = (v.icon && ICONS[v.icon]) ? v.icon : ICON_CYCLE[index % ICON_CYCLE.length];
  const moment = v.moment && typeof v.moment === "object" ? v.moment : {};
  return {
    letter,
    icon: iconName,
    name,
    miss_name: firstText(v.miss_name, name),
    short: firstText(v.short, phrase),
    phrase,
    meaning: firstText(v.meaning, v.definition, phrase),
    behaviors: take3(v.behaviors, "Show up the way this value asks."),
    actions: take3(v.actions, "Do the work this value requires."),
    lens: firstText(v.lens, v.decisionLens, "Does this match who we are?"),
    excellence: take3(v.excellence, "Lives the standard without being asked."),
    mediocrity: take3(v.mediocrity, "Does the work and skips the value."),
    anti: take3(v.antiValue || v.anti, "Works against the value."),
    moment: {
      situation: firstText(moment.situation, v.underPressure, "Write a real situation from this month. What happened, and what was at stake?"),
      response: firstText(moment.response, v.excellenceDoes, (v.excellence && v.excellence[0]) || "Name the excellent response before the pressure hits."),
    },
    script: firstText(v.script, v.coachingScript,
      "On [job], I saw [specific behavior]. " + name + " means we " + phrase.replace(/\.$/, "").toLowerCase()
      + ". Next time, what will you do first?"),
    questions: hiringQuestions(v),
  };
}

function ridge(h, o) {
  const height = h || 380;
  const opacity = o == null ? 0.13 : o;
  const R = [[0, 0.18], [0.16, 0.34], [0.27, 0.22], [0.46, 0.62], [0.58, 0.40], [0.71, 0.52], [0.85, 0.30], [1, 0.46]];
  const d = "M" + R.map(([x, y]) => (x * 816).toFixed(1) + "," + (height - y * height).toFixed(1)).join(" L");
  let paths = "";
  for (let i = 0; i < 3; i += 1) {
    paths += '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="1.5" opacity="'
      + (opacity * (1 - i * 0.22)).toFixed(3) + '" transform="translate(0 ' + (i * height * 0.075).toFixed(1) + ')"/>';
  }
  return '<svg class="ridge" width="816" height="' + height + '" viewBox="0 0 816 ' + height + '">' + paths + "</svg>";
}

function rings(s, o) {
  const size = s || 540;
  const opacity = o == null ? 0.05 : o;
  let ell = "";
  for (let i = 0; i < 7; i += 1) {
    const r = (size / 2 * (0.22 + i * 0.78 / 7)).toFixed(1);
    const ry = (size / 2 * (0.22 + i * 0.78 / 7) * 0.62).toFixed(1);
    ell += '<ellipse cx="' + (size / 2) + '" cy="' + (size / 2) + '" rx="' + r + '" ry="' + ry
      + '" fill="none" stroke="#fff" stroke-width="1.25" opacity="' + opacity + '"/>';
  }
  return '<svg class="rings" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '">' + ell + "</svg>";
}

function head(eb, title, lead) {
  return '<header class="ph"><div class="eb">' + esc(eb) + "</div><h2>" + esc(title)
    + '</h2><i class="rule"></i>' + (lead ? '<p class="lead">' + esc(lead) + "</p>" : "") + "</header>";
}

function bl(items, cls) {
  return '<ul class="bl ' + (cls || "") + '">' + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}

function mark(v, acronym, cls) {
  return '<span class="mark ' + (cls || "") + '">' + (acronym ? esc(v.letter) : icon(v.icon, 22, 2)) + "</span>";
}

function chart(dots) {
  const X = (v) => 46 + (v - 1) / 9 * 286;
  const Y = (v) => 262 - (v - 1) / 9 * 246;
  const L = 5.25;
  const T = 8.75;
  const rc = (a, b, c, d, f) => '<rect x="' + X(a).toFixed(1) + '" y="' + Y(d).toFixed(1)
    + '" width="' + (X(b) - X(a)).toFixed(1) + '" height="' + (Y(c) - Y(d)).toFixed(1) + '" fill="' + f + '"/>';
  let g = rc(1, L, L, 10, "#e3efe8") + rc(L, 10, L, 10, "#bfdccb") + rc(T, 10, T, 10, "#14532f")
    + rc(1, L, 1, L, "#dcdbdb") + rc(L, 10, 1, L, "#f3dfb4");
  for (let v = 1; v <= 10; v += 1) {
    g += '<path d="M' + X(v).toFixed(1) + " " + Y(1) + "V" + Y(10) + "M" + X(1) + " " + Y(v).toFixed(1) + "H" + X(10)
      + '" stroke="#fff" stroke-width="1" opacity=".75"/>'
      + '<text x="' + X(v).toFixed(1) + '" y="279" text-anchor="middle" class="tk">' + v + "</text>"
      + '<text x="37" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" class="tk">' + v + "</text>";
  }
  g += '<path d="M' + X(L).toFixed(1) + " " + Y(1) + "V" + Y(10) + "M" + X(1) + " " + Y(L).toFixed(1) + "H" + X(10)
    + '" stroke="var(--acc)" stroke-width="2.5"/>';
  if (dots && dots.length) {
    const lb = (x, y, s, f, z) => '<text x="' + x + '" y="' + y + '" text-anchor="end" font-size="' + (z || 11)
      + '" font-weight="700" fill="' + (f || "#14181d") + '">' + s + "</text>";
    g += lb(X(L) - 6, Y(L) - 6, "B") + lb(X(T) - 6, Y(L) - 6, "A potential")
      + lb(X(10) - 5, Y(10) + 12, "A", "#fff") + lb(X(L) - 6, Y(1) - 6, "C") + lb(X(10) - 6, Y(1) - 6, "B/C");
  } else {
    const lb = (x, y, s, f, z) => '<text x="' + X(x).toFixed(1) + '" y="' + (Y(y) + 6).toFixed(1)
      + '" text-anchor="middle" font-size="' + (z || 17) + '" font-weight="700" fill="' + (f || "#14181d") + '">' + s + "</text>";
    g += lb(3.1, 7.6, "B") + lb(7.0, 7.2, "A potential") + lb(9.4, 9.4, "A", "#fff") + lb(3.1, 3, "C") + lb(7.6, 3, "B/C");
  }
  g += '<text x="189" y="297" text-anchor="middle" class="ax">PRODUCTIVITY</text>'
    + '<text transform="translate(12 139) rotate(-90)" text-anchor="middle" class="ax">CULTURE</text>';
  (dots || []).forEach(([ini, prod, cult]) => {
    g += '<circle cx="' + X(prod).toFixed(1) + '" cy="' + Y(cult).toFixed(1)
      + '" r="9.5" fill="var(--deep)" stroke="#fff" stroke-width="2"/>'
      + '<text x="' + X(prod).toFixed(1) + '" y="' + (Y(cult) + 3.2).toFixed(1)
      + '" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">' + esc(ini) + "</text>";
  });
  return '<svg class="ch" viewBox="0 0 340 302" width="340" height="302">' + g + "</svg>";
}

function logoTag(src, height) {
  if (!src) return "";
  return '<img src="' + escAttr(src) + '" style="height:' + height + 'px">';
}

function buildCultureHTML({ ctx, brand, values, culture }) {
  const cult = (culture && typeof culture === "object") ? culture : {};
  const b = resolveDeckBrand(brand, ctx);
  const adapted = adaptValues(values);
  const nRaw = adapted.length;
  const n = Math.max(1, Math.min(6, nRaw || 1));
  const bodyN = Math.max(3, Math.min(6, nRaw || 3));
  const NAME = b.clientName || (ctx && ctx.company) || "Client";
  const SHORT = firstText(cult.short, shortName(NAME));
  const ACR = (cult.acronym && String(cult.acronym).replace(/[^A-Za-z]/g, "").length === n)
    ? String(cult.acronym).replace(/[^A-Za-z]/g, "")
    : "";
  const NW = words(n);
  const pinnacle = b.vocabulary === "pinnacle";
  const rocks = pinnacle;
  const RONE = rocks ? "Rock" : "priority";
  const RMANY = rocks ? "Rocks" : "priorities";
  const RCAP = rocks ? "Rocks" : "Priorities";
  const assess = pinnacle ? "Talent Assessment" : "Team Assessment";
  const missionLabel = pinnacle ? "Our pinnacle" : "Our mission";
  const foundationKicker = pinnacle ? "Our pinnacle" : "Our foundation";
  const rac = !!b.poweredBy;
  const SAMPLE = "";

  const V = (adapted.length ? adapted : [{ name: "Core value" }]).slice(0, 6).map((v, i) => mapValue(v, i, ACR));
  while (V.length < 1) V.push(mapValue({ name: "Core value" }, 0, ACR));

  const deep = b.navy || "#1b2a3b";
  const acc = b.blue || b.brandColor || "#1F6FB2";
  const txt = b.textAccent || acc;
  const lgd = !!(b.logoDarkOnly || b.logoBg);
  const th = {
    deep,
    deeper: mix(deep, "#000000", 0.42),
    acc,
    accT: legible(txt, "#f5f3ef"),
    accD: legible(acc, deep),
    onAcc: contrast("#ffffff", acc) >= 3.6 ? "#ffffff" : mix(deep, "#000000", 0.72),
    tint: mix(acc, "#ffffff", 0.9),
    lbg: lgd ? (b.logoBg || deep) : "#ffffff",
    deepT: mix(deep, "#ffffff", 0.72),
  };
  const css = FONT_CSS + ":root{" + Object.keys(th).map((k) => "--" + k + ":" + th[k] + ";").join("") + "}" + STYLE;

  const logo = b.logo || b.logoDark || "";
  const logoP = logo;
  const purpose = firstText(cult.purpose, "Say why this company exists.");
  const mission = firstText(cult.vision, cult.pinnacle, cult.mission, "Say where this company is going.");
  const tagline = firstText(b.tagline, cult.tagline);
  const intro = firstText(cult.intro,
    "Culture gets protected in the work itself, and in the first ten seconds after someone finds a miss. This playbook turns "
    + NW + " values into behaviors you can see, coach, and grade.");
  const valuesLine = firstText(cult.values_line, "These " + NW + " values are how we earn trust every day.");
  const fieldLead = firstText(cult.field_lead, "The values have to show up in the work, on every customer call, and in every review. Here is where they live.");
  const closing = firstText(cult.closing, cult.closingLine, tagline, "Now go live the standard.");
  const huddle = firstText(cult.huddle, "team huddle");

  const pages = [];
  const toc = [];
  function add(body, tone, sec, cls, foot, key) {
    pages.push({ body, tone: tone || "cream", cls: cls || "", foot: foot !== false, key: key || null });
    if (sec) toc.push([sec[0], sec[1], pages.length]);
  }

  const TIER = [
    ["ex", "star", "Excellence", "The standard"],
    ["me", "minus", "Mediocrity", "What we don't tolerate"],
    ["an", "x", "Anti-value", "Non-negotiable"],
  ];

  const coverLogo = logo
    ? logoTag(logo, 150)
    : '<div style="font-size:42px;font-weight:700;color:var(--deep)">' + esc(NAME) + "</div>";
  add('<div class="cv-top">' + coverLogo + '</div><i class="cv-bar"></i>'
    + '<div class="cv">' + ridge(380) + rings() + '<div class="cv-in">'
    + '<div class="eb d">Core values</div>'
    + "<h1>Culture<br>Codified</h1><i class=\"rule w\"></i>"
    + '<p class="cv-sub">A manager\'s playbook for living our core values.</p>'
    + (tagline ? '<p class="cv-q">“' + esc(tagline) + "”</p>" : "")
    + '</div><div class="cv-ft"><span>' + esc(NAME)
    + "<br><small>Internal leadership document · Confidential</small></span>"
    + (rac ? '<span class="pw">Powered by<img src="' + RAC_DARK + '"></span>' : "<span></span>")
    + "</div></div>", "raw", null, "", false, "cover");

  add("@@FOUND@@");

  const roles = [
    ["footprints", "Model", "Live the values yourself, every day. People copy what you do before they believe what you say."],
    ["megaphone", "Reinforce", "When you see a value lived, name it out loud. Say the value and say what they did."],
    ["message-circle", "Coach", "When you see a miss, address it the same day. Be direct. Be kind. Be specific."],
    ["shield-check", "Hold the line", "No result buys an exception. The standard is the same for your best producer and your newest hire."],
  ];
  add(head("01 · Your role", "You are the culture. Own it.", intro)
    + '<div class="g2 grow">' + roles.map(([i, h, p]) =>
      '<div class="card ico"><span class="ib">' + icon(i, 24) + "</span><h3>" + h + "</h3><p>" + p + "</p></div>").join("")
    + "</div><blockquote>Your culture is not what is on the wall. It is the worst behavior you are willing to walk past.</blockquote>@@WHEN@@",
    "cream", ["01", "Your role as a manager"]);

  const v0 = V[0];
  const steps = [
    ["Value", "What we stand for", v0.name],
    ["Behaviors", "How we show up", v0.behaviors[0]],
    ["Actions", "What we do", v0.actions[0]],
    ["Decision lens", "What guides us", "“" + v0.lens + "”"],
  ];
  const tiers = [
    ["ex", "You see it when nobody asked for it. Others learn by watching.", "“I already called them. It is handled.”", "Name it out loud. Promote from here."],
    ["me", "Some days yes, some days no. The work gets done and the value gets skipped.", "“I was going to get to that.”", "Coach it the same day. Set one behavior to change."],
    ["an", "The opposite of who we are. It costs us trust with a teammate or a customer.", "“Not my problem.”", "Stop and act now. Start the accountability steps."],
  ];
  add(head("02 · The framework", "Every value gets four layers and three lines.",
    "A value nobody can see is a slogan. So each of ours is broken down until you can watch for it, coach to it, and decide by it.")
    + '<div class="lab">Four layers: from belief to decision</div><div class="steps">'
    + steps.map((s, i) => '<div class="step s' + i + '"><b class="no">' + (i + 1) + "</b><h3>" + s[0]
      + "</h3><small>" + s[1] + "</small><p>" + esc(s[2]) + "</p></div>").join("")
    + '</div><div class="lab">Three lines: the standard, the drift, and the violation</div><div class="g3 grow">'
    + TIER.map((tier, i) => {
      const t = tiers[i];
      return '<div class="tier ' + tier[0] + '"><div class="th">' + icon(tier[1], 20, 2.6)
        + "<div><b>" + tier[2] + "</b><small>" + tier[3] + "</small></div></div><div class=\"tb\">"
        + '<div class="ml">What it means</div><p>' + esc(t[1]) + "</p>"
        + '<div class="ml">What it sounds like</div><p class="snd">' + esc(t[2]) + "</p>"
        + '<div class="ml">What you do</div><p><b>' + esc(t[3]) + "</b></p></div></div>";
    }).join("")
    + '</div><div class="call"><b>Mediocrity is where culture is lost.</b> Anti-values are loud and easy to spot. Drift is quiet. Most of your coaching will happen in the middle column, before it becomes the right one. The columns describe behavior. The grade on page @@GP@@ describes the pattern.</div>',
    "cream", ["02", "How we read a value"]);

  function phead(a, b2, sub) {
    const img = logoP ? '<img src="' + escAttr(logoP) + '" style="height:64px">' : "<div></div>";
    return '<div class="po-h">' + img + "<div><h2>" + a + "<br><span>" + b2 + "</span></h2></div></div>"
      + '<p class="po-s">' + esc(sub) + "</p>";
  }
  function pfoot(a, b2) {
    return '<div class="po-m">' + a + " <span>" + b2 + '</span></div><div class="po-f"><span>' + esc(NAME) + "</span>"
      + (rac ? '<span class="pw">Powered by<img src="' + RAC_DARK + '"></span>' : "<span></span>") + "</div>";
  }

  const rowsA = V.map((v) => '<div class="c v">' + mark(v, ACR) + "<div><b>" + esc(v.name) + "</b><small>"
    + esc(v.short) + '</small></div></div><div class="c">' + bl(v.behaviors) + '</div><div class="c">'
    + bl(v.actions, "a") + '</div><div class="c l">“' + esc(v.lens) + "”</div>").join("");
  add(phead("Our values.", "How we operate.", "These values guide our daily decisions and define what it is like to work here, buy here, and lead here.")
    + '<div class="po a" style="grid-template-rows:auto repeat(' + V.length + ',1fr)">'
    + '<div class="h h1">' + icon("mountain", 22) + "<div><b>Our values</b><small>What we stand for</small></div></div>"
    + '<div class="h h2">' + icon("users", 22) + "<div><b>Our behaviors</b><small>How we show up</small></div></div>"
    + '<div class="h h3">' + icon("check", 22, 2.6) + "<div><b>Our actions</b><small>What we do</small></div></div>"
    + '<div class="h h4">' + icon("search", 22) + "<div><b>Our decision lens</b><small>What guides us</small></div></div>"
    + rowsA + "</div>" + pfoot("Our values. Our commitment. Our culture.", "Live it every day."),
    "poster", ["", "One-pager: how we operate"], "", false, "posterA");

  const rowsB = V.map((v) => '<div class="c v">' + mark(v, ACR) + "<div><b>" + esc(v.name) + "</b></div></div>"
    + [["excellence", "ex"], ["mediocrity", "me"], ["anti", "an"]].map(([k, c]) =>
      '<div class="c">' + bl(v[k].slice(0, 3), c) + "</div>").join("")).join("");
  add(phead("The standard.", "How we show up. Every time.", "Our culture is not an accident. It is a standard, and everyone here can see where the lines are.")
    + '<div class="po b" style="grid-template-rows:auto repeat(' + V.length + ',1fr)">'
    + '<div class="h h1">' + icon("mountain", 22) + "<div><b>Core values</b><small>Who we are</small></div></div>"
    + TIER.map(([k, ic, nm, sb]) => '<div class="h ' + k + '">' + icon(ic, 22, 2.6) + "<div><b>" + nm + "</b><small>" + sb + "</small></div></div>").join("")
    + rowsB + "</div>" + pfoot("This is who we are.", "This is how we protect what matters."),
    "poster", ["", "One-pager: the standard"], "", false, "posterB");

  V.forEach((v, i) => {
    const ghost = ACR
      ? '<span class="ghost">' + esc(v.letter) + "</span>"
      : '<span class="ghost i">' + icon(v.icon, 250, 1) + "</span>";
    add('<div class="vh">' + ridge(250, 0.12) + ghost
      + '<div class="eb d">Core value ' + (i + 1) + " of " + V.length + "</div><h2>" + esc(v.name)
      + "</h2><p>“" + esc(v.phrase) + "”</p></div>"
      + '<div class="vb"><p class="lead">' + esc(v.meaning) + "</p>"
      + '<div class="g2"><div class="card"><div class="ml">Behaviors: how we show up</div>' + bl(v.behaviors)
      + '</div><div class="card"><div class="ml">Actions: what we do</div>' + bl(v.actions) + "</div></div>"
      + '<div class="lens"><span>' + icon("search", 30, 2) + '</span><div><div class="ml">The decision lens</div><b>“'
      + esc(v.lens) + "”</b></div></div>"
      + '<div class="g3 grow">'
      + TIER.map(([k, ic, nm, sb], ti) => {
        const field = ["excellence", "mediocrity", "anti"][ti];
        return '<div class="tier ' + k + '"><div class="th">' + icon(ic, 18, 2.6) + "<div><b>" + nm
          + "</b><small>" + sb + "</small></div></div><div class=\"tb\">" + bl(v[field], k) + "</div></div>";
      }).join("")
      + '</div><div class="press"><div><div class="ml">Under pressure</div><p>' + esc(v.moment.situation)
      + '</p></div><div><div class="ml g">What excellence does</div><p>' + esc(v.moment.response)
      + "</p></div></div></div>",
      "cream", i === 0 ? ["03", "The standard, value by value"] : null, "value", true, i === 0 ? "value1" : null);
  });

  add(ridge(400, 0.13) + rings() + '<div class="dk"><div class="eb d">04 · The decision lens</div>'
    + "<h2>Hold every hard call up to the light.</h2><i class=\"rule w\"></i>"
    + '<p class="lead">You will not have this playbook open when the hard call comes. You will have ' + NW
    + " questions. Ask them in order. If an answer makes you hesitate, that is the value you are about to break.</p>"
    + '<div class="ql">' + V.map((v) => "<div>" + mark(v, ACR, "o") + "<div><small>" + esc(v.name)
      + "</small><b>“" + esc(v.lens) + "”</b></div></div>").join("")
    + '</div><div class="g4">'
    + [["Stop", "Name the decision in one sentence."],
      ["Ask", "Run every question. Do not skip the one you don't like."],
      ["Decide", "Choose the answer you would defend in front of the whole team."],
      ["Say why", "Name the value when you explain it. That is how people learn it."]]
      .map((pair, i) => '<div><b class="no">' + (i + 1) + "</b><h3>" + pair[0] + "</h3><p>" + pair[1] + "</p></div>").join("")
    + "</div></div>",
    "navy", ["04", "The decision lens"]);

  const decision = (cult.decision && typeof cult.decision === "object") ? cult.decision : {};
  const situation = firstText(decision.situation,
    "Fictional sample. A customer reports a problem with work already delivered. More of the same batch is still waiting to go out. You are the manager who picks up the phone.");
  const answers = Array.isArray(decision.answers) && decision.answers.length === V.length
    ? decision.answers
    : V.map((v) => firstText(v.excellence[0], v.actions[0], "Do the excellent thing for this value."));
  const call = firstText(decision.call, "Stop the rest of the batch until the cause is known. Take care of the customer first, then send the work out right.");
  const tensions = Array.isArray(cult.tensions) && cult.tensions.length
    ? cult.tensions.slice(0, 3)
    : [
      [V[0].name + " and " + (V[1] ? V[1].name : V[0].name), "When a promise and the standard pull apart, keep the standard, then own the call to the customer."],
      [(V[2] ? V[2].name : V[0].name) + " and " + (V[3] ? V[3].name : (V[1] ? V[1].name : V[0].name)), "Being right about the miss does not excuse being hard on the person. Hold the standard and help fix it."],
      [(V[V.length - 1].name) + " and " + (V[2] ? V[2].name : V[0].name), "A new idea is welcome. Test it small before it touches the process."],
    ];
  add(head("04 · The decision lens", "One call. " + NW.charAt(0).toUpperCase() + NW.slice(1) + " lenses.", situation)
    + '<div class="tbl d1 grow">' + V.map((v, i) => '<div class="r">' + mark(v, ACR)
      + '<div class="q"><b>' + esc(v.name) + "</b><small>" + esc(v.lens) + "</small></div><p>"
      + esc(answers[i]) + "</p></div>").join("")
    + '</div><div class="call dkc"><div class="ml">The call</div>' + esc(call) + "</div>"
    + '<div class="lab">When two values pull against each other</div><div class="g3">'
    + tensions.map((pair) => '<div class="card top"><h3>' + esc(pair[0]) + "</h3><p>" + esc(pair[1]) + "</p></div>").join("")
    + "</div>",
    "cream", null, "", true, "call");

  const scenario = firstText(cult.scenario_prompt,
    "“Something feels off, and it is late in the day. What does " + V[0].name + " look like here? Who do we tell?”");
  const weeks = [
    ["ex", "award", "Caught in the act", "Recognition",
      ["<b>Name</b> someone who lived a value this week.", "<b>Describe</b> what they did, where, and why it mattered.",
        "<b>Connect</b> it to the value by name.", "<b>Reinforce</b> it: “This is the standard.”"],
      "“This week [name] showed up in a real way. Here is what they did, and here is the value it shows.”"],
    ["an", "flag", "Anti-value", "Accountability",
      ["<b>Identify</b> a behavior that missed. No names.", "<b>Name</b> the value it broke.",
        "<b>Reset</b> by saying what should have happened.", "<b>Close</b> with the expectation from here."],
      "“We did not live up to [value] this week. Here is what happened, and here is what we do from now on.”"],
    ["me", "life-buoy", "Under pressure", "Scenario practice",
      ["<b>Present</b> a real situation from this month.", "<b>Ask</b> the decision lens question out loud.",
        "<b>Discuss</b> it. Let the team build the answer.", "<b>Lock in</b> the response: “When this happens, we do this.”"],
      scenario],
    ["dp", "mountain", "Raise the bar", "Excellence defined",
      ["<b>Pick</b> the focus value for the month.", "<b>Read</b> all three columns together.",
        "<b>Ask</b> where the team is today. Be honest.", "<b>Commit</b> to one behavior before next month."],
      "“This month is about [value]. Which column are we in right now? What moves us left?”"],
  ];
  add(head("05 · The weekly rhythm", "Four formats. Ten minutes a week.",
    "Run one format a week in your " + huddle + ". Repeat it every month. Consistency beats a great speech.")
    + '<div class="g2 grow wk">' + weeks.map((w, i) =>
      '<div class="card w ' + w[0] + '"><div class="wh"><span class="ib">' + icon(w[1], 22)
      + "</span><div><small>Week " + (i + 1) + " · " + w[3] + "</small><h3>" + w[2] + "</h3></div></div>"
      + '<ul class="bl">' + w[4].map((x) => "<li>" + x + "</li>").join("") + "</ul>"
      + '<p class="say">' + esc(w[5]) + "</p></div>").join("")
    + '</div><div class="call"><b>Hang the culture calendar where you meet.</b> It gives you the focus value for each month and the format for each week. A fifth Monday belongs to the team. Let someone new pick the value and run it.</div>',
    "cream", ["05", "The weekly rhythm"]);

  const BANDS = [
    ["b1", "9 to 10", "Culture carrier", "Excellence on every value, and you can name someone they made better.", "Elite", "Hits every number and " + RONE + ". Owns the outcome with no follow-up."],
    ["b2", "7 to 8.5", "Strong fit", "Excellence on every value.", "Strong", "Hits the numbers most weeks. " + RCAP + " finish on time."],
    ["b3", "5.5 to 6.5", "Above the line", "One value in Mediocrity. The rest in Excellence.", "Solid", "Hits more than they miss. Needs some follow-up."],
    ["b4", "3.5 to 5", "Below the line", "Two or more in Mediocrity, or any Anti-value not yet reset.", "Inconsistent", "Misses as often as they hit. Needs regular follow-up."],
    ["b5", "1 to 3", "Against the values", "Anti-value on more than one value, or the same one again.", "Off track", "Misses most weeks. Needs constant follow-up."],
  ];
  const LINE = '<div class="tl"><span>The line: 5.5</span></div>';
  add(head("06 · The Culture grade", "Mark the behavior. Then grade the pattern.",
    "Do this every quarter for every direct report, before your mentoring meeting. The marks come first, so the grade has to be earned with evidence.")
    + '<div class="lab">Step one: mark each value</div><div class="mk">'
    + TIER.map((tier, i) => '<div class="' + tier[0] + '">' + icon(tier[1], 22, 2.6) + "<div><b>" + tier[2]
      + "</b><small>" + ["This is their normal.", "Some days yes, some days no.", "They worked against the value."][i]
      + "</small></div></div>").join("")
    + '</div><div class="lab">Step two: turn the marks into one grade, 1 to 10</div><div class="bt grow">'
    + BANDS.map((row) => '<div class="' + row[0] + '"><em>' + row[1] + "</em><b>" + esc(row[2]) + "</b><p>"
      + esc(row[3]) + "</p></div>" + (row[0] === "b3" ? LINE : "")).join("")
    + '</div><div class="g3 rl"><div class="card top"><h3>No evidence, no grade</h3><p>Write what you saw next to every mark. Use half points.</p></div>'
    + '<div class="card top"><h3>One Anti-value caps it at 5</h3><p>It stays there until the behavior is reset. Results do not lift the cap.</p></div>'
    + '<div class="card top"><h3>A 10 is the summit</h3><p>We climb toward it. Nobody lives there. Nines are rare.</p></div></div>'
    + '<div class="lab">Step three: have the conversation</div><div class="fv">'
    + [["Grade apart", "You both fill it out before you meet."],
      ["Compare", "The gaps are the real conversation."],
      ["Pick one value", "And one behavior. Not all " + NW + "."],
      ["Sign it", "Read it out loud at the next one."]]
      .map((pair, i) => '<div><b class="no">' + (i + 1) + "</b><h3>" + pair[0] + "</h3><p>" + pair[1] + "</p></div>").join("")
    + "</div>",
    "cream", ["06", "The Culture grade"], "", true, "grade");

  const circ = '<span class="cc">' + ["star", "minus", "x"].map((x) => "<i>" + icon(x, 14, 2.4) + "</i>").join("") + "</span>";
  add('<header class="ph sm"><div class="eb">' + esc(SHORT) + " · Culture grade</div><h2>Quarterly Culture grade</h2><i class=\"rule\"></i></header>"
    + '<div class="flds"><span>Team member</span><span>Role</span><span>Manager</span><span>Quarter / date</span></div>'
    + '<div class="sc grow"><div class="sh"><span>Core value</span><span>Self</span><span>Manager</span><span>What I saw (evidence)</span></div>'
    + V.map((v) => '<div class="sr"><span class="sv">' + mark(v, ACR) + "<span><b>" + esc(v.name)
      + "</b><small>" + esc(v.lens) + "</small></span></span>" + circ + circ
      + '<span class="ln"><i></i><i></i><i></i></span></div>').join("")
    + '</div><div class="gg"><div><b>Culture grade</b><small>1 to 10. Half points. Any Anti-value caps it at 5.</small></div>'
    + "<span>Self<u></u>/ 10</span><span>Manager<u></u>/ 10</span></div>"
    + '<div class="lg"><span>' + icon("star", 14, 2.4) + "Excellence</span><span>" + icon("minus", 14, 2.4)
    + "Mediocrity</span><span>" + icon("x", 14, 2.4) + "Anti-value</span><span>Bands are on page @@GP@@</span></div>"
    + '<div class="g2 nx"><div class="card"><div class="ml">Culture focus: one value, one behavior</div><span class="wl"></span><span class="wl"></span></div>'
    + '<div class="card"><div class="ml">What I need from my manager</div><span class="wl"></span><span class="wl"></span></div></div>'
    + '<div class="flds two"><span>Team member signature</span><span>Manager signature</span></div>',
    "cream", null, "", true, "score");

  function done(m) {
    return '<span class="cc">' + [["star", "ex", "E"], ["minus", "me", "M"], ["x", "an", "A"]].map(([x, k, n_]) =>
      '<i class="' + (m === n_ ? "on " + k : "") + '">' + icon(x, 14, 2.4) + "</i>").join("") + "</span>";
  }
  const sampleMarks = V.map((v, i) => {
    const mid = i === Math.min(3, V.length - 1);
    const selfM = i === V.length - 1 ? "M" : "E";
    const mgrM = mid ? "M" : "E";
    const evidence = mid
      ? "Flags the issue in a note and walks on. Two teammates said they found out later."
      : firstText(v.excellence[0], "Lived the standard in a specific moment this quarter.");
    return [selfM, mgrM, evidence];
  });
  add('<header class="ph sm"><div class="eb">Worked example · a completed grade</div><h2>What a finished grade looks like.</h2><i class="rule"></i>'
    + '<p class="lead">Fictional sample example. These names and grades are not real employee ratings. Both people fill it out before they meet. Notice the places they do not agree. That is where the meeting gets good.</p></header>'
    + '<div class="flds fl"><span><b>Alex Rivera</b>Team member</span><span><b>Quality check</b>Role</span><span><b>Sam Okonkwo</b>Manager</span><span><b>Quarter two</b>Quarter</span></div>'
    + '<div class="sc exs grow"><div class="sh"><span>Core value</span><span>Self</span><span>Manager</span><span>What I saw (evidence)</span></div>'
    + V.map((v, i) => '<div class="sr"><span class="sv">' + mark(v, ACR) + "<span><b>" + esc(v.name)
      + "</b></span></span>" + done(sampleMarks[i][0]) + done(sampleMarks[i][1])
      + '<p class="ev">' + esc(sampleMarks[i][2]) + "</p></div>").join("")
    + '</div><div class="gg"><div><b>Culture grade</b><small>One value in Mediocrity, the rest in Excellence. That is the 5.5 to 6.5 band.</small></div>'
    + "<span>Self<u>6.5</u>/ 10</span><span>Manager<u>6.5</u>/ 10</span></div>"
    + '<div class="g2 nx"><div class="card"><div class="ml">Culture focus: one value, one behavior</div><p>Walk every issue to the person and show it in person, before it goes on the board.</p></div>'
    + '<div class="card"><div class="ml">What I need from my manager</div><p>“Tell me sooner when a teammate is frustrated with me. I did not know.”</p></div></div>'
    + '<div class="call dkc"><div class="ml">Where the conversation starts</div>Same grade, different reasons. Alex thought the gap was new ideas. Sam sees a teamwork habit Alex could not see.</div>',
    "cream", null, "", true, "exgrade");

  const ZONE = [
    ["A", "9 or higher on both", "Keep them challenged. Give them someone to develop."],
    ["A potential", "5.5 or higher on both", "Name the one thing between them and an A. Coach it."],
    ["B", "Culture above, Productivity below", "Coach the skill. Check the seat. Worth your time."],
    ["B/C", "Productivity above, Culture below", "The one everyone is watching you handle. Reset it fast, or part ways."],
    ["C", "Below on both", "A direct conversation and a short written plan. Now."],
  ];
  const talent = '<div class="ta2 grow"><div class="r hd"><span>Grade</span><span>Culture<small>From value marks</small></span><span>Productivity<small>From scoreboard and '
    + RMANY + "</small></span></div>"
    + BANDS.map((row) => '<div class="r ' + row[0] + '"><em>' + row[1] + "</em><div><b>" + esc(row[2])
      + "</b><p>" + esc(row[3]) + "</p></div><div><b>" + esc(row[4]) + "</b><p>" + esc(row[5])
      + "</p></div></div>" + (row[0] === "b3" ? LINE : "")).join("")
    + '</div><div class="pl">' + chart() + '<div class="zn">'
    + ZONE.map((z) => "<div><b>" + z[0] + "</b><p><strong>" + z[1] + ".</strong> " + z[2] + "</p></div>").join("")
    + '</div></div><div class="g2 kq"><div class="call"><div class="ml">Culture check</div><b>Would we enthusiastically hire this person again?</b></div>'
    + '<div class="call"><div class="ml">Productivity check</div><b>Can we trust this person to own and deliver results without follow-up?</b></div></div>';
  add(head("06 · " + assess, "Two grades. One clear picture.",
    "Culture is half of the story. Put it next to Productivity, plot the person, and you know what to do next.") + talent,
    "cream", ["", "The " + assess], "tal", true, "talent");

  const people = [
    { ini: "AC", name: "Avery C.", role: "Team lead", cult: 9.5, prod: 9, zone: "A", doit: "Give them the second line to build. Pick who they develop." },
    { ini: "JR", name: "Jordan R.", role: "Shift lead", cult: 8, prod: 7.5, zone: "A potential", doit: "One gap: planning ahead. Pair with Avery this quarter." },
    { ini: "AR", name: "Alex R.", role: "Quality check", cult: 6.5, prod: 8.5, zone: "A potential", doit: "Coach the missed value. Issues delivered in person." },
    { ini: "LT", name: "Luis T.", role: "Customer care", cult: 9, prod: 4.5, zone: "B", doit: "Customers trust them. Train on the system. Check the seat in 60 days." },
    { ini: "BK", name: "Blake K.", role: "Sales", cult: 3.5, prod: 9.5, zone: "B/C", doit: "Top numbers. Blames the team in front of customers. Written reset this week." },
    { ini: "KS", name: "Kai S.", role: "Purchasing", cult: 4, prod: 3.5, zone: "C", doit: "Direct talk and a short written plan. Decide in 30 days." },
  ];
  add('<header class="ph sm"><div class="eb">Worked example · a leadership team conversation</div><h2>Six people. One picture. Clear next steps.</h2><i class="rule"></i>'
    + '<p class="lead">Fictional sample example. These names and grades are not real employee ratings. The leadership team plots every direct report once a quarter.</p></header>'
    + '<div class="bigch">' + chart(people.map((p) => [p.ini, p.prod, p.cult])) + "</div>"
    + '<div class="tm grow"><div class="hd"><span></span><span>Team member</span><span>Culture</span><span>Productivity</span><span>Lands in</span><span>What the leader does next</span></div>'
    + people.map((p) => "<div><em>" + p.ini + "</em><span><b>" + esc(p.name) + "</b><small>" + esc(p.role)
      + "</small></span><strong>" + p.cult + "</strong><strong>" + p.prod + "</strong><b>" + p.zone
      + "</b><p>" + esc(p.doit) + "</p></div>").join("")
    + '</div><div class="call"><b>Everyone in the room already knew about Blake.</b> The picture is what finally gets the conversation on the calendar.</div>',
    "cream", null, "", true, "exteam");

  add(head("07 · Coaching and accountability", "Coach the behavior. Point to the value.",
    "You are not saying “you are a problem.” You are saying “this does not match who we are.” That difference is what lets a person hear you.")
    + '<div class="lab">The coaching conversation in four moves</div><div class="g2 mvs">'
    + [["Name what you saw", "A fact, not a label. “The report was not filed” lands. “You are careless” does not."],
      ["Name the value", "Say which value it missed. This is about who we agreed to be."],
      ["Set the expectation", "Say exactly what happens next time, and by when."],
      ["Ask for the commitment", "“Can I count on that?” Then stop talking and wait for the answer."]]
      .map((pair, i) => '<div class="card mvc"><b class="no">' + (i + 1) + "</b><div><h3>" + pair[0]
        + "</h3><p>" + pair[1] + "</p></div></div>").join("")
    + '</div><div class="lab">Questions for the Culture Codified part of your weekly one-on-one</div><div class="tbl d2">'
    + [["Opening", "“Which value did you live well this week? Walk me through it.”"],
      ["Growth", "“Where did you fall short of one? What would you do differently?”"],
      ["Peer", "“Who on the team is living our values at the highest level right now?”"],
      ["Raise", "“What is one thing you will do in the next 30 days to move up on that value?”"]]
      .map((pair) => '<div class="r"><b>' + pair[0] + "</b><p>" + pair[1] + "</p></div>").join("")
    + '</div><div class="lab">When coaching is not enough</div><div class="esc grow">'
    + [["First", "Coaching conversation", "Private and direct. Name the value. Set the expectation. Write down the date and what was said."],
      ["Second", "Reset and written agreement", "A formal reset. One specific behavior, one timeline, both signatures."],
      ["Third", "Role fit discussion", "Bring in leadership. Ask honestly whether this person fits " + SHORT + "."]]
      .map((row, i) => '<div class="e' + i + '"><b>' + row[0] + "</b><h3>" + row[1] + "</h3><p>" + esc(row[2]) + "</p></div>").join("")
    + '</div><p class="fine">An anti-value that touches safety, honesty, or harassment does not wait for step one. Take it to leadership the same day, and check with HR or legal counsel before any termination.</p>',
    "cream", ["07", "Coaching and accountability"]);

  add(head("07 · Coaching and accountability", "Words for the hard ones.", "Read these out loud once before you need them. Then say it your way.")
    + '<div class="scr grow">' + V.map((v) => '<div class="card sx">' + mark(v, ACR)
      + "<div><h3>When someone misses on " + esc(v.miss_name) + "</h3><p>“" + esc(v.script) + "”</p></div></div>").join("")
    + "</div>");

  add(head("08 · Hiring", "Hire the character. Train the skill.", "Ask these word for word. Mark each value on your own before the group talks.")
    + '<div class="hr grow">' + V.map((v) => '<div class="hv"><div class="hl">' + mark(v, ACR) + "<b>" + esc(v.name) + "</b></div>"
      + v.questions.slice(0, 2).map((q) => '<div class="hq"><b>“' + esc(q.q) + '”</b><p><i class="ok">Listen for</i> '
        + esc(q.listen) + '</p><p><i class="no2">Watch for</i> ' + esc(q.watch) + "</p></div>").join("")
      + "</div>").join("")
    + '</div><div class="call"><b>One Anti-value ends the process.</b> No matter how good the resume is. Candidates get marks, not a grade. You have not seen a pattern yet.</div>',
    "cream", ["08", "Hiring for core values"]);

  const gates = [
    ["medal", "Promote to lead or manager", "7 or higher on Culture and Productivity. No Anti-value in the last two quarters.", "A promotion tells everyone what we reward. Skill earns pay. Character earns leadership."],
    ["rotate-ccw", "Keep after a performance issue", "Culture above the line gets training and time. Culture that stays below it leads to an exit.", "You can teach the work. You cannot teach someone to care about it."],
    ["user-plus", "Clear the first 90 days", "Culture at 5.5 or higher. Any Anti-value triggers a reset and a review before day 90.", "What you accept in the first 90 days is what you will get for years."],
    ["log-out", "Bring someone back", "Left on good terms, with Culture above the line on their last grade.", "Your current team remembers why they left. So should you."],
  ];
  add(head("09 · People decisions", "Values are gates, not tiebreakers.",
    "Our values come first in every people decision at " + SHORT + ". If the gate is closed, the conversation stops there.")
    + '<div class="gt grow">' + gates.map((g) => '<div class="card gx"><span class="ib">' + icon(g[0], 24)
      + "</span><div><h3>" + g[1] + '</h3><p class="gr">' + esc(g[2]) + "</p><p>" + esc(g[3]) + "</p></div></div>").join("")
    + '</div><div class="lab">The hardest call you will make</div><div class="hot2"><h3>High Productivity. Culture below the line.</h3>'
    + "<p>Everyone is watching how you handle this one. Reset the behavior in writing, with a date. If it does not change, let them go.</p></div>"
    + '<div class="flds two"><span>Person / role. Discussion prompt, filled in by a person</span><span>Human decision and date</span></div>'
    + '<p class="fine">Check with HR or legal counsel before any termination. The grade supports the conversation. It does not replace your documentation.</p>',
    "cream", ["09", "People decisions"]);

  const field = Array.isArray(cult.field) && cult.field.length ? cult.field : [
    ["wrench", "At every workstation", "Post both one-pagers where people work. Coach from them."],
    ["user-check", "In onboarding", "By the end of week one, every new hire names all " + NW + " values and gives a real example of each."],
    ["users", "In weekly huddles", "Run the format for the week. Ten minutes. No exceptions."],
    ["message-circle", "On customer calls", "Run the decision lens before you transfer anyone."],
    ["search", "In defect reviews", "Ask which value would have caught it sooner. Fix the process, not the person."],
    ["clipboard-check", "In performance reviews", "The Culture grade goes in every formal review and carries the same weight as Productivity."],
  ];
  add(head("10 · Making it real", "A playbook in a binder is dead.", fieldLead)
    + '<div class="tbl d3 grow">' + field.map((row) => '<div class="r"><span class="ib">' + icon(row[0], 20)
      + "</span><b>" + esc(row[1]) + "</b><p>" + esc(row[2]) + "</p></div>").join("")
    + '</div><div class="lab">Your first 90 days</div><div class="g3">'
    + [["Days 1 to 30", "Launch it", ["Leaders grade themselves first.", "Walk the whole team through both one-pagers.", "Start week 1 of the rhythm."]],
      ["Days 31 to 60", "Coach to it", ["Every manager uses one script from section 07.", "Add the values questions to every open role.", "Name a value in every " + huddle + "."]],
      ["Days 61 to 90", "Grade it", ["First Culture grade for every direct report.", "Leaders compare notes and check for easy grading.", "Pick one value to raise as a team."]]]
      .map((col) => '<div class="card top"><div class="ml">' + col[0] + "</div><h3>" + col[1] + "</h3>" + bl(col[2]) + "</div>").join("")
    + "</div>",
    "cream", ["10", "Making it real every day"]);

  const exps = [
    ["Run the weekly rhythm", "Every week. A short huddle still counts."],
    ["Use the language daily", "Name the value in real conversations, not only in meetings."],
    ["Grade every quarter", "Every direct report. On time. With evidence."],
    ["Coach in the moment", "Same day whenever you can. A week later is a different conversation."],
    ["Model it yourself", "You cannot hold anyone to a standard you do not keep."],
    ["Hire and release by the values", "Never hire past a failed values screen. Never keep someone who keeps breaking them."],
    ["Take it up, not sideways", "If it is above you, bring it to leadership. Do not vent to a peer."],
  ];
  add(head("11 · Manager commitment", "Seven things we expect from every leader.",
    "Culture is not HR's job, and it is not the owner's job alone. It belongs to every person who leads a team at " + SHORT + ".")
    + '<div class="xp grow">' + exps.map((row, i) => "<div><b>" + (i + 1) + "</b><div><h3>" + row[0]
      + "</h3><p>" + row[1] + "</p></div></div>").join("")
    + '</div><div class="pledge"><h3>My commitment</h3><p>I will live our values first and hold the line with care. I will have bad weeks. I will come back the next day and keep going.</p>'
    + '<div class="flds two d"><span>Signature</span><span>Date</span></div></div>',
    "cream", ["11", "Manager commitment"]);

  const closeLogo = logoP
    ? '<span class="plate"><img src="' + escAttr(logoP) + '"></span>'
    : '<span class="plate" style="color:var(--deep);font-weight:700">' + esc(NAME) + "</span>";
  add(ridge(400, 0.13) + rings() + '<div class="dk end"><div class="eb d">' + esc(NAME)
    + '</div><h2 class="big">The standard<br>is set.</h2><i class="rule w"></i><p class="lead">' + esc(closing) + "</p>"
    + '<div class="tiles" style="grid-template-columns:repeat(' + V.length + ',1fr)">'
    + V.map((v) => "<div><span>" + (ACR ? esc(v.letter) : icon(v.icon, 54, 1.6)) + "</span><b>" + esc(v.name) + "</b></div>").join("")
    + '</div><div class="sp"></div><div class="cv-ft">' + closeLogo
    + (rac ? '<span class="pw">Powered by<img src="' + RAC_DARK + '"></span>' : "<span></span>")
    + "</div></div>",
    "navy", null, "", false, "close");

  const pk = {};
  pages.forEach((p, i) => { if (p.key) pk[p.key] = i + 1; });
  const pg = {};
  toc.forEach(([no, title, p]) => { pg[no || title] = p; });

  const F = head(foundationKicker, "Why we exist and what we protect.")
    + '<div class="fd"><div class="card pur"><div class="ml">Our purpose</div><p>' + esc(purpose)
    + '</p></div><div class="card"><div class="ml">' + esc(missionLabel) + "</div><p>" + esc(mission) + "</p></div></div>"
    + '<div class="vs" style="grid-template-columns:repeat(' + V.length + ',1fr)">'
    + V.map((v) => "<div>" + mark(v, ACR) + "<b>" + esc(v.name) + "</b></div>").join("")
    + '</div><p class="ctr">' + esc(valuesLine) + "</p>"
    + '<div class="lab">Inside this playbook</div><div class="toc grow">'
    + toc.map(([no, ti, p]) => '<div class="' + (no ? "" : "sub") + '"><b>' + esc(no || "") + "</b><span>"
      + esc(ti) + "</span><i></i><em>" + p + "</em></div>").join("")
    + "</div>";
  pages[1].body = F;

  const when = [
    ["Every week", "Page " + pg["05"], "Run the format for the week."],
    ["Before a hard conversation", "Page " + pg["07"], "Read the four moves and the script."],
    ["Before an interview", "Page " + pg["08"], "Take the questions in with you."],
    ["Every quarter", "Page " + pk.score, "Copy the grade sheet. Fill it out apart."],
  ];
  pages[2].body = pages[2].body.replace("@@WHEN@@",
    '<div class="lab">When to open this playbook</div><div class="g4 wn">'
    + when.map((row) => '<div class="card top"><h3>' + row[0] + "</h3><em>" + row[1] + "</em><p>" + row[2] + "</p></div>").join("")
    + "</div>");

  const N = pages.length;
  pages.forEach((p) => { p.body = p.body.replace(/@@GP@@/g, String(pk.grade)); });

  function wrap(p, i) {
    const mid = rac
      ? "<span>Culture Codified · Powered by Ready Aim Climb</span>"
      : "<span>Culture Codified</span>";
    const ft = p.foot
      ? "<footer><b>" + esc(NAME) + "</b>" + mid + "<b>" + String(i + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0") + "</b></footer>"
      : "";
    const title = (p.body.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || "Culture Codified";
    return "<!-- Page " + (i + 1) + ": " + title.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() + " -->"
      + '<section class="page ' + p.tone + " " + p.cls + '"><div class="in">' + p.body + "</div>" + ft + "</section>";
  }

  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(NAME)
    + " · Culture Codified</title><style>" + css + '</style></head><body class="n' + bodyN + (lgd ? " lgd" : "") + '">'
    + pages.map(wrap).join("") + "</body></html>";
}

module.exports = { buildCultureHTML };
