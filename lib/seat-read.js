// Normalize a seat hiring guide / interview kit payload.
// Accepts the 2027 seat JSON, live debrief-suite-4 role records, and the
// older definition / jobad / scorecard shapes. Never invents candidate scores.

const { adaptValues } = require("../value-read.js");
const { resolveDeckBrand } = require("../brand-read.js");
const { vocabularyOf, lex } = require("../lexicon.js");

function text(value) {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function firstText() {
  for (let i = 0; i < arguments.length; i += 1) {
    const t = text(arguments[i]);
    if (t) return t;
  }
  return "";
}

function asList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") {
      return firstText(item.text, item.line, item.name, item.metric, item.question, item.label);
    }
    return text(item);
  }).filter(Boolean);
}

function pairList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (Array.isArray(item)) return [text(item[0]), text(item[1])];
    if (item && typeof item === "object") {
      return [firstText(item.name, item.metric, item.title, item[0]), firstText(item.definition, item.target, item.line, item.body, item[1], Array.isArray(item.behaviors) ? item.behaviors[0] : "")];
    }
    return [text(item), ""];
  }).filter((pair) => pair[0]);
}

function cleanCopy(value) {
  return String(value == null ? "" : value)
    .replace(/\u2014/g, ", ")
    .replace(/\u2013/g, "-")
    .replace(/Hire\s*2\s*Scale/gi, "Trueseat")
    .replace(/Hire2Scale/gi, "Trueseat");
}

function roleOf(body) {
  const src = body && typeof body === "object" ? body : {};
  if (src.role && typeof src.role === "object") return src.role;
  if (src.seat && typeof src.seat === "object" && (src.seat.title || src.seat.purpose || src.seat.rolePurpose)) return src.seat;
  return {};
}

function definitionOf(body, role) {
  const src = body && typeof body === "object" ? body : {};
  if (src.definition && typeof src.definition === "object") return src.definition;
  if (role.definition && typeof role.definition === "object") return role.definition;
  return role;
}

function jobAdOf(body) {
  const src = body && typeof body === "object" ? body : {};
  if (src.jobad && typeof src.jobad === "object") return src.jobad;
  if (src.jobAd && typeof src.jobAd === "object") return src.jobAd;
  if (src.ad && typeof src.ad === "object") return src.ad;
  return {};
}

function scorecardOf(body, role) {
  const src = body && typeof body === "object" ? body : {};
  if (src.scorecard && typeof src.scorecard === "object") return src.scorecard;
  if (role.scorecard && typeof role.scorecard === "object") return role.scorecard;
  return {};
}

function num(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const n = parseFloat(String(value == null ? "" : value).replace(/[^\d.+-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function rangeOf(raw) {
  if (raw == null) return null;
  if (Array.isArray(raw) && raw.length >= 2) {
    const low = num(raw[0]);
    const high = num(raw[1]);
    if (low != null && high != null) return { low: Math.min(low, high), high: Math.max(low, high) };
  }
  if (typeof raw === "object") {
    const low = num(raw.low != null ? raw.low : (raw.min != null ? raw.min : raw.start));
    const high = num(raw.high != null ? raw.high : (raw.max != null ? raw.max : raw.end));
    if (low != null && high != null) return { low: Math.min(low, high), high: Math.max(low, high) };
  }
  return null;
}

function factorKey(key) {
  const k = String(key || "").trim().toLowerCase();
  if (k === "a" || k === "dominance" || k === "dom") return "A";
  if (k === "b" || k === "extraversion" || k === "ext") return "B";
  if (k === "c" || k === "patience" || k === "pat") return "C";
  if (k === "d" || k === "formality" || k === "for") return "D";
  return "";
}

function readPiTarget(body, role) {
  const src = body && typeof body === "object" ? body : {};
  const candidates = [
    src.piJobTarget, src.piTarget, src.jobTargetBands, src.pi,
    src.jobTarget, role.piJobTarget, role.piTarget, role.jobTargetBands,
  ];
  if (role.jobTarget && typeof role.jobTarget === "object") candidates.push(role.jobTarget);
  if (src.definition && src.definition.piJobTarget) candidates.push(src.definition.piJobTarget);

  const factors = { A: null, B: null, C: null, D: null };
  let found = false;
  let summary = "";

  for (const cand of candidates) {
    if (!cand) continue;
    if (typeof cand === "string") {
      if (!summary) summary = cand.trim();
      continue;
    }
    if (typeof cand !== "object") continue;
    if (typeof cand.summary === "string" && cand.summary.trim()) summary = cand.summary.trim();
    if (typeof cand.sentence === "string" && cand.sentence.trim()) summary = cand.sentence.trim();
    if (typeof cand.jobTarget === "string" && cand.jobTarget.trim() && !summary) summary = cand.jobTarget.trim();

    const bag = cand.factors && typeof cand.factors === "object" ? cand.factors : cand;
    if (Array.isArray(cand.factors)) {
      cand.factors.forEach((row) => {
        const key = factorKey(row && (row.id || row.factor || row.key || row.name));
        const range = rangeOf(row);
        if (key && range) {
          factors[key] = range;
          found = true;
        }
      });
    }
    Object.keys(bag).forEach((key) => {
      const id = factorKey(key);
      const range = rangeOf(bag[key]);
      if (id && range) {
        factors[id] = range;
        found = true;
      }
    });
    ["A", "B", "C", "D"].forEach((id) => {
      const range = rangeOf(cand[id] || cand[id.toLowerCase()]);
      if (range) {
        factors[id] = range;
        found = true;
      }
    });
  }

  if (!found && src.pi === false) return null;
  if (!found) return summary ? { summary, factors: null } : null;
  ["A", "B", "C", "D"].forEach((id) => {
    if (!factors[id]) factors[id] = { low: -0.5, high: 0.5 };
  });
  return { summary, factors };
}

const PI_META = {
  A: { name: "Dominance", low: "Collaborative", high: "Independent" },
  B: { name: "Extraversion", low: "Reserved", high: "Sociable" },
  C: { name: "Patience", low: "Driving", high: "Steady" },
  D: { name: "Formality", low: "Flexible", high: "Precise" },
};

const PI_WATCH = {
  A: {
    low: {
      gap: "More Collaborative than the target",
      watch: "May find it harder to deliver criticism or hold a decision when others push back.",
      coach: "Name the decision they own, and back them when they hold the line.",
      question: "Tell me about a decision you had to make when nobody was there to ask.",
      listen: "Made the call, told people, and owned how it turned out.",
      concern: "Waited, or handed it to someone else.",
    },
    high: {
      gap: "More Independent than the target",
      watch: "May go their own way after the team has already chosen a direction.",
      coach: "Write the scope of the seat down, and ask them to say disagreement once, then back the plan.",
      question: "Tell me about a time your team went a direction you disagreed with. What did you do?",
      listen: "Said it once, plainly, then backed the plan.",
      concern: "Worked around it, or is still arguing the point.",
    },
  },
  B: {
    low: {
      gap: "More Reserved than the target",
      watch: "May keep a concern to themselves when the seat needs a short, clear update.",
      coach: "Ask for a two-line update at a set time, so silence is not the default.",
      question: "Tell me about a time you had to speak up in a group that did not ask for your view.",
      listen: "Said the point plainly, then stopped.",
      concern: "Waited to be asked, or stayed quiet.",
    },
    high: {
      gap: "More Sociable than the target",
      watch: "May lose focus on the technical work when the room gets talkative.",
      coach: "Put the hardest quiet work first, and set one time of day for questions.",
      question: "Tell me about a stretch when you worked alone, with nobody to talk it through. What did you do?",
      listen: "Stayed on it, and can say what kept them focused.",
      concern: "Went looking for company, and the work slipped.",
    },
  },
  C: {
    low: {
      gap: "More Driving than the target",
      watch: "May rush a repeat task or skip a step to keep moving.",
      coach: "Hand over the checklist in order, and review the last items of the day with them.",
      question: "Tell me about a time you had to wait on someone else before you could finish. What did you do?",
      listen: "Used the wait well, and still did the steps in order.",
      concern: "Skipped ahead, or took it over.",
    },
    high: {
      gap: "More Steady than the target",
      watch: "May hold a familiar pace when the seat needs a faster change.",
      coach: "Name the one change that matters this week, and check it in the weekly 1:1.",
      question: "Tell me about a time the plan changed in the middle of the work. What did you do first?",
      listen: "Adjusted the order and told the people affected.",
      concern: "Kept the old plan and hoped it would settle.",
    },
  },
  D: {
    low: {
      gap: "More Flexible than the target",
      watch: "May skip a written step when the work feels routine.",
      coach: "Follow up on the record, not just the finished work.",
      question: "Tell me about a job you had to finish down to the last detail. What did the end of it take?",
      listen: "Can name the last steps, and checked their own work.",
      concern: "Somebody else cleaned it up.",
    },
    high: {
      gap: "More Precise than the target",
      watch: "May slow the work to be sure, when the seat also needs it on time.",
      coach: "Agree the done line and the clock before the work starts.",
      question: "Tell me about a time you had to finish careful work against a deadline. What did you do?",
      listen: "Named the standard and the time, and hit both.",
      concern: "Missed the clock, or dropped the standard.",
    },
  },
};

function piWatchRows(pi) {
  if (!pi || !pi.factors) return [];
  const rows = [];
  ["A", "B", "C", "D"].forEach((id) => {
    const range = pi.factors[id];
    const mid = (range.low + range.high) / 2;
    const side = mid >= 0 ? "high" : "low";
    const pack = PI_WATCH[id][side];
    rows.push({
      id,
      name: PI_META[id].name,
      lowLabel: PI_META[id].low,
      highLabel: PI_META[id].high,
      range,
      ...pack,
    });
  });
  return rows;
}

function sigmaPct(value) {
  const clamped = Math.max(-3, Math.min(3, value));
  return ((clamped + 3) / 6) * 93.8 + 3.1;
}

function questionFrom(raw, fallbackProves) {
  if (!raw) return null;
  if (typeof raw === "string") {
    return {
      proves: fallbackProves || "The seat",
      gate: false,
      q: raw,
      probe: "Tell me about one specific time.",
      strong: "A specific, recent story that is clearly theirs.",
      mixed: "A real story, but vague, old, or shared credit.",
      concern: "No example after probing, or a red flag.",
    };
  }
  const q = firstText(raw.q, raw.question, raw.text);
  if (!q) return null;
  const green = asList(raw.green || raw.strong);
  const listen = asList(raw.listenFor);
  const red = asList(raw.red || raw.watchFor || raw.concern);
  return {
    proves: firstText(raw.proves, raw.name, raw.purpose, fallbackProves, "The seat"),
    gate: raw.gate === true,
    q,
    probe: firstText(raw.probe, raw.probes && raw.probes[0], "What did you do, step by step?"),
    strong: firstText(raw.strong, green[0], listen[0], raw.listenFor, "A specific, recent story that is clearly theirs."),
    mixed: firstText(raw.mixed, raw.mediocrity, green[1], listen[1], "A real story, but vague, old, or shared credit."),
    concern: firstText(raw.concern, red[0], raw.watchFor, "No example after probing, or a red flag."),
  };
}

function roleQuestionsOf(body, role, scorecard) {
  const src = body && typeof body === "object" ? body : {};
  const raw = []
    .concat(Array.isArray(src.role_questions) ? src.role_questions : [])
    .concat(Array.isArray(src.roleQuestions) ? src.roleQuestions : [])
    .concat(Array.isArray(scorecard.competencies) ? scorecard.competencies : [])
    .concat(Array.isArray(role.competencies) ? role.competencies : [])
    .concat(Array.isArray(scorecard.outcomes) ? scorecard.outcomes : []);
  const out = [];
  raw.forEach((item) => {
    if (item && typeof item === "object" && Array.isArray(item.questions) && item.questions.length) {
      item.questions.forEach((q) => {
        const mapped = questionFrom(typeof q === "string" ? { question: q, name: item.name, green: item.green, red: item.red, gate: item.gate } : { ...q, name: item.name, gate: item.gate || q.gate }, item.name);
        if (mapped) out.push(mapped);
      });
      return;
    }
    const mapped = questionFrom(item);
    if (mapped) out.push(mapped);
  });
  const seen = new Set();
  const unique = [];
  out.forEach((q) => {
    const key = q.q.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    unique.push(q);
  });
  while (unique.length < 5) {
    unique.push(questionFrom("Tell me about a time you owned a miss on this kind of work. What did you do next?", "Own the work"));
  }
  if (!unique.some((q) => q.gate)) {
    unique[0].gate = true;
    if (unique[1]) unique[1].gate = true;
  }
  return unique.slice(0, 8);
}

function valuesOf(body, role) {
  const src = body && typeof body === "object" ? body : {};
  const list = Array.isArray(src.values) && src.values.length
    ? src.values
    : (Array.isArray(role.values) ? role.values : []);
  return adaptValues(list).slice(0, 6).map((v, i) => {
    const qs = Array.isArray(v.hiringQuestions) && v.hiringQuestions.length
      ? v.hiringQuestions
      : (v.question ? [{ question: v.question, listenFor: (v.excellence && v.excellence[0]) || "", watchFor: (v.antiValue && v.antiValue[0]) || "" }] : []);
    while (qs.length < 1) {
      qs.push({
        question: "Tell me about a time you lived " + (v.name || "this value") + ".",
        listenFor: (v.excellence && v.excellence[0]) || "A specific story with a clear action.",
        watchFor: (v.antiValue && v.antiValue[0]) || "A vague story with no action.",
      });
    }
    return {
      letter: String.fromCharCode(65 + i),
      name: firstText(v.name, "Core value"),
      lens: firstText(v.decisionLens, v.definition, "Does this match how we work?"),
      questions: qs.slice(0, 2).map((q) => ({
        q: firstText(q.question, q.q),
        listen: firstText(q.listenFor, q.listen, (v.excellence && v.excellence[0]) || "A specific story."),
        watch: firstText(q.watchFor, q.watch, (v.antiValue && v.antiValue[0]) || "No example after probing."),
      })),
      strong: firstText(v.excellence && v.excellence[0], "A specific, recent story that is clearly theirs."),
      mixed: firstText(v.mediocrity && v.mediocrity[0], "A real story, but vague, old, or shared credit."),
      concern: firstText(v.antiValue && v.antiValue[0], "No example after probing, or a red flag."),
    };
  });
}

function adSections(jobad, seatTitle, company) {
  if (jobad && Array.isArray(jobad.sections) && jobad.sections[0] && jobad.sections[0].n) {
    return {
      headline: firstText(jobad.headline, "Now hiring: " + seatTitle + " | " + company),
      sections: jobad.sections,
    };
  }
  const s = jobad && jobad.sections && typeof jobad.sections === "object" ? jobad.sections : {};
  const why = s.why || {};
  const role = s.role || {};
  const candidate = s.candidate || {};
  const values = s.values || {};
  const cta = s.cta || {};
  const sections = [];
  if (why.headline || why.body) {
    sections.push({ n: "The hook", h: "", p: [why.headline, why.body].filter(Boolean), why: "It opens on the work, not on a list of duties.", keep: "Keep it real. Use a moment from this seat." });
  }
  if (asList(role.responsibilities).length) {
    sections.push({ n: "The work", h: "What you'll actually do", b: asList(role.responsibilities), why: "Each line is a piece of the seat.", keep: "List only what this seat really owns." });
  }
  if (asList(role.expectations).length) {
    sections.push({ n: "The scoreboard", h: "How you'll know you're winning", b: asList(role.expectations), why: "Good people want to know how they are measured.", keep: "Keep at least two numbers." });
  }
  if (asList(values.values).length || values.intro) {
    sections.push({ n: "The company", h: "How we operate", p: [values.intro].filter(Boolean), b: (values.values || []).map((v) => firstText(v.name, v) + (v.line ? ": " + v.line : "")), why: "It names the values the interview will test.", keep: "Only promise what the team already does." });
  }
  if (asList(candidate.youThrive).length || candidate.summary) {
    sections.push({ n: "For you", h: "This role is for you if...", p: [candidate.summary].filter(Boolean), b: asList(candidate.youThrive), why: "It pulls the right people in.", keep: "Keep it short." });
  }
  if (role.payRange || asList(role.benefits).length) {
    sections.push({ n: "Pay and details", h: "Pay and details", p: [role.payRange, asList(role.benefits).join(", ")].filter(Boolean), why: "Pay is the first thing many applicants look for.", keep: "Check the pay line with YourHRCoach before you post." });
  }
  if (cta.cta) {
    sections.push({ n: "How to apply", h: "How to apply", p: [cta.cta], why: "One clear next step.", keep: "Leave one question in the application." });
  }
  if (!sections.length) {
    sections.push(
      { n: "The hook", h: "", p: ["This seat exists to do the work the customer actually feels."], why: "It opens on the work.", keep: "Keep it real." },
      { n: "The work", h: "What you'll actually do", b: ["Own the weekly numbers for this seat", "Write down what happened", "Ask for help early"], why: "Each line is a piece of the seat.", keep: "List only what this seat owns." },
      { n: "How to apply", h: "How to apply", p: ["In three sentences or less, tell us about a problem you caught before it got expensive."], why: "One question tests care and clarity.", keep: "Leave the limit in." },
    );
  }
  return {
    headline: firstText(jobad.headline, why.headline, "Now hiring: " + seatTitle + " | " + company),
    sections,
  };
}

function workOf(body, seatTitle) {
  const src = body && typeof body === "object" ? body : {};
  const work = src.work && typeof src.work === "object" ? src.work : {};
  const lines = Array.isArray(work.lines) ? work.lines : [];
  const mapped = lines.map((line) => ({
    look: firstText(line.look, line.name, "The work"),
    gate: line.gate === true,
    strong: firstText(line.strong, "Does the step and can say why."),
    concern: firstText(line.concern, "Skips the step, or cannot explain it."),
  }));
  while (mapped.length < 6) {
    const defaults = [
      { look: "Works safely", gate: true, strong: "Stops and checks before the risky step", concern: "Pushes through without the check" },
      { look: "Asks before acting", strong: "Asks two or more useful questions", concern: "Goes straight to a guess" },
      { look: "Works in order", strong: "Does the steps in a clear order", concern: "Jumps around and skips a step" },
      { look: "Explains it plainly", strong: "You could repeat the answer back", concern: "Jargon, or silence" },
      { look: "Holds the standard", strong: "Names what good looks like", concern: "Agrees to a weaker finish" },
      { look: "Leaves it clean", strong: "The space is as they found it", concern: "Walks away from the mess" },
    ];
    mapped.push(defaults[mapped.length]);
  }
  if (!mapped.some((line) => line.gate)) mapped[0].gate = true;
  return {
    title: firstText(work.title, "Work sample"),
    minutes: firstText(work.minutes, "20"),
    why: firstText(work.why, "Watching someone do a piece of the job tells you more than talking about it."),
    tell: firstText(work.tell, "This is a piece of the real work. Talk out loud as you go. How you get there matters more than how fast."),
    card_lead: firstText(work.card_lead, "You are doing a piece of the " + seatTitle + " work today. Keep this card in front of you."),
    facts: asList(work.facts).length ? asList(work.facts) : ["Use the tools in front of you.", "Say what you are checking, and why.", "When you are ready, tell us what you found."],
    caller: Array.isArray(work.caller) && work.caller.length ? work.caller : [["Open with", "Walk me through what you see."], ["Push once", "Can you just skip that step?"], ["Stop", "At time, or when they finish."]],
    lines: mapped.slice(0, 6),
  };
}

function readSeatPayload(body) {
  const src = body && typeof body === "object" ? body : {};
  const role = roleOf(src);
  const definition = definitionOf(src, role);
  const jobad = jobAdOf(src);
  const scorecard = scorecardOf(src, role);
  const ctx = src.ctx && typeof src.ctx === "object" ? src.ctx : {};
  const brandIn = {
    ...(src.branding || {}),
    ...(src.brand || {}),
    branding: src.branding || (src.brand && src.brand.branding) || src.brand || {},
    vocabulary: src.vocabulary || (src.brand && src.brand.vocabulary) || (src.branding && src.branding.vocabulary),
    clientName: firstText(src.company, src.name, ctx.company, src.brand && src.brand.clientName, src.branding && src.branding.clientName),
    code: src.code || "",
  };
  if (src.showRacPoweredBy === true || src.isRacDirectClient === true || (src.branding && (src.branding.showRacPoweredBy || src.branding.isRacDirectClient))) {
    brandIn.poweredBy = "Powered by Ready Aim Climb";
    brandIn.branding = { ...brandIn.branding, poweredBy: "Powered by Ready Aim Climb" };
  }
  if (src.usePinnacleTerms === true || src.pinnacleEnabled === true) brandIn.vocabulary = "pinnacle";
  const brand = resolveDeckBrand(brandIn, { company: brandIn.clientName });
  const company = firstText(brand.clientName, src.company, "Client");
  const seatTitle = firstText(
    src.seat && src.seat.title,
    typeof src.seat === "string" ? src.seat : "",
    role.title, role.name, ctx.role, definition.role, "Open seat",
  );
  const goal = definition.primaryGoal && typeof definition.primaryGoal === "object" ? definition.primaryGoal : {};
  // The number is the big part of a gauge, and its name sits under it.
  const gauges = (list) => pairList(Array.isArray(list) ? list.map((k) => (k && typeof k === "object" && !Array.isArray(k) && text(k.target) && text(k.metric) ? [k.target, k.metric] : k)) : list);
  const kpis = gauges(definition.winTheWeekKpis || role.winTheWeekKpis || (src.seat && src.seat.board));
  const obsessions = pairList(definition.obsessionsFull || role.obsessionsFull || (src.seat && src.seat.obsessions));
  const never = asList((src.seat && src.seat.never) || definition.never || role.never);
  const fit = asList((src.seat && src.seat.fit) || definition.whatGreatLooksLike || role.whatGreatLooksLike);
  const values = valuesOf(src, role);
  const questions = roleQuestionsOf(src, role, scorecard);
  const pi = readPiTarget(src, role);
  const hasPi = !!(pi && pi.factors);
  const vocab = vocabularyOf(brand.vocabulary);
  const pinnacle = vocab === "pinnacle";
  const roleLead = firstText(src.role_lead, src.roleLead, role.ownerTitle, "Hiring manager");
  const valuesLead = firstText(src.values_lead, src.valuesLead, "Owner");
  const screenQ = firstText(
    src.screen && src.screen.question,
    "In three sentences or less, tell us about a problem you caught before it got expensive.",
  );

  return {
    raw: src,
    brand,
    company: cleanCopy(company),
    short: cleanCopy(firstText(src.short, company.split(/\s+/)[0], company)),
    seatTitle: cleanCopy(seatTitle),
    coverLines: (src.seat && Array.isArray(src.seat.cover_lines) && src.seat.cover_lines.length)
      ? src.seat.cover_lines.map(cleanCopy)
      : cleanCopy(seatTitle).split(/\s+/).reduce((lines, word) => {
        if (!lines.length || (lines[lines.length - 1] + " " + word).length > 14) lines.push(word);
        else lines[lines.length - 1] += " " + word;
        return lines;
      }, []),
    purpose: cleanCopy(firstText(src.seat && src.seat.purpose, definition.rolePurpose, role.rolePurpose, "Do the work this seat owns, to the standard the customer feels.")),
    goal: cleanCopy(firstText(src.seat && src.seat.goal, goal.target, goal.line, kpis[0] && kpis[0][0], "The weekly standard")),
    goalLabel: cleanCopy(firstText(src.seat && src.seat.goal_label, goal.line, goal.timeframe, kpis[0] && kpis[0][1], "for this seat")),
    board: (kpis.length ? kpis : [["1", "clear weekly number"]]).slice(0, 5).map((pair) => [cleanCopy(pair[0]), cleanCopy(pair[1] || "owned by this seat")]),
    boardLabel: pinnacle ? "Win the Week: the numbers this seat owns" : "The Gauges: the numbers this seat owns",
    leversLabel: pinnacle ? "Three obsessions" : "The Right Levers",
    levers: (obsessions.length ? obsessions : [["Own the work", "Finish what this seat starts."], ["Tell the truth", "Say the miss early."], ["Leave it usable", "The next person can act without asking."]]).slice(0, 3).map((pair) => [cleanCopy(pair[0]), cleanCopy(pair[1] || "")]),
    never: (never.length ? never : ["Never skip the check this seat is hired to do.", "Never leave a miss for the next person to find."]).slice(0, 4).map(cleanCopy),
    fit: (fit.length ? fit : ["Asks what happened, then acts", "Writes notes a stranger could use", "Calls for help early"]).slice(0, 4).map(cleanCopy),
    reality: cleanCopy(firstText(src.seat && src.seat.reality, "Read the weekly numbers before you hire. Agree the month-one number before you make an offer.")),
    values,
    questions,
    work: workOf(src, seatTitle),
    ad: adSections(jobad, seatTitle, company),
    screenQuestion: cleanCopy(screenQ),
    phone: Array.isArray(src.phone && src.phone.questions) ? src.phone.questions : [
      ["The seat", "What made you apply for this role specifically?", "Mentions the work or a line in the ad.", "Only the pay."],
      ["The not-for-you list", "Our ad listed who this is not for. Which one has been closest to true for you, and what did you do about it?", "Owns one.", "None of them."],
      ["The standard", "Tell me about the last job where someone checked your work. What were they checking for?", "Knows the standard.", "Was never checked, and never asked."],
      ["The basics", "Here is the schedule, the location, and the pay: [read them]. Does that work for you?", "A clear yes.", "Hedges on the start time or the pay."],
      ["Their questions", "What questions do you have for me?", "Asks about the work.", "Has none."],
    ],
    references: Array.isArray(src.references) && src.references.length ? src.references : [
      ["What was their role, and when did you work together?", "Matches what you were told."],
      ["What standard was their work checked against, and how did they do?", "A real answer, not a guess."],
      ["Tell me about a time they stopped work because it was not right.", "A story."],
      ["When it got busy, what happened to their records?", "A specific habit."],
      ["We want to understand [the area you marked down]. Tell me about a time you saw it up close.", "A story, not an adjective."],
      ["Would you put them on this same work again? Why?", "A clear yes or no, with a reason."],
    ],
    ninety: Array.isArray(src.ninety) && src.ninety.length ? src.ninety : [
      ["Days 1 to 30", "Learn", "Beside a trainer", ["Learns the standard", "Asks early", "Writes the record"]],
      ["Days 31 to 60", "Apply", "Most of the weekly load", ["Runs the work with fewer checks", "Hits the first weekly number", "Brings one miss to the 1:1"]],
      ["Days 61 to 90", "Contribute", "The full weekly numbers", ["Owns the seat", "Coaches from the marks", "Sits for the 90-day review"]],
    ],
    roleLead: cleanCopy(roleLead),
    valuesLead: cleanCopy(valuesLead),
    pi,
    hasPi,
    piRows: hasPi ? piWatchRows(pi) : [],
    pinnacle,
    assessmentLabel: lex(vocab, "assessment"),
    rac: !!brand.poweredBy,
    vocabulary: vocab,
  };
}

module.exports = {
  readSeatPayload,
  cleanCopy,
  PI_META,
  sigmaPct,
  firstText,
  text,
};
