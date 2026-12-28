// One reader for a stored company value.
// 2027 drafts store excellence / mediocrity / antiValue / decisionLens /
// behaviors / actions / question(s). Older records store the same ladder at
// standards.aPlayer / meets / unacceptable. Prefer the 2027 fields and fall
// back to standards.* so every deck reads one shape.

function lines(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (typeof item === "string") {
      const text = item.trim();
      if (text) out.push(text);
      continue;
    }
    if (item && typeof item === "object") {
      const text = String(item.question || item.text || item.body || "").trim();
      if (text) out.push(text);
    }
  }
  return out;
}

function firstList(...cands) {
  for (const cand of cands) {
    const list = lines(cand);
    if (list.length) return list;
  }
  return [];
}

function text(value) {
  return typeof value === "string" ? value : "";
}

function questionList(v) {
  const fromQuestions = Array.isArray(v.questions) ? v.questions : [];
  const mapped = [];
  for (const item of fromQuestions) {
    if (typeof item === "string" && item.trim()) {
      mapped.push({ question: item.trim(), listenFor: "" });
    } else if (item && typeof item === "object" && (item.question || item.listenFor || item.watchFor)) {
      mapped.push({
        question: text(item.question),
        listenFor: text(item.listenFor),
        watchFor: text(item.watchFor),
      });
    }
  }
  if (mapped.length) return mapped;
  if (Array.isArray(v.hiringQuestions) && v.hiringQuestions.length) {
    return v.hiringQuestions.filter((q) => q && (q.question || q.listenFor));
  }
  if (text(v.question)) return [{ question: text(v.question), listenFor: "" }];
  return [];
}

function readValue(value) {
  const v = value && typeof value === "object" ? value : {};
  const st = v.standards && typeof v.standards === "object" ? v.standards : {};
  const excellence = firstList(v.excellence, st.aPlayer);
  const mediocrity = firstList(v.mediocrity, st.meets);
  const antiValue = firstList(v.antiValue, st.unacceptable);
  const questions = questionList(v);
  return {
    name: text(v.name),
    definition: text(v.definition),
    phrase: text(v.phrase),
    decisionLens: text(v.decisionLens),
    question: text(v.question) || (questions[0] && questions[0].question) || "",
    questions,
    behaviors: lines(v.behaviors),
    actions: lines(v.actions),
    underPressure: text(v.underPressure) || text(v.pressure),
    excellenceDoes: text(v.excellenceDoes) || text(v.underPressureExcellence),
    coachingScript: text(v.coachingScript),
    excellence,
    mediocrity,
    antiValue,
    standards: {
      aPlayer: firstList(st.aPlayer, excellence),
      meets: firstList(st.meets, mediocrity),
      unacceptable: firstList(st.unacceptable, antiValue),
    },
  };
}

// Deck adapter: keep stored fields, fill both shapes, and derive the ladder
// plus hiring questions the Culture and Playbook pages already render.
function adaptValue(value) {
  if (!value) return value;
  const src = value && typeof value === "object" ? value : {};
  const read = readValue(src);
  const out = { ...src };

  out.name = read.name || src.name || "";
  out.definition = read.definition || src.definition || "";
  out.phrase = read.phrase || src.phrase || "";
  out.decisionLens = read.decisionLens;
  out.question = read.question;
  out.behaviors = read.behaviors.length ? read.behaviors : (Array.isArray(src.behaviors) ? src.behaviors : []);
  out.actions = read.actions;
  out.underPressure = read.underPressure || text(src.underPressure);
  out.excellenceDoes = read.excellenceDoes || text(src.excellenceDoes);
  out.coachingScript = read.coachingScript || text(src.coachingScript);
  out.excellence = read.excellence;
  out.mediocrity = read.mediocrity;
  out.antiValue = read.antiValue;

  if (!out.phrase && out.definition) {
    const full = String(out.definition).trim();
    const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(full);
    if (m) { out.phrase = m[1]; out.definition = m[2]; }
    else { out.phrase = full; out.definition = ""; }
  }

  const aPlayer = read.standards.aPlayer.length
    ? read.standards.aPlayer
    : (src.anchor4 ? [src.anchor4] : []);
  const meets = read.standards.meets.length
    ? read.standards.meets
    : (Array.isArray(out.behaviors) ? out.behaviors.filter(Boolean) : []);
  const unacceptable = read.standards.unacceptable.length
    ? read.standards.unacceptable
    : (src.anchor1 ? [src.anchor1] : []);
  if (aPlayer.length || meets.length || unacceptable.length) {
    out.standards = { aPlayer, meets, unacceptable };
  }

  if (!Array.isArray(out.hiringQuestions) || !out.hiringQuestions.length) {
    const listenFor = src.anchor4
      || read.decisionLens
      || (read.excellence[0] || "")
      || (Array.isArray(out.behaviors) ? out.behaviors.filter(Boolean).join("; ") : "");
    const pairs = read.questions.map((q) => ({
      question: q.question,
      listenFor: q.listenFor || listenFor,
      watchFor: q.watchFor || "",
    })).filter((q) => q.question || q.listenFor);
    if (pairs.length) out.hiringQuestions = pairs;
  }

  if (!out.question && out.hiringQuestions && out.hiringQuestions[0]) {
    out.question = out.hiringQuestions[0].question || "";
  }

  if (!Array.isArray(out.probes) || !out.probes.length) {
    if (read.actions.length) out.probes = read.actions;
  }
  if (!Array.isArray(out.listenFor) || !out.listenFor.length) {
    const listen = read.excellence.length ? read.excellence : out.behaviors;
    if (Array.isArray(listen) && listen.length) out.listenFor = listen;
  }
  if (!out.rubric || typeof out.rubric !== "object") {
    const concern = (out.standards && out.standards.unacceptable && out.standards.unacceptable[0]) || "";
    const developing = (out.standards && out.standards.meets && out.standards.meets[0]) || "";
    const strong = (out.standards && out.standards.aPlayer && out.standards.aPlayer[0]) || "";
    if (concern || developing || strong) {
      out.rubric = { concern, developing, strong };
    }
  }

  return out;
}

function adaptValues(values) {
  return (Array.isArray(values) ? values.filter(Boolean) : []).map(adaptValue);
}

module.exports = { readValue, adaptValue, adaptValues };
