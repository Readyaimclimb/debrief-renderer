// Seat Hiring Guide and Printable Interview Kit, 2027 Claude Design layout.
// Model-free. Live seat data fills the pages. No candidate scores or verdicts.

const fs = require("fs");
const path = require("path");
const { readSeatPayload, cleanCopy, PI_META, sigmaPct } = require("./lib/seat-read.js");

const ROOT = path.join(__dirname, "seat-hiring-guide");
const ICONS = JSON.parse(fs.readFileSync(path.join(ROOT, "images", "icons.json"), "utf8"));
const STYLE = fs.readFileSync(path.join(ROOT, "css", "seat-hiring-guide.css"), "utf8");

function b64File(file, mime) {
  return "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
}

const FONT_CSS = [400, 700].flatMap((w) => ["normal", "italic"].map((s) => {
  const file = path.join(ROOT, "fonts", "arimo-latin-" + w + "-" + s + ".woff2");
  return '@font-face{font-family:Arimo;font-weight:' + w + ";font-style:" + s
    + ";src:url(" + b64File(file, "font/woff2") + ") format('woff2')}";
})).join("") + '@font-face{font-family:Kalam;src:url(' + b64File(path.join(ROOT, "fonts", "kalam-latin-400-normal.woff2"), "font/woff2") + ") format('woff2')}";

const RAC_DARK = b64File(path.join(ROOT, "images", "rac-logo-on-dark.png"), "image/png");

const esc = (s) => cleanCopy(s)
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
  const n = ICONS[name] ? name : "check";
  const s = size || 20;
  const w = weight || 2;
  const body = ICONS[n] || '<path d="M20 6 9 17l-5-5"/>';
  return '<svg class="ic" width="' + s + '" height="' + s
    + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w
    + '" stroke-linecap="round" stroke-linejoin="round">' + body + "</svg>";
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

function bl(items) {
  return '<ul class="bl">' + items.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>";
}

function chunks(xs, size) {
  const out = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out.length ? out : [[]];
}

function themeCss(brand) {
  const deep = brand.navy || "#1b2a3b";
  const acc = brand.blue || brand.brandColor || "#1F6FB2";
  const txt = brand.textAccent || acc;
  const th = {
    deep,
    deeper: mix(deep, "#000000", 0.42),
    acc,
    accT: legible(txt, "#f5f3ef"),
    accD: legible(acc, deep),
    onAcc: contrast("#ffffff", acc) >= 3.6 ? "#ffffff" : mix(deep, "#000000", 0.72),
  };
  return FONT_CSS + ":root{" + Object.keys(th).map((k) => "--" + k + ":" + th[k] + ";").join("") + "}" + STYLE;
}

function logoTag(src, height) {
  if (!src) return "";
  return '<img src="' + escAttr(src) + '" style="height:' + height + 'px">';
}

function wordmark(name, color) {
  return '<div style="font-weight:700;font-size:28px;letter-spacing:-.02em;color:' + (color || "#14181d") + '">' + esc(name) + "</div>";
}

function footLine(seat, kind) {
  const rac = seat.rac ? " · Powered by Ready Aim Climb" : " · Powered by Trueseat";
  return kind + rac;
}

function footer(seat, kind, i, n) {
  return "<footer><b>" + esc(seat.company) + "</b><span>" + esc(footLine(seat, kind))
    + "</span><b>" + String(i).padStart(2, "0") + " / " + String(n).padStart(2, "0") + "</b></footer>";
}

function poweredCover(seat) {
  if (!seat.rac) return '<span class="pw">Powered by Trueseat</span>';
  return '<span class="pw">Powered by<img src="' + RAC_DARK + '"></span>';
}

function piChart(seat, markPerson) {
  if (!seat.hasPi) return "";
  const ticks = [3.1, 18.8, 34.4, 50, 65.6, 81.2, 96.9].map((p) => '<u style="left:' + p + '%"></u>').join("");
  const rows = ["A", "B", "C", "D"].map((id) => {
    const range = seat.pi.factors[id];
    const left = sigmaPct(range.low);
    const width = Math.max(4, sigmaPct(range.high) - left);
    const meta = PI_META[id];
    return "<div><b class=\"dl\">" + id + "</b><span class=\"lo\">" + esc(meta.low)
      + '</span><span class="br">' + ticks + '<i class="rg" style="left:' + left.toFixed(1)
      + "%;width:" + width.toFixed(1) + '%"></i>'
      + (markPerson ? '<i class="dt" style="left:50%"></i>' : "")
      + '</span><span class="hi">' + esc(meta.high) + "</span></div>";
  }).join("");
  const axis = '<div class="ax"><b></b><span></span><span class="br">'
    + '<em style="left:3.1%">-3</em><em style="left:18.8%">-2</em><em style="left:34.4%">-1</em>'
    + '<em style="left:50.0%">0</em><em style="left:65.6%">+1</em><em style="left:81.2%">+2</em>'
    + '<em style="left:96.9%">+3</em></span><span></span></div>';
  return '<div class="pic' + (markPerson ? " rm" : "") + '">' + rows + axis + "</div>";
}

function qcard(id, q) {
  const tag = q.gate ? '<span class="tag">Must-have</span>' : "";
  return '<div class="qc"><div class="qt"><span class="id">' + esc(id) + "</span><div><div class=\"ml\">"
    + esc(q.proves) + tag + '</div><b class="q">"' + esc(q.q) + '"</b><p><b>Probe:</b> "'
    + esc(q.probe) + '"</p></div></div><div class="an3"><div class="s"><b>Strong</b><p>'
    + esc(q.strong) + '</p></div><div class="m"><b>Mixed</b><p>' + esc(q.mixed)
    + '</p></div><div class="c"><b>Concern</b><p>' + esc(q.concern) + "</p></div></div></div>";
}

function vcard(id, v) {
  const qs = v.questions.map((q) => "<div><b class=\"q\">\"" + esc(q.q) + '"</b><p><b class="y">Listen for</b> '
    + esc(q.listen) + '</p><p><b class="n">Watch for</b> ' + esc(q.watch) + "</p></div>").join("");
  return '<div class="qc"><div class="qt vt"><span class="id">' + esc(id) + '</span><div class="ml">'
    + esc(v.name) + '<span class="lz">Lens: "' + esc(v.lens) + '"</span></div></div><div class="vq">'
    + qs + '</div><div class="an3"><div class="s"><b>Strong</b><p>' + esc(v.strong)
    + '</p></div><div class="m"><b>Mixed</b><p>' + esc(v.mixed)
    + '</p></div><div class="c"><b>Concern</b><p>' + esc(v.concern) + "</p></div></div></div>";
}

function wrapDoc(title, css, body) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title)
    + "</title><style>" + css + "</style></head><body>" + body + "</body></html>";
}

function page(inner, tone, foot) {
  return '<section class="page ' + (tone || "cream") + '"><div class="in">' + inner + "</div>" + (foot || "") + "</section>";
}

function buildGuidePages(seat) {
  const pages = [];
  const toc = [];
  const add = (body, tone, sec, foot) => {
    pages.push({ body, tone: tone || "cream", foot: foot !== false });
    if (sec) toc.push([sec[0], sec[1], pages.length]);
  };

  const logo = seat.brand.logo || seat.brand.logoDark || "";
  const coverLogo = logo ? logoTag(logo, 150) : wordmark(seat.company, "#14181d");
  const titleSize = seat.coverLines.join("").length > 22 ? "long" : "";
  const piCover = seat.hasPi
    ? '<div class="cvpi"><div class="ml">Predictive Index, built in</div><div>'
      + "<span><b>Job Target</b>How the seat needs someone to work</span>"
      + "<span><b>Watch-outs</b>Where a gap may show up</span>"
      + "<span><b>Fit questions</b>What to ask, with no mark</span>"
      + "<span><b>90-day coaching</b>How to coach what you heard</span></div></div>"
    : "";

  add('<div class="cv-top">' + coverLogo + '</div><i class="cv-bar"></i><div class="cv">' + ridge() + rings()
    + '<div class="cv-in"><div class="eb d">Seat hiring guide</div><h1 class="' + titleSize + '">'
    + seat.coverLines.map(esc).join("<br>") + '</h1><i class="rule w"></i>'
    + '<p class="cv-sub">How we write the ad, run the interview, and talk through the evidence.</p>'
    + piCover + '</div><div class="cv-ft"><span>' + esc(seat.company)
    + "<br><small>Internal hiring document</small></span>" + poweredCover(seat) + "</div></div>", "raw", null, false);

  add("@@START@@");

  add(head("01 · The seat", "Start with the seat, not the person.", "Every line of the ad, every question, and every mark in this guide traces back to this page.")
    + '<div class="goal"><div><span class="big">' + esc(seat.goal) + "</span><small>" + esc(seat.goalLabel)
    + '</small></div><div><div class="ml">Why this seat exists</div><p>' + esc(seat.purpose) + "</p></div></div>"
    + '<div class="lab">' + esc(seat.boardLabel) + '</div><div class="bd" style="grid-template-columns:repeat('
    + seat.board.length + ',1fr)">' + seat.board.map((row) => "<div><b>" + esc(row[0]) + "</b><span>" + esc(row[1]) + "</span></div>").join("")
    + '</div><div class="lab">' + esc(seat.leversLabel) + '</div><div class="g3">'
    + seat.levers.map((row) => '<div class="card top"><h3>' + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div>").join("")
    + '</div><div class="g2 grow"><div class="card"><div class="ml">Never in this seat</div>' + bl(seat.never)
    + '</div><div class="card"><div class="ml">Who thrives here</div>' + bl(seat.fit) + "</div></div>"
    + '<div class="call">' + esc(seat.reality) + "</div>", "cream", ["01", "The seat"]);

  if (seat.hasPi) {
    add(head("01 · The seat", "The target for this seat.", "The Predictive Index Job Target describes how this seat needs someone to work. The shaded band is the range. Nobody gets hired or turned away on it.")
      + '<div class="card">' + piChart(seat, false) + "</div>"
      + (seat.pi.summary ? '<p class="fine">' + esc(seat.pi.summary) + "</p>" : '<p class="fine">This band comes from the Job Target set for this seat.</p>')
      + '<div class="lab">What it means in this seat</div><div class="tbl d4 grow">'
      + ["A", "B", "C", "D"].map((id) => {
        const range = seat.pi.factors[id];
        const meta = PI_META[id];
        return '<div class="r"><b class="no">' + id + "</b><b>" + esc(meta.name) + "</b><p>Target range "
          + range.low + " to " + range.high + ". " + esc(meta.low) + " on one side, " + esc(meta.high) + " on the other.</p></div>";
      }).join("") + "</div>"
      + '<div class="lab">Where the target and the seat pull apart</div><div class="g2">'
      + seat.piRows.slice(0, 2).map((row) => '<div class="card"><h3>' + esc(row.gap) + "</h3><p>" + esc(row.watch) + " " + esc(row.coach) + "</p></div>").join("")
      + "</div>", "cream");

    add(head("01 · The seat", "What to watch for, and how to coach it.", "When someone lands outside the Job Target, certain work habits may show up. These notes are for coaching, never a verdict.")
      + '<div class="rk grow"><div class="hd"><span></span><span>If they are</span><span>What to watch for</span><span>How to coach it</span><span>Number to watch</span></div>'
      + seat.piRows.map((row, i) => "<div><b class=\"no\">" + row.id + "</b><b>" + esc(row.gap) + "</b><p>" + esc(row.watch)
        + "</p><p>" + esc(row.coach) + "</p><span>" + esc((seat.board[i] && seat.board[i][1]) || seat.board[0][1]) + "</span></div>").join("")
      + '</div><div class="call"><b>May, not will.</b> Plenty of people outside the range do this job well, because they built a habit for it. The interview finds out who has.</div>', "cream");
  }

  const steps = [
    ["Look inside first", "Is someone on the team ready for this seat? Check the bench before you post.", "Both", "Day 0"],
    ["Post the ad", "Section 03. Every blank filled, pay range included.", seat.roleLead, "Day 1"],
    ["Read the one-question answer", "Before the resume. Advance, Maybe, or Pass.", seat.roleLead, "Daily"],
  ];
  if (seat.hasPi) steps.push(["Predictive Index", "Compare the profile to the Job Target. It shapes questions. It never decides.", seat.roleLead, "Day 5"]);
  steps.push(
    ["Phone screen", "Fifteen minutes. The same questions for everyone.", seat.roleLead, "Day 7"],
    ["Interview and work sample", "One visit, both of you in the room.", "Both", "Day 10"],
    ["Debrief and four gates", "Mark alone first. Then talk together, the same day.", "Both", "Day 10"],
    ["Two references, then the offer", seat.roleLead + " calls the references. " + seat.valuesLead + " calls with the offer.", "Both", "Day 13"],
  );
  add(head("02 · The path", steps.length + " steps. Same order. Every candidate.", "The days are a target from posting to offer. Book the interview slots before the ad goes live.")
    + '<div class="path grow"><div class="hd"><span></span><span>Step</span><span>What happens</span><span>Who owns it</span><span>Target</span></div>'
    + steps.map((row, i) => '<div><b class="no">' + (i + 1) + '</b><b class="t">' + esc(row[0]) + "</b><p>" + esc(row[1])
      + "</p><span>" + esc(row[2]) + "</span><span><b>" + esc(row[3]) + "</b></span></div>").join("")
    + '</div><div class="g2"><div class="card top"><div class="ml">' + esc(seat.roleLead) + " owns the process</div>"
    + bl(["Posts the ad and answers every applicant", "Runs the phone screen and the reference calls", "Asks the role questions and runs the work sample"])
    + '</div><div class="card top"><div class="ml">' + esc(seat.valuesLead) + " owns the standard</div>"
    + bl(["Asks the values questions", "Marks alone, and speaks last in the debrief", "Leads the offer conversation"])
    + "</div></div>", "cream", ["02", "The path, posting to offer"]);

  add(head("02 · The path", "A good conversation is not evidence.", "Most small companies hire the person they liked best. Liking someone tells you very little about how they will do the work.")
    + '<div class="lab">How well each method tracks job performance</div><div class="card"><div class="bars">'
    + '<div class="hi"><b>Structured interview<small>Same questions, marked the same way</small></b><span><i style="width:93%">.42</i></span></div>'
    + '<div class="hi"><b>Work sample<small>Watch them do a piece of the job</small></b><span><i style="width:73%">.33</i></span></div>'
    + '<div class="lo"><b>Unstructured interview<small>"So, tell me about yourself"</small></b><span><i style="width:42%">.19</i></span></div>'
    + '</div></div><p class="fine">On this scale 0 is a guess and 1 is a perfect match. Nothing gets close to 1, which is why we stack methods. Source: Sackett, Zhang, Berry and Lievens, Journal of Applied Psychology, 2022.</p>'
    + "<blockquote>Structure only works when you keep to it.</blockquote>"
    + '<div class="lab">Four habits that protect the evidence</div><div class="g2 grow">'
    + [["Ask it as written", "Change the words and you change what you are measuring."],
      ["Ask what they did", 'Never what they would do. If you hear "I usually," say "Tell me about one specific time."'],
      ["Write what they said", '"Called the customer back that night" is evidence. "Seemed sharp" is a feeling.'],
      ["Mark alone first", "Finish your sheet, then talk."]].map((row, i) => '<div class="card"><b class="no">' + (i + 1) + "</b><h3>" + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div>").join("")
    + "</div>", "cream");

  const ad = seat.ad;
  add('<header class="ph sm adh"><div class="eb">03 · The ad</div><h2>The ad, ready to post.</h2><i class="rule"></i></header><div class="adp"><h3>'
    + esc(ad.headline) + "</h3>" + ad.sections.map((s, i) => {
      const h = s.h ? "<h4>" + esc(s.h) + "</h4>" : "";
      const p = (s.p || []).map((x) => "<p>" + esc(x) + "</p>").join("");
      const b = (s.b && s.b.length) ? "<ul>" + s.b.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "";
      return '<section><span class="pin">' + (i + 1) + "</span>" + h + p + b + "</section>";
    }).join("") + '</div><p class="fine">Fill every highlighted blank first. Check pay and posting rules with YourHRCoach before you post.</p>', "cream", ["03", "The ad"]);

  add(head("03 · The ad", "Every section has a job.", "Change the words if you need to. Keep the job.")
    + '<div class="why grow"><div class="hd"><span></span><span>Section</span><span>Why it is there</span><span>If you edit it</span></div>'
    + ad.sections.map((s, i) => '<div><span class="pin">' + (i + 1) + "</span><b>" + esc(s.n || ("Section " + (i + 1)))
      + "</b><p>" + esc(s.why || "It does a job in the ad.") + "</p><p>" + esc(s.keep || "Keep that job.") + "</p></div>").join("")
    + '</div><div class="lab">Before you post</div><div class="ck">'
    + [["Pay range and details still correct", seat.roleLead], ["Application asks the one question", seat.roleLead],
      ["One person answers every applicant in 2 business days", seat.roleLead],
      ["Hiring rules checked at YourHRCoach", "Both"]].map((row) => "<div><i></i><span>" + esc(row[0]) + "</span><b>" + esc(row[1]) + "</b></div>").join("")
    + "</div>", "cream");

  add(head("04 · The screen", "Read the answer before the resume.", "The resume tells you where they have been. The answer tells you how they think, and whether they follow directions.")
    + '<div class="call dkc"><div class="ml">The question in the ad</div>"' + esc(seat.screenQuestion) + '"</div>'
    + '<div class="gr3"><div class="gq"><em class="gS">Advance</em><p>A specific story, what they did, and what it would have cost.</p><p>"I found the miss, named it, and fixed the cause."</p></div>'
    + '<div class="gq"><em class="gM">Maybe</em><p>A real story, but vague about what they saw or did.</p><p>"We had a problem once and got it fixed."</p></div>'
    + '<div class="gq"><em class="gC">Pass</em><p>Skipped the question, or made a general claim.</p><p>"I am very detail oriented."</p></div></div>'
    + '<p class="fine">The answers in italics are examples, so both of you read against the same picture.</p>'
    + '<div class="lab">What to send back, within two business days</div><div class="g3 grow">'
    + '<div class="card top"><h3>Advance</h3><p>"Thanks for the story about [detail]. I would like 15 minutes by phone."</p></div>'
    + '<div class="card top"><h3>Maybe</h3><p>"Thanks for applying. Before we talk, tell me one more thing: what did you personally do to fix it?"</p></div>'
    + '<div class="card top"><h3>Pass</h3><p>"Thank you for applying to ' + esc(seat.short) + '. We are moving ahead with candidates whose experience is closer to this seat."</p></div></div>', "cream", ["04", "The screen"]);

  add(head("04 · The screen", "Five questions. Fifteen minutes.", "You are listening for specifics, and whether the basics work.")
    + '<div class="ql2 tight grow">' + seat.phone.map((row, i) => '<div class="qc"><div class="qt"><span class="id">' + (i + 1)
      + '</span><div><div class="ml">' + esc(row[0]) + '</div><b class="q">"' + esc(row[1]) + '"</b></div></div>'
      + '<div class="an3" style="grid-template-columns:1fr 1fr"><div class="s"><b>Good sign</b><p>' + esc(row[2])
      + '</p></div><div class="c"><b>Warning</b><p>' + esc(row[3]) + "</p></div></div></div>").join("")
    + '</div><div class="lab">Book it: basics are a yes, one other warning at most</div><div class="ear">'
    + [["Answers", "On time, ready to talk", "Missed, no callback"], ["Specifics", "Names, numbers, parts", "Stuff like that"],
      ["Clarity", "Short, organized answers", "Rambles"], ["Listening", "Answers what was asked", "Talks over you"]]
      .map((row) => '<div class="card"><h3>' + esc(row[0]) + '</h3><p><span class="y">Yes:</span> ' + esc(row[1])
        + '</p><p><span class="n">No:</span> ' + esc(row[2]) + "</p></div>").join("")
    + "</div>", "cream");

  if (seat.hasPi) {
    add(head("04 · The screen", "Lay the Job Target next to the profile.", "Do this after the assessment comes back and before the interview. It takes about ten minutes, on the job fit sheet in the kit.")
      + '<div class="fv"><div><b class="no">1</b><h3>Mark the person</h3><p>Put an X on each of the four lines, from their report.</p></div>'
      + '<div><b class="no">2</b><h3>Find the gaps</h3><p>An X outside the shaded range is a gap to ask about.</p></div>'
      + '<div><b class="no">3</b><h3>Pick two</h3><p>Take the two biggest gaps that have a question.</p></div>'
      + '<div><b class="no">4</b><h3>Ask, then coach</h3><p>Ask both in the interview. Carry the answers to day one.</p></div></div>'
      + '<div class="lab">How to read it</div><div class="tbl d2 grow">'
      + '<div class="r"><b>Inside the range</b><p>Note it. Still ask two questions if every drive sits inside.</p></div>'
      + '<div class="r"><b>Outside, with a question</b><p>A gap. The fit questions say what to watch for and what to ask.</p></div>'
      + '<div class="r"><b>Outside, with no question</b><p>More of what the seat already asks for. Note it and move on.</p></div>'
      + '<div class="r"><b>No gaps at all</b><p>Still ask two, on the drives closest to the edge of the range.</p></div></div>'
      + '<div class="lab">What it can and cannot do</div><div class="cmp"><div class="card yes"><h3>Use it to</h3>'
      + bl(["Pick two better questions", "Plan how you will coach from day one", "Keep the same process for every candidate"])
      + '</div><div class="card no3"><h3>Never use it to</h3>'
      + bl(["Turn someone away because of a gap", "Skip a step because someone matches", "Test some candidates and not others"])
      + '</div></div><div class="call"><b>A gap is a question, not an answer.</b> It says where to look. The story they tell you is the evidence.</div>', "cream");
  }

  add(head("05 · The interview", "Same questions. No improvising.", "Both of you in the room, each with your own sheets from the interview kit.")
    + '<div class="run"><div><em>5 min</em><b>Open</b><span>Explain the format</span></div>'
    + '<div class="k"><em>' + (5 * seat.questions.length) + ' min</em><b>Role questions</b><span>' + esc(seat.roleLead) + ", Q1 to Q" + seat.questions.length + "</span></div>"
    + '<div class="k"><em>' + (7 * Math.max(seat.values.length, 1)) + ' min</em><b>Values questions</b><span>' + esc(seat.valuesLead) + "</span></div>"
    + '<div class="k"><em>' + esc(seat.work.minutes) + ' min</em><b>Work sample</b><span>Brief, run, mark</span></div>'
    + '<div><em>10 min</em><b>Their questions</b><span>Now sell the seat</span></div>'
    + '<div><em>3 min</em><b>Close</b><span>Say when they will hear</span></div></div>'
    + '<div class="call dkc"><div class="ml">Read this to open</div>"We ask everyone the same questions, and we take a lot of notes, so do not mind us looking down. We want real stories, not perfect ones."</div>'
    + '<div class="lab">When an answer feels thin, probe in this order</div><div class="g3">'
    + [["Situation", "What was going on?"], ["Action", "What did you do, step by step?"], ["Result", "What happened, and what would the customer say?"]].map((row, i) => '<div class="card top"><b class="no">' + (i + 1) + '</b><h3>' + esc(row[0]) + '</h3><p>"' + esc(row[1]) + '"</p></div>').join("")
    + '</div><div class="lab">Three marks. The same ones for every question.</div><div class="mk">'
    + '<div class="ex">' + icon("check", 22, 2.6) + "<div><b>Strong</b><small>Specific, recent, and clearly theirs</small></div></div>"
    + '<div class="me">' + icon("minus", 22, 2.6) + "<div><b>Mixed</b><small>Vague, old, or shared credit</small></div></div>"
    + '<div class="con">' + icon("x", 22, 2.6) + "<div><b>Concern</b><small>No example after you probe, or a red flag</small></div></div></div>"
    + '<div class="g2 grow"><div class="card"><h3>No experience in this field? Fine.</h3><p>A story from another job counts. You are marking the behavior.</p></div>'
    + '<div class="card"><h3>Must-have means talk it through</h3><p>A Concern on a must-have is a discussion the two of you write down before you go further.</p></div></div>', "cream", ["05", "The interview"]);

  chunks(seat.questions.map((q, i) => ["Q" + (i + 1), q]), 3).forEach((ch, k) => {
    add(head("05 · The interview", k === 0 ? "Role questions: " + seat.roleLead : "Role questions, continued")
      + '<div class="ql2 grow big5">' + ch.map((pair) => qcard(pair[0], pair[1])).join("") + "</div>", "cream");
  });

  if (seat.values.length) {
    chunks(seat.values.map((v, i) => ["V" + (i + 1), v]), 2).forEach((ch, k) => {
      add(head("05 · The interview", k === 0 ? "Values questions: " + seat.valuesLead : "Values questions, continued",
        k === 0 ? "Ask the questions, then give one Strong, Mixed, or Concern mark." : "")
        + '<div class="ql2 grow">' + ch.map((pair) => vcard(pair[0], pair[1])).join("") + "</div>", "cream");
    });
  }

  if (seat.hasPi) {
    chunks(seat.piRows, 3).forEach((ch, k) => {
      add(head("05 · The interview", k === 0 ? "Fit questions: " + seat.roleLead : "Fit questions, continued",
        k === 0 ? "Ask the two that match this person's gaps. They get no mark. They sharpen the reference call and the coaching plan." : "")
        + '<div class="ql2 grow">' + ch.map((row) => '<div class="qc"><div class="qt vt"><span class="id">' + row.id
          + '</span><div class="ml">' + esc(row.gap) + '<span class="lz">' + esc(row.name) + '</span></div></div><div class="vq gp"><div>'
          + '<div class="ml">Ask</div><b class="q">"' + esc(row.question) + '"</b><p><b class="y">Listen for</b> ' + esc(row.listen)
          + '</p><p><b class="n">Watch for</b> ' + esc(row.concern) + '</p></div><div><div class="ml">What to watch for / how to coach it</div>'
          + '<p class="is"><b>' + esc(row.watch) + "</b> " + esc(row.coach) + "</p></div></div></div>").join("")
        + "</div>" + (k === chunks(seat.piRows, 3).length - 1
          ? '<div class="call"><b>Keep the sheet quiet.</b> Hold the job fit sheet until both of you have marked. If a fit answer changes a mark, change it and write the quote.</div>'
          : ""), "cream");
    });
  }

  add(head("05 · The interview", /^work sample$/i.test(seat.work.title) ? "The work sample" : "The work sample: " + seat.work.title.replace(/^the /i, ""), seat.work.why)
    + '<div class="call wtell"><b>Say this first.</b> ' + esc(seat.work.tell) + "</div>"
    + '<div class="brief"><div class="ml">Hand them this card</div>' + bl(seat.work.facts) + "</div>"
    + '<div class="cl">' + seat.work.caller.map((row) => "<div><b>" + esc(row[0]) + "</b><p>" + esc(row[1]) + "</p></div>").join("") + "</div>"
    + '<div class="ws grow"><div class="hd"><span>What you are marking</span><span>Strong</span><span>Concern</span></div>'
    + seat.work.lines.map((line) => "<div><b>" + esc(line.look) + (line.gate ? ' <span class="tag">Must-have</span>' : "")
      + '</b><p class="s">' + esc(line.strong) + '</p><p class="c">' + esc(line.concern) + "</p></div>").join("")
    + '</div><p class="fine">Anything in between is Mixed. Same card and same script for every candidate.</p>', "cream");

  add(head("06 · The decision", "Mark alone. Then talk through four gates.", "These gates are discussion prompts. Write what you heard. The two of you decide. Nothing on this page computes a result.")
    + '<div class="gates grow">'
    + [["Values", "What did the values marks show? Write the quote that matters.", "Discuss and write"],
      ["Must-haves", "What did the must-have questions and the work sample show?", "Discuss and write"],
      ["Evidence", "Where were the marks Mixed or Concern? What story sits under each one?", "Discuss and write"],
      ["Work sample", "What did you see them do, line by line?", "Discuss and write"],
      ["After the four talks", "If you still need a reference, call. Then write the next step together.", "Write the next step"]].map((row, i) =>
      '<div class="gt4' + (i === 4 ? " go" : "") + '"><b class="no">' + (i < 4 ? (i + 1) : icon("check", 30, 3))
      + "</b><div><h3>" + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div><span>" + esc(row[2]) + "</span></div>").join("")
    + '</div><div class="lab">The debrief: twenty minutes, same day</div><div class="fv">'
    + [["Finish your sheet", "Both of you, alone, within the hour."],
      [seat.valuesLead + " speaks last", "The heaviest opinion should not steer the others."],
      ["Quote, do not describe", "If you cannot say what they said, it does not count."],
      ["Split? Write both quotes", "Then let the reference call add a story."]].map((row, i) =>
      '<div><b class="no">' + (i + 1) + "</b><h3>" + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div>").join("")
    + '</div><div class="call"><b>Compare each person to the seat, never to each other.</b> If nobody is ready, keep the ad up.</div>', "cream", ["06", "The decision"]);

  add(head("06 · The decision", "Two reference calls that tell you something.", "Ask for two people who managed them, by phone. Ten minutes each.")
    + '<div class="rf grow"><div class="hd"><span></span><span>Ask</span><span>Listen for</span></div>'
    + seat.references.map((row, i) => '<div><b class="no">' + (i + 1) + '</b><b class="q">"' + esc(row[0]) + '"</b><p>' + esc(row[1]) + "</p></div>").join("")
    + '</div><div class="g3">'
    + [["A story that matches", "A specific story that shows the behavior."],
      ["No story yet", "Polite, but no story. Write it as a coaching focus."],
      ["A different story", "The reference adds something new. Go back to the marks."]].map((row) =>
      '<div class="card top"><h3>' + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div>").join("")
    + "</div><p class=\"fine\">Question 5 is the place to ask about a mark you wrote down"
    + (seat.hasPi ? ", including a Predictive Index watch-out you noted" : "")
    + ".</p>", "cream");

  add(head("06 · The decision", "Ask about the job. Never about their life.", "Hiring rules change by place. Use YourHRCoach for the current guidance, then have your HR advisor review it.")
    + '<div class="call dkc"><div class="ml">Hiring law guidance</div>Open <b>YourHRCoach</b> at https://yourhrcoach.ai/ before you post, before you ask pay questions, and before you keep or toss interview sheets. This page is a working reminder, not legal advice.</div>'
    + '<div class="cmp grow"><div class="card no3"><h3>Never ask about</h3>'
    + bl(["Age, birth year, or graduation dates", "Marriage, kids, pregnancy, or childcare", "Religion, race, ethnicity, or where they are from", "Health, disability, or medications"])
    + '</div><div class="card yes"><h3>Ask this instead, of everyone</h3>'
    + bl(['"Can you work the posted schedule?"', '"Are you legally authorized to work in the U.S.?"', '"Can you do the core parts of this job, with or without accommodation?"', '"What do you need to earn to take this seat?"'])
    + '</div></div><div class="call"><b>"Not a culture fit" is never a reason.</b> Name the value and the evidence. If you cannot write it that way, look again.</div>'
    + '<p class="fine">Confirm pay posting, salary history, criminal history, and record keeping for your location at <a href="https://yourhrcoach.ai/">https://yourhrcoach.ai/</a>.</p>', "cream");

  add(head("07 · The first 90 days", "The interview is your first coaching plan.", "You already know where they are strong and where they need work. Use it.")
    + '<div class="lab">The offer call</div><div class="fv">'
    + [["Tell them why", "Name two things they said that stood out."], ["Walk the seat", "The goal, the weekly numbers, and the never rules."],
      ["Say the pay plainly", "Base, bonus, and benefits."], ["Set a date", "Written offer today. An answer in two days."]].map((row, i) =>
      '<div><b class="no">' + (i + 1) + "</b><h3>" + esc(row[0]) + "</h3><p>" + esc(row[1]) + "</p></div>").join("")
    + '</div><div class="lab">Ramp to the weekly numbers</div><div class="g3 grow rmp">'
    + seat.ninety.map((row) => '<div class="card top"><div class="ml">' + esc(row[0]) + "</div><h3>" + esc(row[1])
      + '</h3><p style="margin:4px 0 12px"><b>' + esc(row[2]) + "</b></p>" + bl(row[3] || []) + "</div>").join("")
    + '</div><p class="fine">The ramp is a suggestion. Set yours before the offer, and put it in writing.</p>'
    + '<div class="lab">Turn every Mixed mark into coaching</div><div class="tbl d2">'
    + [["Week 1", "Share it. Here is what we valued, and here is the one thing we want to work on with you."],
      ["Weekly", "One question about it in every 1:1. Write down what you see."
        + (seat.hasPi ? " If you noted a Predictive Index watch-out, coach that too." : "")],
      ["Day 90", "Pull the interview sheets. Did what you marked show up on the job?"]].map((row) =>
      '<div class="r"><b>' + esc(row[0]) + "</b><p>" + esc(row[1]) + "</p></div>").join("")
    + '</div><div class="call"><b>Day 90 grades the process, too.</b> If a Strong mark did not show up, fix the question. If a Mixed mark turned out fine, fix the anchor.</div>', "cream", ["07", "The first 90 days"]);

  if (seat.hasPi) {
    add(head("07 · The first 90 days", "Coach the watch-out before it costs you.", "After the offer, turn the two fit questions you asked into weekly 1:1 prompts. This page is a blank coaching plan, not a forecast.")
      + '<div class="p90 grow"><div class="hd"><span>When</span><span>Watch-out 1</span><span>Watch-out 2</span></div>'
      + [["Week 1", "Name the watch-out in plain words. Agree one habit.", "Name the second watch-out. Agree one habit."],
        ["Weeks 2 to 4", "Ask about the habit in the weekly 1:1.", "Ask about the second habit in the same 1:1."],
        ["Days 31 to 60", "Write what you saw, not how it felt.", "Write what you saw on the second watch-out."],
        ["Days 61 to 90", "Keep, change, or drop the coaching move.", "Keep, change, or drop the second move."],
        ["What to watch", "The weekly number tied to this seat.", "The second weekly number, if you have one."]].map((row) =>
        "<div><b>" + esc(row[0]) + "</b><p>" + esc(row[1]) + "</p><p>" + esc(row[2]) + "</p></div>").join("")
      + '</div><div class="call"><b>At day 90, ask one question: did the habit we coached show up?</b> If it did, keep it. If it did not, change the coaching move with them.</div>', "cream");
  }

  const closeLogo = logo ? '<span class="plate">' + logoTag(logo, 76) + "</span>" : "<span>" + esc(seat.company) + "</span>";
  add(ridge(400) + rings() + '<div class="dk end"><div class="eb d">' + esc(seat.company)
    + '</div><h2 class="big">Seat the<br>right person.</h2><i class="rule w"></i>'
    + '<p class="lead">This guide is built from the seat, the weekly numbers, and the values. Stuck on a mark or a debrief? Talk it through with the people who own the seat.</p>'
    + (seat.rac ? '<div><a class="btn" href="https://yourhrcoach.ai/">Open YourHRCoach</a></div>' : "")
    + '<div class="sp"></div><div class="cv-ft">' + closeLogo + poweredCover(seat) + "</div></div>", "navy", null, false);

  const start = head("Start here", "One seat. One standard. Two people.",
    "This guide takes the " + seat.seatTitle + " seat from job ad to day 90. " + seat.roleLead + " and " + seat.valuesLead + " run it together.")
    + '<div class="lab">What you have</div><div class="qs" style="grid-template-columns:repeat(3,1fr)">'
    + '<div class="card top"><h3>This guide</h3><p>Read it once, together, before you post.</p></div>'
    + '<div class="card top"><h3>The interview kit</h3><p>Print two sets per candidate. It is everything you write on.</p></div>'
    + '<div class="card top"><h3>The job ad</h3><p>Fill the blanks, copy, and post.</p></div></div>'
    + '<div class="lab">Inside</div><div class="toc grow">'
    + toc.map((row) => "<div><b>" + esc(row[0]) + '</b><a href="#p' + row[2] + '">' + esc(row[1]) + "</a><i></i><em>" + row[2] + "</em></div>").join("")
    + "</div>"
    + (seat.hasPi
      ? '<div class="lab">Follow Predictive Index through the guide</div><div class="pit">'
        + "<div><em>Seat</em><b>Set the target</b><p>How this seat needs someone to work.</p></div>"
        + "<div><em>Seat</em><b>Watch-outs</b><p>What to watch for, and how to coach it.</p></div>"
        + "<div><em>Screen</em><b>Find the gaps</b><p>Compare the profile to the target.</p></div>"
        + "<div><em>Interview</em><b>Ask about them</b><p>Two questions, picked by the gaps.</p></div>"
        + "<div><em>90 days</em><b>Coach them</b><p>Weekly 1:1 prompts from what you heard.</p></div></div>"
      : "")
    + '<div class="call"><b>The one rule:</b> we ask what they did, never what they would do. Then we write down what they said, not how it made us feel.</div>';
  pages[1] = { body: start, tone: "cream", foot: true };
  return pages;
}

function kitHead(seat, title, sub) {
  const logo = seat.brand.logo || seat.brand.logoDark || "";
  return '<div class="kh"><div><h2>' + esc(title) + "</h2><small>" + esc(sub) + "</small></div>"
    + (logo ? logoTag(logo, 58) : wordmark(seat.company)) + "</div>";
}

const FL = '<div class="flds" style="grid-template-columns:1.4fr 1.2fr .7fr"><span>Candidate</span><span>Interviewer</span><span>Date</span></div>';
const BX = '<span class="bx"><span><i></i>Strong</span><span><i></i>Mixed</span><span><i></i>Concern</span></span>';
const SM = '<span class="sm"><i>S</i><i>M</i><i>C</i></span>';

function buildKitPages(seat) {
  const kit = [];
  kit.push(kitHead(seat, "Phone screen", seat.seatTitle + " · " + seat.roleLead + " · 15 minutes") + FL
    + '<div class="kq2 ph1 grow">' + seat.phone.map((row, i) => '<div class="kc"><div class="qt"><span class="id">' + (i + 1)
      + '</span><div><b class="q">"' + esc(row[1]) + '"</b><p>Warning: ' + esc(row[3])
      + '</p></div><span class="bx v"><span><i></i>Good</span><span><i></i>Warning</span></span></div><div class="nt"></div></div>').join("")
    + '</div><div class="vc">'
    + ["Answers", "Specifics", "Clarity", "Listening"].map((name) => "<div><b>" + name + '</b><span class="bx"><span><i></i>Yes</span><span><i></i>No</span></span></div>').join("")
    + '</div><div class="gck"><div><span><b>Book the interview?</b> Write the reason. Basics a yes, one other warning at most.</span><span class="bx"><span><i></i>Yes</span><span><i></i>No</span></span></div></div>');

  if (seat.hasPi) {
    kit.push(kitHead(seat, "Predictive Index job fit", seat.seatTitle + " · " + seat.roleLead + " · before the interview") + FL
      + '<div class="kc" style="flex:none;padding:12px 16px 8px"><div class="ml">Shaded is the Job Target. Put an X where this person lands.</div>'
      + piChart(seat, true) + "</div>"
      + '<div class="fq"><div class="hd"><span></span><span>If the X is</span><span>What to watch for</span><span>Ask this</span><span>Pick 2</span></div>'
      + seat.piRows.map((row) => '<div><b class="id">' + row.id + "</b><span>" + esc(row.gap) + "</span><span>" + esc(row.watch)
        + '</span><b>"' + esc(row.question) + '"</b><i></i></div>').join("")
      + '</div><div class="kq2 two grow"><div class="kc"><div class="mr"><b>Fit question 1: what they said</b></div><div class="nt"></div>'
      + '<div class="flds" style="grid-template-columns:1fr"><span>How to coach it in the first 90 days, if hired</span></div></div>'
      + '<div class="kc"><div class="mr"><b>Fit question 2: what they said</b></div><div class="nt"></div>'
      + '<div class="flds" style="grid-template-columns:1fr"><span>How to coach it in the first 90 days, if hired</span></div></div></div>'
      + '<div class="gck"><div style="grid-template-columns:1fr"><span><b>No mark on this sheet.</b> Hold it until both of you have finished marking the interview.</span></div></div>');
  }

  chunks(seat.questions.map((q, i) => ["Q" + (i + 1), q]), 3).forEach((ch, k, all) => {
    kit.push(kitHead(seat, "Role questions" + (all.length > 1 ? " (" + (k + 1) + " of " + all.length + ")" : ""),
      seat.seatTitle + " · asked by " + seat.roleLead + " · both of you mark") + FL
      + '<div class="kq2 grow">' + ch.map((pair) => {
        const q = pair[1];
        const tag = q.gate ? '<span class="tag">Must-have</span>' : "";
        return '<div class="kc"><div class="qt"><span class="id">' + esc(pair[0]) + '</span><div><div class="ml">'
          + esc(q.proves) + tag + '</div><b class="q">"' + esc(q.q) + '"</b><p><b>Probe:</b> "' + esc(q.probe)
          + '"</p></div></div><div class="an3"><div class="s"><b>Strong</b><p>' + esc(q.strong)
          + '</p></div><div class="m"><b>Mixed</b><p>' + esc(q.mixed) + '</p></div><div class="c"><b>Concern</b><p>'
          + esc(q.concern) + '</p></div></div><div class="nt"></div><div class="mr"><span>Write what they said</span>'
          + BX + "</div></div>";
      }).join("") + "</div>");
  });

  if (seat.values.length) {
    chunks(seat.values.map((v, i) => ["V" + (i + 1), v]), 2).forEach((ch, k, all) => {
      kit.push(kitHead(seat, "Values questions" + (all.length > 1 ? " (" + (k + 1) + " of " + all.length + ")" : ""),
        seat.seatTitle + " · asked by " + seat.valuesLead + " · both of you mark") + FL
        + '<div class="kq2 grow">' + ch.map((pair) => {
          const v = pair[1];
          return '<div class="kc"><div class="qt vt"><span class="id">' + pair[0] + '</span><div class="ml">' + esc(v.name)
            + '</div></div><div class="vq">' + v.questions.map((q) => '<div><b class="q">"' + esc(q.q) + '"</b><div class="nt"></div></div>').join("")
            + '</div><div class="mr"><span>One mark for the value</span>' + BX + "</div></div>";
        }).join("") + "</div>");
    });
  }

  kit.push('<div class="cardbig"><div><div class="eb">Candidate card · ' + esc(seat.work.title) + '</div><h2 style="margin:14px 0 20px">You work at<br>'
    + esc(seat.short) + ' today.</h2><i class="rule"></i></div><p class="lead">' + esc(seat.work.card_lead) + "</p>"
    + bl(seat.work.facts) + '<p class="lead"><b>There is no trick.</b> Treat it like a real one.</p><div class="cn"><div class="ml">Space for your notes</div><div class="nt"></div></div></div>');

  kit.push(kitHead(seat, "Work sample", seat.work.title + " · " + seat.work.minutes + " minutes · both of you mark") + FL
    + '<div class="cl">' + seat.work.caller.map((row) => "<div><b>" + esc(row[0]) + "</b><p>" + esc(row[1]) + "</p></div>").join("") + "</div>"
    + '<div class="ks k1 grow"><div class="hd"><span>What you are marking</span><span>Strong</span><span>Concern</span><span>Mark and what they said</span></div>'
    + seat.work.lines.map((line) => "<div><b>" + esc(line.look) + (line.gate ? ' <span class="tag">Must-have</span>' : "")
      + "</b><p>" + esc(line.strong) + "</p><p>" + esc(line.concern) + "</p><div>" + SM
      + '<span class="wl2"></span><span class="wl2"></span></div></div>').join("")
    + '</div><div class="gck"><div><span><b>Strong lines out of six</b> Write the count. Talk it through. Do not treat the count as a verdict.</span><span class="wl2"></span></div></div>');

  kit.push(kitHead(seat, "Reference call", seat.seatTitle + " · " + seat.roleLead + " · use one per call, two per candidate")
    + '<div class="flds" style="grid-template-columns:1.2fr 1.2fr 1fr .7fr"><span>Candidate</span><span>Reference and title</span><span>Company</span><span>Date</span></div>'
    + '<div class="kq2 ph1 grow">' + seat.references.map((row, i) => '<div class="kc"><div class="qt"><span class="id">' + (i + 1)
      + '</span><div><b class="q">"' + esc(row[0]) + '"</b><p>Listen for: ' + esc(row[1]) + "</p></div></div><div class=\"nt\"></div></div>").join("")
    + '</div><div class="gck"><div style="grid-template-columns:auto auto"><span><b>What this call added</b></span><span class="bx"><span><i></i>A matching story</span><span><i></i>No story yet</span><span><i></i>A different story</span></span></div></div>');

  const areas = seat.questions.map((q, i) => ["Q" + (i + 1), q.proves, q.gate])
    .concat(seat.values.map((v, i) => ["V" + (i + 1), v.name, false]));
  kit.push(kitHead(seat, "Decision sheet", seat.seatTitle + " · one per candidate · fill it in together, after you both finish marking")
    + '<div class="flds" style="grid-template-columns:1.6fr .8fr"><span>Candidate</span><span>Date</span></div>'
    + '<div class="ks grow"><div class="hd" style="grid-template-columns:36px 1.1fr 100px 100px 1.3fr"><span></span><span>Area</span><span>'
    + esc(seat.roleLead) + "</span><span>" + esc(seat.valuesLead) + '</span><span>The quote that mattered</span></div>'
    + areas.map((row) => '<div style="grid-template-columns:36px 1.1fr 100px 100px 1.3fr"><b style="color:var(--accT)">' + esc(row[0])
      + "</b><b>" + esc(row[1]) + (row[2] ? ' <span class="tag">Must-have</span>' : "") + "</b>" + SM + SM + "<span></span></div>").join("")
    + '</div><div class="gck">'
    + [["Gate 1. Values.", "What did the value marks show? Write the quote."],
      ["Gate 2. Must-haves.", "What did the must-have questions and work sample show?"],
      ["Gate 3. Evidence.", "Where were the marks Mixed or Concern?"],
      ["Gate 4. Work sample.", "What did you see them do?"]].map((row) =>
      "<div><span><b>" + esc(row[0]) + "</b> " + esc(row[1]) + '</span><span class="wl2"></span></div>').join("")
    + '</div><div class="gck"><div style="grid-template-columns:1fr"><span><b>Discussion prompt.</b> After the four talks, what is the next step the two of you wrote down?</span></div></div>'
    + '<div class="flds" style="grid-template-columns:1fr 1fr"><span>First coaching focus, if hired</span><span>'
    + (seat.hasPi ? "PI watch-out to coach, and the 1:1 prompt" : "Weekly 1:1 prompt") + "</span></div>"
    + '<div class="flds" style="grid-template-columns:1fr 1fr"><span>' + esc(seat.roleLead) + " signature</span><span>"
    + esc(seat.valuesLead) + " signature</span></div>");

  return kit;
}

function renderPages(pages, seat, kind) {
  const n = pages.length;
  return pages.map((p, i) => {
    const foot = p.foot ? footer(seat, kind, i + 1, n) : "";
    return '<section id="p' + (i + 1) + '" class="page ' + p.tone + (kind === "Interview kit" ? " kit" : "")
      + '"><div class="in">' + p.body + "</div>" + foot + "</section>";
  }).join("");
}

function buildHiringGuideHTML(payload) {
  const seat = readSeatPayload(payload);
  const css = themeCss(seat.brand);
  const pages = buildGuidePages(seat);
  return wrapDoc(seat.seatTitle + " hiring guide · " + seat.company, css, renderPages(pages, seat, "Hiring guide"));
}

function buildInterviewKitHTML(payload) {
  const seat = readSeatPayload(payload);
  const css = themeCss(seat.brand);
  const pages = buildKitPages(seat).map((body) => ({ body, tone: "kit", foot: true }));
  return wrapDoc(seat.seatTitle + " interview kit · " + seat.company, css, renderPages(pages, seat, "Interview kit"));
}

module.exports = { buildHiringGuideHTML, buildInterviewKitHTML, readSeatPayload };
