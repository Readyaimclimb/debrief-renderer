const E = require("./debrief-engine.js");
const P = require("./pages.js");

// The full debrief from data. Page numbers are written once the pages are laid out.
function buildDebriefHTML({ report, ctx, brand, logoDark }) {
  return E.shell([P.coverPage(report, ctx, brand, logoDark), P.competencyPages(report, ctx, brand), P.valuesPages(report, ctx, brand), P.splitsPage(report, ctx, brand), P.closingPage(report, ctx, brand)], brand);
}

module.exports = { buildDebriefHTML };
