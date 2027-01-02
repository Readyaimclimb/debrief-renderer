// One way to turn a page of HTML into a PDF, used by every document here.
//
// Chrome measures the real text before anything is printed:
//   · a page that is too full carries on to another page, between blocks, with
//     its title repeated. Type is never shrunk and nothing runs into the footer.
//   · a logo keeps its shape. White boxed around a logo is cleared, and a dark
//     logo on a dark page sits on a clean white plate.
//   · the file is named, so the viewer never says "about:blank".
const fs = require("fs");
const path = require("path");

const font = (file) => "data:font/woff2;base64," + fs.readFileSync(path.join(__dirname, "..", "fonts", file)).toString("base64");
const FONT_CSS = [400, 500, 600, 700].map((w) => `@font-face{font-family:Barlow;font-weight:${w};src:url(${font(`barlow-${w}.woff2`)}) format('woff2')}`).join("")
  + `@font-face{font-family:'Barlow Condensed';font-weight:700;src:url(${font("barlow-condensed-700.woff2")}) format('woff2')}`;

/* Runs inside Chrome. */
async function layout() {
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));

  // ── logos ──
  const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  for (const img of document.querySelectorAll("img.logo")) {
    if (!img.naturalWidth) { img.remove(); continue; }
    try {
      const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h), px = d.data;
      const white = (i) => px[i + 3] < 12 || (px[i] > 226 && px[i + 1] > 226 && px[i + 2] > 226);
      const at = (x, y) => (y * w + x) * 4;
      if ([at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].every((i) => px[i + 3] > 240 && white(i))) {
        const seen = new Uint8Array(w * h), stack = [];
        const visit = (x, y) => { const n = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || seen[n] || !white(n * 4)) return; seen[n] = 1; stack.push(n); };
        for (let x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
        for (let y = 0; y < h; y++) { visit(0, y); visit(w - 1, y); }
        while (stack.length) { const n = stack.pop(), x = n % w, y = (n - x) / w; visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1); }
        for (let n = 0; n < w * h; n++) if (seen[n]) px[n * 4 + 3] = 0;
      }
      let top = h, left = w, right = -1, bottom = -1, dark = 0, all = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = at(x, y); if (px[i + 3] < 40) continue;
        all++; if (luma(px[i], px[i + 1], px[i + 2]) < 105) dark++;
        if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
      }
      if (right < 0) continue;
      g.putImageData(d, 0, 0);
      const o = document.createElement("canvas"); o.width = right - left + 1; o.height = bottom - top + 1;
      o.getContext("2d").drawImage(c, left, top, o.width, o.height, 0, 0, o.width, o.height);
      img.src = o.toDataURL("image/png"); await img.decode();
      if (img.classList.contains("on-dark") && dark / all > 0.45) img.classList.add("plate");
    } catch { if (img.classList.contains("on-dark")) img.classList.add("plate"); }
  }

  // ── pages that flow ──
  // Newer documents use .pg-body. The guide, kit, culture book, playbook and job
  // ad each keep their own frame, and their pages carry on the same way.
  const bodyOf = (p) => p.querySelector(":scope > .pg-body, :scope > .in, :scope > .stack, :scope > .flow-in");
  const FIXED = ".raw, .poster, .value, .navy, .cover";     // one page by design
  const pages = () => [...document.querySelectorAll(".page, .sheet")].filter((p) => !p.matches(FIXED) && bodyOf(p));
  const footOf = (p) => p.querySelector(":scope > .pg-foot, :scope > footer, :scope > [data-foot]");
  const room = (p) => { const f = footOf(p); return (f ? f.getBoundingClientRect().top : p.getBoundingClientRect().bottom - 50) - (p.matches(".flow") ? 18 : 8); };
  const bottom = (el) => el.getBoundingClientRect().bottom;
  const TITLE = ".pg-title, header.ph, .kh";
  const head = (el) => el.matches(".pg-title, header, .kh, .keep, .lab, .flds");
  const ROWS = "[data-split], .tbl, .rk, .path, .why, .ck, .ql2, .kq2, .ks, .g2, .g3, .gr3, .adp, .hr, .scr, .xp, .rate, .gt";
  document.querySelectorAll(".page").forEach((p, i) => { p.dataset.was = i + 1; });
  document.querySelectorAll(".sheet .split").forEach((t) => { if (t.offsetHeight > 560) t.replaceWith(...t.children); });
  // Two columns that are taller than most of a page read better one after the other.
  document.querySelectorAll(".page.flow .two").forEach((t) => { if (t.offsetHeight > 520 && t.parentElement.matches(".pg-body")) t.replaceWith(...t.children); });
  const nextPage = (p) => {
    const q = p.cloneNode(true), b = bodyOf(q), title = b.querySelector(TITLE.split(", ").map((t) => ":scope > " + t).join(", "));
    q.removeAttribute("id"); delete q.dataset.was; b.innerHTML = "";
    if (title) { title.querySelectorAll(".pg-intro, .lead").forEach((n) => n.remove()); if (!title.querySelector(".pg-cont")) { const s = document.createElement("span"); s.className = "pg-cont"; s.textContent = "continued"; title.querySelector("h2").append(" ", s); } b.append(title); }
    p.after(q); return q;
  };
  // Move what does not fit in `box` into `into`. True when something moved.
  const spill = (box, into, limit, first) => {
    const kids = [...box.children], i = kids.findIndex((k) => bottom(k) > limit + 0.5);
    if (i < 0) return false;
    const k = kids[i], inner = k.matches(ROWS) ? k : k.querySelector(":scope > [data-split]");
    let from = i;
    // A short list moves whole. A long one is worth splitting.
    if (inner && (first !== "kids" ? k.offsetHeight > 360 || i === 0 || kids.slice(0, i).every(head) : true) && inner.children.length > 1 && bottom(inner.children[0]) <= limit) {
      const copy = k.cloneNode(true), ci = copy.matches(ROWS) ? copy : copy.querySelector(":scope > [data-split]");
      const top = inner.querySelector(":scope > .hd"); ci.innerHTML = ""; if (top) ci.append(top.cloneNode(true)); into.append(copy);
      if (spill(inner, ci, limit, true)) { kids.slice(i + 1).forEach((n) => into.append(n)); return true; }
      copy.remove();
    }
    while (from > 0 && head(kids[from - 1]) && !kids[from - 1].matches(".pg-title")) from--;
    if (from === 0 || (first && kids.slice(0, from).every(head))) from = i + 1;  // one block taller than a page stays put
    if (from >= kids.length) return false;
    kids.slice(from).forEach((n) => into.append(n)); return true;
  };
  const tooFull = (p) => [...bodyOf(p).children].some((k) => bottom(k) > room(p) + 0.5);
  for (let n = 0; n < pages().length && n < 200; n++) {
    const p = pages()[n], b = bodyOf(p);
    if (!p.matches(".flow")) { b.classList.add("honest"); if (!tooFull(p)) { b.classList.remove("honest"); continue; }
      // A few lines over is not worth a second page. Close it up slightly first.
      for (let z = 0.97; z >= 0.91 && tooFull(p); z -= 0.03) b.style.zoom = z;
      if (!tooFull(p)) { b.classList.remove("honest"); continue; }
      b.style.zoom = ""; }
    if (!tooFull(p)) continue;
    // A job ad's second page already exists, so what does not fit goes on top of it.
    const on = p.dataset.page === "1" ? p.nextElementSibling : null;
    const q = on || nextPage(p), to = on ? document.createElement("div") : bodyOf(q);
    if (on) bodyOf(q).prepend(to);
    if (!spill(b, to, room(p), true)) { on ? to.remove() : q.remove(); }
    else if (on) to.replaceWith(...to.childNodes);
  }
  // Posters stay one page. Each list gives up its last line until it fits.
  for (const p of document.querySelectorAll(".page.poster, .page.value")) {
    const frame = p.querySelector(".vb") || p.querySelector(".in"); if (frame) frame.classList.add("honest");
    const edge = () => { const f = footOf(p); return f ? f.getBoundingClientRect().top - 4 : p.getBoundingClientRect().bottom; };
    const over = () => [...(frame ? frame.children : [])].some((k) => bottom(k) > edge() + 2) || [...p.querySelectorAll("p, li, b, small, h3")].some((e) => e.offsetHeight && !(footOf(p) || e).matches?.("footer *") && !e.closest("footer, [data-deco]") && bottom(e) > edge() + 1);
    for (let i = 0; i < 12 && over(); i++) {
      const lists = [...p.querySelectorAll("ul")].filter((u) => u.children.length > 1);
      if (!lists.length) break;
      const most = Math.max(...lists.map((u) => u.children.length)); lists.filter((u) => u.children.length === most).forEach((u) => u.lastElementChild.remove());
    }
    if (over()) { const b = frame || p.firstElementChild; for (let z = 0.96; z >= 0.6 && over(); z -= 0.04) { b.style.zoom = z; } }
    if (frame) frame.classList.remove("honest");
  }
  // Page numbers, in the footer and in the contents, after any page was added.
  const all = [...document.querySelectorAll(".page, .sheet")], moved = new Map(all.map((p, i) => [p.dataset.was, i + 1]));
  const two = (n) => String(n).padStart(2, "0");
  all.forEach((p, i) => p.querySelectorAll("footer b, footer span, [data-foot] span").forEach((e) => {
    if (e.children.length) return;
    e.textContent = e.textContent.replace(/^\d{2} \/ \d{2}$/, `${two(i + 1)} / ${two(all.length)}`).replace(/\d+ of \d+$/, `${i + 1} of ${all.length}`);
    if (e === e.parentElement.lastElementChild && /^\d{2}$/.test(e.textContent)) e.textContent = two(i + 1);
  }));
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) { const t = words.currentNode; if (/\bpage \d+/i.test(t.data)) t.data = t.data.replace(/\b(page )(\d+)/gi, (m, a, n) => a + (moved.get(n) || n)); }
  document.querySelectorAll(".toc em").forEach((e) => { const n = moved.get(String(parseInt(e.textContent, 10))); if (n) e.textContent = String(n); });
  // Writing lines fill what is left of a page that asks for them.
  for (const p of pages()) {
    const b = bodyOf(p), last = b.lastElementChild;
    if (!p.hasAttribute("data-notes") || !last) continue;
    const left = room(p) - bottom(last) - 52, lines = Math.floor(left / 34);
    if (lines < 2) continue;
    const box = document.createElement("div"); box.className = "pg-notes";
    box.innerHTML = "<b>Notes</b>" + "<i></i>".repeat(lines); b.append(box);
  }
  document.querySelectorAll("section.page").forEach((p, i) => p.querySelectorAll("[data-page-no]").forEach((s) => { s.textContent = String(i + 1); }));
}

const LAYOUT_CSS = ".honest>*{flex-shrink:0!important;min-height:min-content!important}.honest{justify-content:flex-start!important}.honest .grow{flex:none!important}.pg-cont{font-size:.5em;font-weight:500;color:#5D6874}";

/* Runs inside Chrome. What a reader would call broken, in words. */
function problems() {
  const out = [];
  document.querySelectorAll("section.page, .page, .sheet").forEach((p, n) => {
    const box = p.getBoundingClientRect(), foot = p.querySelector(":scope > footer, :scope > .pg-foot, :scope > .foot");
    const edge = foot ? foot.getBoundingClientRect().top : box.bottom, name = `page ${n + 1}`;
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const t = walk.currentNode, el = t.parentElement;
      if (!t.data.trim() || /^(STYLE|SCRIPT)$/.test(el.tagName) || (foot && foot.contains(el)) || el.closest("svg, [data-deco]")) continue;
      const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
      if (!b.width) continue;
      const say = `"${t.data.trim().slice(0, 40)}"`;
      if (b.right > box.right - 8 || b.left < box.left + 8) out.push(`${name}: ${say} runs off the side`);
      if (b.bottom > edge + 1) out.push(`${name}: ${say} runs ${foot ? "into the footer" : "off the bottom"}`);
      for (let a = el; a && a !== p; a = a.parentElement) {
        const s = getComputedStyle(a); if (s.overflow === "visible" && s.overflowX === "visible") continue;
        const c = a.getBoundingClientRect(); if (b.bottom > c.bottom + 2 || b.right > c.right + 2) { out.push(`${name}: ${say} is cut off`); break; }
      }
      if (parseFloat(getComputedStyle(el).fontSize) < 9) out.push(`${name}: ${say} is too small to read`);
    }
    // Two pieces of text printed on top of each other.
    const seen = [];
    for (const el of p.querySelectorAll("*")) {
      if (el.closest("svg, [data-deco]") || ![...el.childNodes].some((c) => c.nodeType === 3 && c.data.trim())) continue;
      for (const c of el.childNodes) { if (c.nodeType !== 3 || !c.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(c); for (const b of r.getClientRects()) if (b.width > 4) seen.push([b, c.data.trim(), el]); }
    }
    for (let i = 0; i < seen.length; i++) for (let k = i + 1; k < seen.length; k++) {
      const [a, at, ae] = seen[i], [b, bt, be] = seen[k]; if (ae === be) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 6 && h > Math.min(a.height, b.height) * 0.45) { out.push(`${name}: "${at.slice(0, 30)}" is printed over "${bt.slice(0, 30)}"`); i = k = seen.length; }
    }
    p.querySelectorAll("img").forEach((i) => {
      if (!i.naturalWidth || getComputedStyle(i).objectFit !== "fill") return;
      const s = getComputedStyle(i), w = parseFloat(s.width) - (s.boxSizing === "border-box" ? parseFloat(s.paddingLeft) * 2 : 0), h = parseFloat(s.height) - (s.boxSizing === "border-box" ? parseFloat(s.paddingTop) * 2 : 0);
      if (Math.abs(w / h / (i.naturalWidth / i.naturalHeight) - 1) > 0.04) out.push(`${name}: a picture is stretched`);
    });
  });
  return [...new Set(out)];
}

async function openDocument(browser, html, { title, viewport } = {}) {
  const page = await browser.newPage();
  await page.setViewport(viewport || { width: 816, height: 1056 });
  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.emulateMediaType("print");
  await page.addStyleTag({ content: LAYOUT_CSS });
  await page.evaluate(layout);
  await page.evaluate((t) => { document.title = t; }, title || "Trueseat");
  return page;
}

async function renderPdf(browser, html, { title, viewport, width = "8.5in", height = "11in", preferCSSPageSize = false } = {}) {
  const page = await openDocument(browser, html, { title, viewport });
  try {
    const found = await page.evaluate(problems);
    if (found.length) console.warn("layout:", title, found.slice(0, 6));
    const pdf = await page.pdf({ width, height, printBackground: true, preferCSSPageSize, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    // A bare Uint8Array would be sent as JSON. Chrome gives one, so wrap it.
    return Buffer.from(pdf);
  } finally { await page.close(); }
}

module.exports = { FONT_CSS, renderPdf, openDocument, problems };
