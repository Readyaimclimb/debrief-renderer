// Shared sanitizers for Know Your Role Card and Results Ownership Chart.
// Escape every user string. Allow only safe logos and hex colors. Cap sizes.

const STATUSES = new Set(["filled", "interim", "confirm", "open"]);
const DECISION_TONES = ["own", "coordinate", "escalate"];

function cleanCopy(value) {
  return String(value == null ? "" : value)
    .replace(/\u2014/g, ", ")
    .replace(/\u2013/g, "-")
    .replace(/Hire\s*2\s*Scale/gi, "Trueseat")
    .replace(/Hire2Scale/gi, "Trueseat");
}

function text(value, max) {
  let s = "";
  if (value == null) s = "";
  else if (typeof value === "string") s = value.trim();
  else if (typeof value === "number" && Number.isFinite(value)) s = String(value);
  else if (typeof value === "boolean") s = value ? "true" : "false";
  s = cleanCopy(s);
  // A cut is never made in the middle of a word, and it shows.
  if (max && s.length > max) s = max >= 60 ? s.slice(0, max - 3).replace(/\s+\S*$/, "").trim() + "..." : s.slice(0, max).trim();
  return s;
}

function firstText(max) {
  const args = Array.prototype.slice.call(arguments, 1);
  for (let i = 0; i < args.length; i += 1) {
    const t = text(args[i], max);
    if (t) return t;
  }
  return "";
}

function esc(value) {
  return text(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hexColor(value, fallback) {
  const s = String(value || "").trim();
  const m = /^#?([0-9a-f]{6})$/i.exec(s);
  if (!m) return fallback;
  return "#" + m[1].toLowerCase();
}

function safeLogo(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  if (/^https:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 2048) {
    try {
      const u = new URL(s);
      if (u.protocol === "https:") return u.toString();
    } catch (e) {
      return "";
    }
    return "";
  }
  const data = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i.exec(s);
  if (data && s.length <= 900000) return "data:image/" + data[1].toLowerCase().replace("jpg", "jpeg") + ";base64," + data[2].replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=\s]+$/.test(s) && s.length >= 24 && s.length <= 900000) {
    return "data:image/png;base64," + s.replace(/\s+/g, "");
  }
  return "";
}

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
  const target = want == null ? 4.5 : want;
  const to = lum(ground) > 0.4 ? "#000000" : "#ffffff";
  for (let i = 0; i <= 100; i += 2) {
    const m = mix(c, to, i / 100);
    if (contrast(m, ground) >= target) return m;
  }
  return to;
}

function statusOf(value, fallback) {
  const s = text(value, 20).toLowerCase();
  if (STATUSES.has(s)) return s;
  return fallback || "filled";
}

function capList(list, max) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, max);
}

function brandingOf(body) {
  const src = body && typeof body === "object" ? body : {};
  const nested = (src.branding && typeof src.branding === "object")
    ? src.branding
    : ((src.brand && typeof src.brand === "object") ? src.brand : {});
  return { ...nested, ...src };
}

function pinnacleOn(body) {
  const src = body && typeof body === "object" ? body : {};
  if (src.pinnacleEnabled === true || src.usePinnacleTerms === true) return true;
  const vocab = text(src.vocabulary || (src.branding && src.branding.vocabulary) || (src.brand && src.brand.vocabulary), 40).toLowerCase();
  return vocab === "pinnacle";
}

function racOn(body) {
  const src = body && typeof body === "object" ? body : {};
  const branding = src.branding && typeof src.branding === "object" ? src.branding : {};
  const brand = src.brand && typeof src.brand === "object" ? src.brand : {};
  if (src.showRacPoweredBy === true || src.isRacDirectClient === true) return true;
  if (branding.showRacPoweredBy === true || branding.isRacDirectClient === true) return true;
  if (brand.showRacPoweredBy === true || brand.isRacDirectClient === true) return true;
  const line = text(src.poweredBy || branding.poweredBy || brand.poweredBy, 80);
  return line === "Powered by Ready Aim Climb";
}

function themeTokens(body) {
  const src = brandingOf(body);
  const deepIn = hexColor(src.brandDeep || src.brandNavy || src.navy, "#1b2a3b");
  const accentIn = hexColor(src.brandAccent || src.brandColor || src.accent || src.blue, "#1F6FB2");
  const textIn = hexColor(src.brandText || src.textAccent, accentIn);
  const deep = contrast("#ffffff", deepIn) >= 4.5 ? deepIn : legible(deepIn, "#ffffff", 4.5);
  const deeper = mix(deep, "#000000", 0.42);
  const accent = accentIn;
  const brandText = contrast(textIn, "#ffffff") >= 4.5 ? textIn : legible(textIn, "#ffffff", 4.5);
  const accentOnDark = contrast(accent, deep) >= 3 ? accent : legible(accent, deep, 3);
  const onAccent = contrast("#ffffff", accent) >= 4.5 ? "#ffffff" : (contrast("#14181d", accent) >= 4.5 ? "#14181d" : mix(deep, "#000000", 0.72));
  const openTint = mix(accent, "#ffffff", 0.82);
  return {
    deep,
    deeper,
    accent,
    brandText,
    accentOnDark,
    onAccent,
    openTint,
  };
}

function themeCss(tokens) {
  return ":root{"
    + "--brand-deep:" + tokens.deep + ";"
    + "--brand-deeper:" + tokens.deeper + ";"
    + "--brand-accent:" + tokens.accent + ";"
    + "--brand-text:" + tokens.brandText + ";"
    + "--brand-accent-on-dark:" + tokens.accentOnDark + ";"
    + "--on-accent:" + tokens.onAccent + ";"
    + "--open-tint:" + tokens.openTint + ";"
    + "}";
}

function companyOf(body) {
  const src = body && typeof body === "object" ? body : {};
  const company = src.company;
  if (company && typeof company === "object") {
    return {
      name: firstText(120, company.name, src.clientName, src.name, "Client"),
      logo: safeLogo(company.logo || src.logo || (src.branding && src.branding.logo) || (src.brand && src.brand.logo)),
      purpose: firstText(180, company.purpose, src.purpose),
      pinnacle: firstText(180, company.pinnacle, company.northStar, src.pinnacle, src.northStar, src.mission),
      tagline: firstText(120, company.tagline, src.tagline, src.branding && src.branding.tagline),
    };
  }
  return {
    name: firstText(120, company, src.clientName, src.name, src.branding && src.branding.clientName, "Client"),
    logo: safeLogo(src.logo || (src.branding && (src.branding.logo || src.branding.logoDark)) || (src.brand && (src.brand.logo || src.brand.logoDark))),
    purpose: firstText(180, src.purpose, company && company.purpose),
    pinnacle: firstText(180, src.pinnacle, src.northStar, src.mission),
    tagline: firstText(120, src.tagline, src.branding && src.branding.tagline),
  };
}

module.exports = {
  STATUSES,
  DECISION_TONES,
  cleanCopy,
  text,
  firstText,
  esc,
  hexColor,
  safeLogo,
  contrast,
  mix,
  legible,
  statusOf,
  capList,
  brandingOf,
  pinnacleOn,
  racOn,
  themeTokens,
  themeCss,
  companyOf,
};
