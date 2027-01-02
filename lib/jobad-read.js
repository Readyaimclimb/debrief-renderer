// Normalize a Job Ad payload. Accepts the live 2027 seat JSON, the older
// { jobad, ctx, brand } shape, and top-level hook / duties / notFor fields.
// Caps lists and strings. Never invents candidate scores or verdicts.

const {
  text, firstText, capList, pinnacleOn, racOn, themeTokens, companyOf, safeLogo, hexColor,
} = require("./seat-tools-safe.js");

const DEFAULT_EEO = "We are an equal opportunity employer. We consider all qualified applicants without regard to race, color, religion, sex, national origin, age, disability, veteran status, or any other status protected by applicable law.";

const DEFAULT_NOT_FOR = [
  "You want a seat with no weekly numbers and no written standard.",
  "You leave misses for the next person to find.",
  "You do your best work without a clear owner for the result.",
];

const DEFAULT_DUTIES = [
  "Own the weekly work of this seat",
  "Write down what happened",
  "Ask for help early",
];

const DEFAULT_EXPECTATIONS = [
  "The weekly numbers for this seat are met",
  "Handoffs are written down",
  "Misses are named the same day",
];

function asList(value, maxItems, maxLen) {
  if (typeof value === "string" && value.trim()) {
    return [text(value, maxLen)].filter(Boolean);
  }
  if (!Array.isArray(value)) return [];
  return capList(value, maxItems).map((item) => {
    if (typeof item === "string" || typeof item === "number") return text(item, maxLen);
    if (item && typeof item === "object") {
      return firstText(maxLen, item.text, item.line, item.name, item.duty, item.metric, item.label, item.question);
    }
    return "";
  }).filter(Boolean);
}

function valueCards(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return capList(value, 6).map((item) => {
      if (typeof item === "string") return { name: text(item, 480), line: "" };
      if (item && typeof item === "object") {
        return {
          name: firstText(480, item.name, item.title, item.value),
          line: firstText(1280, item.line, item.definition, item.text, item.body),
        };
      }
      return { name: "", line: "" };
    }).filter((item) => item.name);
  }
  if (typeof value === "object") {
    return valueCards(value.values || value.items || value.list);
  }
  return [];
}

function unwrap(input) {
  const src = input && typeof input === "object" ? input : {};
  const nestedBrand = src.brand && typeof src.brand === "object" ? src.brand : {};
  const nestedBranding = src.branding && typeof src.branding === "object" ? src.branding : {};
  const ctx = src.ctx && typeof src.ctx === "object" ? src.ctx : {};
  const jobad = (src.jobad && typeof src.jobad === "object")
    ? src.jobad
    : ((src.jobAd && typeof src.jobAd === "object")
      ? src.jobAd
      : ((src.ad && typeof src.ad === "object") ? src.ad : {}));
  const sections = (jobad.sections && typeof jobad.sections === "object" && !Array.isArray(jobad.sections))
    ? jobad.sections
    : ((src.sections && typeof src.sections === "object" && !Array.isArray(src.sections)) ? src.sections : {});
  const roleObj = (src.role && typeof src.role === "object")
    ? src.role
    : ((jobad.role && typeof jobad.role === "object") ? jobad.role : {});
  const sectionRole = (sections.role && typeof sections.role === "object") ? sections.role : {};
  return { src, nestedBrand, nestedBranding, ctx, jobad, sections, roleObj, sectionRole };
}

function goldAwareBody(parts) {
  const { src, nestedBrand, nestedBranding } = parts;
  const gold = nestedBranding.gold || nestedBrand.gold || src.gold;
  const branding = {
    ...nestedBranding,
    ...nestedBrand,
    branding: nestedBranding,
    brand: nestedBrand,
  };
  if (gold && !branding.brandAccent && !branding.brandColor && !branding.accent && !branding.blue) {
    branding.accent = gold;
    branding.brandColor = gold;
  }
  if (src.gold && !src.brandAccent && !src.brandColor && !src.accent) {
    branding.accent = branding.accent || src.gold;
  }
  return {
    ...src,
    ...branding,
    branding: { ...nestedBranding, ...branding },
    brand: nestedBrand,
    gold: gold || src.gold,
  };
}

function logoOf(parts, company) {
  const { src, nestedBrand, nestedBranding, ctx } = parts;
  return safeLogo(
    src.logo
    || src.logoDark
    || nestedBranding.logo
    || nestedBranding.logoDark
    || nestedBrand.logo
    || nestedBrand.logoDark
    || ctx.logo
    || company.logo,
  );
}

function readJobAd(input) {
  const parts = unwrap(input);
  const { src, nestedBrand, nestedBranding, ctx, jobad, sections, roleObj, sectionRole } = parts;
  const brandBody = goldAwareBody(parts);
  const company = companyOf({
    ...brandBody,
    company: src.company || ctx.company || nestedBrand.clientName || nestedBranding.clientName || jobad.company,
    clientName: nestedBrand.clientName || nestedBranding.clientName || src.clientName,
    logo: logoOf(parts, { logo: "" }),
  });
  const tokens = themeTokens(brandBody);
  const pinnacle = pinnacleOn(src) || pinnacleOn(nestedBrand) || pinnacleOn(nestedBranding) || pinnacleOn(brandBody);
  const rac = racOn(src) || racOn(nestedBrand) || racOn(nestedBranding) || racOn(ctx);

  const why = (sections.why && typeof sections.why === "object")
    ? sections.why
    : ((src.why && typeof src.why === "object") ? src.why : {});
  const hookObj = (src.hook && typeof src.hook === "object")
    ? src.hook
    : ((sections.hook && typeof sections.hook === "object") ? sections.hook : {});
  const valuesObj = (sections.values && typeof sections.values === "object")
    ? sections.values
    : ((src.values && typeof src.values === "object" && !Array.isArray(src.values)) ? src.values : {});
  const candidateObj = (sections.candidate && typeof sections.candidate === "object")
    ? sections.candidate
    : ((src.candidate && typeof src.candidate === "object" && !Array.isArray(src.candidate)) ? src.candidate : {});
  const ctaObj = (sections.cta && typeof sections.cta === "object")
    ? sections.cta
    : ((src.cta && typeof src.cta === "object") ? src.cta : {});
  const notForObj = (sections.notFor && typeof sections.notFor === "object" && !Array.isArray(sections.notFor))
    ? sections.notFor
    : ((src.notFor && typeof src.notFor === "object" && !Array.isArray(src.notFor)) ? src.notFor : {});

  const title = firstText(
    640,
    ctx.role,
    typeof src.role === "string" ? src.role : "",
    roleObj.title,
    roleObj.name,
    typeof jobad.role === "string" ? jobad.role : "",
    src.seat && src.seat.title,
    typeof src.seat === "string" ? src.seat : "",
    "Open role",
  );

  const hookHeadline = firstText(1440, why.headline, hookObj.headline, typeof src.hook === "string" ? src.hook : "", ctx.hook, jobad.headline);
  const hookBody = firstText(3840, why.body, hookObj.body, src.hookBody, why.text);

  const duties = asList(
    roleObj.duties || src.duties || sections.duties || sectionRole.duties
      || sectionRole.responsibilities || roleObj.responsibilities || src.responsibilities,
    24,
    1120,
  );
  const expectations = asList(
    roleObj.expectations || src.expectations || sections.expectations || sectionRole.expectations
      || roleObj.weeklyNumbers || src.weeklyNumbers || roleObj.winTheWeekKpis,
    24,
    1120,
  );
  const values = valueCards(valuesObj.values ? valuesObj : (src.values || sections.values || valuesObj));
  const valuesIntro = firstText(1920, valuesObj.intro, src.valuesIntro);

  const notFor = asList(
    src.notFor || sections.notFor || candidateObj.notFor || roleObj.notFor
      || notForObj.items || notForObj.lines || notForObj.list,
    24,
    1120,
  );
  const forYou = asList(
    candidateObj.youThrive || candidateObj.forYou || src.forYou || src.candidate
      || sections.forYou || roleObj.fit,
    24,
    1120,
  );
  const candidateSummary = firstText(2240, candidateObj.summary, src.candidateSummary);

  const pay = firstText(
    640,
    roleObj.pay,
    roleObj.payRange,
    sectionRole.pay,
    sectionRole.payRange,
    src.pay,
    src.payRange,
    ctx.payRange,
    ctx.pay,
  );
  const benefits = asList(roleObj.benefits || sectionRole.benefits || src.benefits, 24, 960);
  const growthPath = firstText(1440, roleObj.growthPath, sectionRole.growthPath, src.growthPath);
  const location = firstText(640, ctx.location, src.location, roleObj.location, sectionRole.location);
  const arrangement = firstText(
    640,
    ctx.type,
    ctx.arrangement,
    src.workArrangement,
    src.arrangement,
    src.schedule,
    src.type,
    roleObj.workArrangement,
    roleObj.schedule,
    roleObj.type,
    sectionRole.schedule,
  );
  const cta = firstText(2240, ctaObj.cta, typeof src.cta === "string" ? src.cta : "", ctx.cta, "Apply with a short note on a result you owned.");
  const applyUrl = firstText(1920, ctx.applyUrl, src.applyUrl, ctaObj.applyUrl, roleObj.applyUrl);
  const screeningQuestion = firstText(
    1920,
    src.screeningQuestion,
    sections.screeningQuestion,
    ctaObj.screeningQuestion,
    jobad.screeningQuestion,
    src.screen && src.screen.question,
  );
  const eeoLine = firstText(2560, src.eeoLine, sections.eeoLine, jobad.eeoLine, ctx.eeoLine) || DEFAULT_EEO;

  const piFit = asList(candidateObj.piFit || src.piFit, 4, 1280);

  return {
    company: {
      name: company.name,
      logo: logoOf(parts, company) || company.logo,
    },
    title,
    hookHeadline: hookHeadline || ("Join " + company.name + " in the " + title + " seat."),
    hookBody: hookBody || "This seat owns a clear result. The weekly numbers show whether the work is winning.",
    duties: duties.length ? duties : DEFAULT_DUTIES,
    expectations: expectations.length ? expectations : DEFAULT_EXPECTATIONS,
    valuesIntro,
    values: values.length ? values : [
      { name: "Own the outcome", line: "Finish what this seat starts." },
      { name: "Tell the truth", line: "Say the miss early." },
      { name: "Leave it usable", line: "The next person can act without asking." },
    ],
    notFor: notFor.length ? notFor : DEFAULT_NOT_FOR,
    candidateSummary,
    forYou: forYou.length ? forYou : [
      "You write it down",
      "You ask early",
      "You own the weekly result",
    ],
    pay,
    benefits,
    growthPath,
    location,
    arrangement,
    cta,
    applyUrl,
    screeningQuestion,
    eeoLine,
    piFit,
    pinnacle,
    rac,
    tokens,
    gold: hexColor(src.gold || nestedBrand.gold || nestedBranding.gold, tokens.accent),
    vocab: {
      weekly: pinnacle ? "Win the week" : "Weekly numbers",
    },
  };
}

module.exports = { readJobAd, DEFAULT_EEO, DEFAULT_NOT_FOR };
