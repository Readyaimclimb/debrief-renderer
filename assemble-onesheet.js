const E = require("./debrief-engine.js");
const P = require("./onesheet-pages.js");

// The full Interview Guide from data.
function buildOneSheetHTML({ prep_blocks, ctx, brand, logoDark }) {
  const lane = (name) => (prep_blocks || []).filter((b) => b && b.lane === name);
  const count = (what, i, all) => (all.length > 1 ? `${what} ${i + 1} of ${all.length}` : what);
  return E.shell([
    P.coverPage(ctx, brand, logoDark),
    P.howToPage(ctx, brand),
    ...lane("values").map((b, i, all) => P.blockPage(b, count("Core value", i, all), ctx, brand)),
    ...lane("competencies").map((b, i, all) => P.blockPage(b, count("For this seat", i, all), ctx, brand)),
    ...lane("pi").map((b) => P.fitPage(b, ctx, brand)),
    ...lane("skills").map((b) => P.skillsPage(b, ctx, brand)),
    P.debriefPage(ctx, brand),
  ], brand);
}

module.exports = { buildOneSheetHTML };
