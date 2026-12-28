// Shared brand reader for Culture and Playbook decks.
// Reads brandColor alongside blue / accent, plus logo, logoDark, and tagline.
// No hardcoded cover tagline.

const fs = require("fs");
const path = require("path");
const { vocabularyOf } = require("./lexicon.js");

function loadLogo(file) {
  try {
    const b64 = fs.readFileSync(path.join(__dirname, file), "utf8").trim();
    return b64 ? "data:image/png;base64," + b64 : "";
  } catch (e) {
    return "";
  }
}

const BRAND_LOGOS = {
  trueseat: loadLogo("trueseat-logo.txt"),
  trueseatMark: loadLogo("trueseat-mark.txt"),
};

function hexColor(value, fallback) {
  const s = String(value || "").trim();
  const m = /^#?([0-9a-f]{6})$/i.exec(s);
  if (!m) return fallback;
  return "#" + m[1];
}

function brandingOf(brand) {
  const top = brand && typeof brand === "object" ? brand : {};
  const nested = (top.branding && typeof top.branding === "object")
    ? top.branding
    : ((top.brand && typeof top.brand === "object") ? top.brand : {});
  return { ...nested, ...pickDefined(top) };
}

function pickDefined(top) {
  const out = {};
  for (const key of ["brandColor", "blue", "accent", "navy", "brandNavy", "logo", "logoDark", "tagline", "clientName", "code", "vocabulary", "poweredBy", "textAccent", "logoBg", "logoDarkOnly"]) {
    if (top[key] != null && top[key] !== "") out[key] = top[key];
  }
  return out;
}

function normLogo(v) {
  const s = String(v || "").trim();
  if (!s) return "";
  if (/^data:/i.test(s) || /^https?:\/\//i.test(s)) return s;
  return "data:image/png;base64," + s;
}

function resolveClientLogos(brand) {
  const bd = brandingOf(brand);
  const logos = (brand && brand.logos) || {};
  const code = String((brand && brand.code) || bd.code || "").toLowerCase();
  const demoLight = { "summit-2026": "summit-light.txt" }[code] || "";
  const demoDark = { "summit-2026": "summit-dark.txt" }[code] || "";
  return {
    light: normLogo(bd.logo) || normLogo(logos.clientLight) || loadLogo(demoLight),
    dark: normLogo(bd.logoDark) || normLogo(logos.clientDark) || loadLogo(demoDark) || normLogo(bd.logo) || normLogo(logos.clientLight) || loadLogo(demoLight),
  };
}

function poweredByLine(brand) {
  const bd = brandingOf(brand);
  const raw = String((brand && brand.poweredBy) || bd.poweredBy || "").trim();
  return raw === "Powered by Ready Aim Climb" ? raw : "";
}

function resolveDeckBrand(brand, ctx) {
  const src = brand && typeof brand === "object" ? brand : {};
  const bd = brandingOf(src);
  const clientLogos = resolveClientLogos(src);
  const blue = hexColor(bd.brandColor || bd.blue || bd.accent || src.brandColor || src.blue || src.accent, "#1F6FB2");
  const navy = hexColor(bd.brandNavy || bd.navy || src.navy, "#16242E");
  return {
    code: src.code || bd.code || "",
    clientName: src.clientName || bd.clientName || (ctx && ctx.company) || "Client",
    navy,
    blue,
    brandColor: blue,
    tagline: String(src.tagline || bd.tagline || "").trim(),
    url: src.url || bd.url || "www.gettrueseat.com",
    vocabulary: vocabularyOf(src.vocabulary || bd.vocabulary),
    poweredBy: poweredByLine(src),
    textAccent: hexColor(bd.textAccent || src.textAccent, ""),
    logoBg: hexColor(bd.logoBg || src.logoBg, ""),
    logoDarkOnly: bd.logoDarkOnly === true || src.logoDarkOnly === true,
    logo: clientLogos.light,
    logoDark: clientLogos.dark,
    branding: {
      brandColor: blue,
      logo: clientLogos.light,
      logoDark: clientLogos.dark,
      tagline: String(src.tagline || bd.tagline || "").trim(),
      poweredBy: poweredByLine(src),
    },
    logos: {
      trueseat: BRAND_LOGOS.trueseat,
      trueseatMark: BRAND_LOGOS.trueseatMark,
      clientLight: clientLogos.light,
      clientDark: clientLogos.dark,
    },
  };
}

module.exports = {
  loadLogo,
  BRAND_LOGOS,
  hexColor,
  brandingOf,
  resolveClientLogos,
  resolveDeckBrand,
  poweredByLine,
};
