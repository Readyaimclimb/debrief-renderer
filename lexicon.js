// Vocabulary for deliverable headings. Default is Trueseat. Pinnacle terms
// render only when the forwarded vocabulary setting is exactly "pinnacle".

const DEFAULT_VOCABULARY = "trueseat";

const LEXICON = {
  obsession: {
    trueseat: "The Right Levers",
    pinnacle: "Obsessions",
  },
  kpi: {
    trueseat: "The Gauges",
    pinnacle: "Win the Week",
  },
  foundation: {
    trueseat: "Our Foundation",
    pinnacle: "Our Pinnacle",
  },
  assessment: {
    trueseat: "Predictive Index Behavioral Assessment",
    pinnacle: "Talent Assessment",
  },
  playbook: {
    trueseat: "The Plays",
    pinnacle: "Playbooks",
  },
  standard: {
    trueseat: "The Standard",
    pinnacle: "What Great Looks Like",
  },
};

function vocabularyOf(input) {
  const raw = input && typeof input === "object"
    ? input.vocabulary
    : input;
  const v = typeof raw === "string" ? raw.toLowerCase().trim() : "";
  return v === "pinnacle" ? "pinnacle" : DEFAULT_VOCABULARY;
}

function lex(input, key) {
  const entry = LEXICON[key];
  if (!entry) return key;
  const vocab = vocabularyOf(input);
  return entry[vocab] || entry[DEFAULT_VOCABULARY] || key;
}

module.exports = { LEXICON, vocabularyOf, lex, DEFAULT_VOCABULARY };
