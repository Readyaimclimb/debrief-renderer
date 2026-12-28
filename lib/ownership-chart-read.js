// Normalize one Results Ownership Chart payload for both views.
// Auto-derives shared owners and the Still to settle strip.

const {
  text, firstText, statusOf, capList, pinnacleOn, racOn, themeTokens, companyOf,
} = require("./seat-tools-safe.js");

const DEFAULT_BUCKETS = [
  { id: "get-work", number: "01", icon: "handshake", name: "Get work", tagline: "Generate demand. Win profitable business." },
  { id: "do-work", number: "02", icon: "hard-hat", name: "Do work", tagline: "Deliver accurately, safely, and on time." },
  { id: "get-paid", number: "03", icon: "trending-up", name: "Get paid", tagline: "Protect profit, cash flow, and clarity." },
];

const DISPLAY_NAMES = {
  sales: "Sales leadership",
  operations: "Operations and fulfillment",
  office: "Office management",
};

function ownerName(value) {
  if (value && typeof value === "object") return firstText(60, value.name, value.owner, value.person);
  return text(value, 60);
}

function ownerNote(value, fallback) {
  if (value && typeof value === "object") return firstText(80, value.note, value.tag, fallback);
  return text(fallback, 80);
}

function ownerStatus(value, fallback) {
  if (value && typeof value === "object") return statusOf(value.status, fallback || "filled");
  return statusOf(fallback, "filled");
}

function isPlaceholderOwner(name) {
  const n = text(name, 60).toLowerCase();
  return !n || n === "open" || n === "to be confirmed" || n === "tbd" || n === "unassigned";
}

function ownerKey(name) {
  if (isPlaceholderOwner(name)) return "";
  return text(name, 60).toLowerCase();
}

function unsettled(status) {
  return status === "open" || status === "interim" || status === "confirm";
}

function settleNote(status, note, owner) {
  if (note) return note;
  if (status === "open") return owner && !isPlaceholderOwner(owner) ? owner : "Needs an owner";
  if (status === "interim") return owner ? owner + " is covering" : "Covered for now";
  if (status === "confirm") return "Scope to confirm";
  return "Still to settle";
}

function readBucket(item, index) {
  const fallback = DEFAULT_BUCKETS[index] || DEFAULT_BUCKETS[0];
  const src = item && typeof item === "object" ? item : {};
  return {
    id: firstText(40, src.id, fallback.id),
    number: firstText(4, src.number, fallback.number),
    icon: firstText(40, src.icon, fallback.icon),
    name: firstText(40, src.name, fallback.name),
    tagline: firstText(80, src.tagline, src.summary, fallback.tagline),
  };
}

function readFunction(item, index) {
  const src = item && typeof item === "object" ? item : {};
  const id = firstText(40, src.id, "function-" + (index + 1));
  const owner = src.owner;
  return {
    id,
    icon: firstText(40, src.icon, "flag"),
    name: firstText(60, src.name, src.title, "Function"),
    displayName: firstText(60, src.displayName, src.name, DISPLAY_NAMES[id], "Function"),
    tagline: firstText(80, src.tagline, src.mission),
    owner: ownerName(owner) || "Open",
    ownerNote: ownerNote(owner, src.note),
    status: ownerStatus(owner, src.status || (isPlaceholderOwner(ownerName(owner)) ? "open" : "filled")),
    mission: firstText(240, src.mission, src.summary),
    summary: firstText(120, src.summary, src.mission),
    responsibilities: capList(src.responsibilities, 8).map((x) => text(x, 120)).filter(Boolean),
    bucket: firstText(40, src.bucket, "get-work"),
  };
}

function readSeat(item, index) {
  const src = item && typeof item === "object" ? item : {};
  const owner = ownerName(src.owner) || (statusOf(src.status, "filled") === "open" ? "Open" : "To be confirmed");
  const status = statusOf(src.status, isPlaceholderOwner(owner) ? "open" : "filled");
  const also = src.alsoInBucketItem && typeof src.alsoInBucketItem === "object" ? src.alsoInBucketItem : null;
  return {
    id: firstText(40, src.id, "seat-" + (index + 1)),
    title: firstText(80, src.title, src.name, "Seat"),
    owner,
    status,
    functionId: firstText(40, src.functionId, src.function),
    bucket: firstText(40, src.bucket, "do-work"),
    summary: firstText(140, src.summary, src.mission),
    responsibilities: capList(src.responsibilities, 8).map((x) => text(x, 120)).filter(Boolean),
    note: firstText(80, src.note, src.tag),
    alsoInBucket: firstText(40, src.alsoInBucket),
    alsoInBucketItem: also ? {
      title: firstText(80, also.title, also.name, src.title),
      summary: firstText(140, also.summary, also.text),
    } : null,
  };
}

function readLeader(item, index) {
  const src = item && typeof item === "object" ? item : {};
  const owner = ownerName(src.owner) || "Open";
  const status = statusOf(src.status, isPlaceholderOwner(owner) ? "open" : "filled");
  return {
    role: firstText(80, src.role, src.title, index === 0 ? "CEO" : "Second-in-Command"),
    owner,
    status,
    note: firstText(80, src.note, src.tag),
    summary: firstText(180, src.summary, src.mission),
    responsibilities: capList(src.responsibilities, 8).map((x) => text(x, 120)).filter(Boolean),
  };
}

function bucketNumber(buckets, id) {
  const hit = buckets.find((b) => b.id === id);
  return hit ? hit.number : "";
}

function readOwnershipChart(body) {
  const src = body && typeof body === "object" ? body : {};
  const chart = src.chart && typeof src.chart === "object" ? src.chart : src;
  const company = companyOf({ ...src, ...chart, company: chart.company || src.company });
  const pinnacle = pinnacleOn(src) || pinnacleOn(chart);
  const rac = racOn(src) || racOn(chart);
  const tokens = themeTokens(src);
  const viewRaw = text(src.view || chart.view, 40).toLowerCase();
  const view = (viewRaw === "six-functions" || viewRaw === "six" || viewRaw === "functions" || viewRaw === "tabloid")
    ? "six-functions"
    : "three-buckets";

  const bucketsIn = capList(chart.buckets, 3);
  const buckets = [0, 1, 2].map((i) => readBucket(bucketsIn[i], i));

  const leadership = capList(chart.leadership, 4).map(readLeader);
  if (!leadership.length) {
    leadership.push({
      role: "CEO",
      owner: "Open",
      status: "open",
      note: "Needs an owner",
      summary: "Vision, strategy, and owner decisions",
      responsibilities: ["Set direction", "Hold the standard"],
    });
  }

  const functions = capList(chart.functions, 6).map(readFunction);
  const seats = capList(chart.seats, 60).map(readSeat);

  const counts = {};
  seats.forEach((seat) => {
    const key = ownerKey(seat.owner);
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });

  seats.forEach((seat) => {
    const key = ownerKey(seat.owner);
    const multi = !!(key && counts[key] >= 2);
    const extra = !!(seat.alsoInBucket || seat.alsoInBucketItem);
    seat.shared = multi || extra;
    if (seat.shared && !seat.note) {
      if (seat.alsoInBucket) seat.note = "Also in " + (bucketNumber(buckets, seat.alsoInBucket) || seat.alsoInBucket);
      else {
        const other = seats.find((s) => s !== seat && ownerKey(s.owner) === key);
        seat.note = other ? "Also " + other.title : "Two seats";
      }
    }
  });

  const extraRows = [];
  seats.forEach((seat) => {
    if (!seat.alsoInBucketItem || !seat.alsoInBucket) return;
    extraRows.push({
      id: seat.id + "-also",
      title: seat.alsoInBucketItem.title,
      owner: seat.owner,
      status: seat.status,
      functionId: seat.functionId,
      bucket: seat.alsoInBucket,
      summary: seat.alsoInBucketItem.summary,
      responsibilities: [],
      note: "Also in " + (bucketNumber(buckets, seat.bucket) || seat.bucket),
      shared: true,
      extra: true,
    });
  });

  const across = functions.filter((fn) => fn.bucket === "all");
  const stillToSettle = [];
  const seenSettle = new Set();
  function pushSettle(title, note) {
    const key = text(title, 60).toLowerCase();
    if (!key || seenSettle.has(key)) return;
    seenSettle.add(key);
    stillToSettle.push({ title, note });
  }
  leadership.forEach((lead) => {
    if (!unsettled(lead.status)) return;
    pushSettle(lead.role, settleNote(lead.status, lead.note, lead.owner));
  });
  functions.forEach((fn) => {
    if (!unsettled(fn.status)) return;
    pushSettle(fn.displayName || fn.name, settleNote(fn.status, fn.ownerNote, fn.owner));
  });
  seats.forEach((seat) => {
    if (!unsettled(seat.status)) return;
    pushSettle(seat.title, settleNote(seat.status, seat.note, seat.owner));
  });
  capList(chart.specialAssignments, 8).forEach((item) => {
    const srcItem = item && typeof item === "object" ? item : { name: item };
    const status = statusOf(srcItem.status, isPlaceholderOwner(ownerName(srcItem.owner)) ? "open" : "filled");
    if (!unsettled(status)) return;
    pushSettle(
      firstText(60, srcItem.name, srcItem.title, "Assignment"),
      settleNote(status, firstText(80, srcItem.note), ownerName(srcItem.owner)),
    );
  });

  const specialAssignments = capList(chart.specialAssignments, 8).map((item) => {
    const srcItem = item && typeof item === "object" ? item : { name: item };
    const owner = ownerName(srcItem.owner) || "To be confirmed";
    return {
      name: firstText(60, srcItem.name, srcItem.title, "Assignment"),
      owner,
      note: firstText(80, srcItem.note),
      status: statusOf(srcItem.status, isPlaceholderOwner(owner) ? "open" : "filled"),
    };
  });

  const principles = capList(chart.principles, 8).map((x) => text(x, 140)).filter(Boolean);
  const growth = chart.growthImpact && typeof chart.growthImpact === "object" ? chart.growthImpact : {};

  const resultCount = functions.filter((fn) => fn.bucket !== "all").length + seats.length + extraRows.length;

  return {
    company,
    view,
    buckets,
    leadership,
    functions,
    seats,
    extraRows,
    across,
    stillToSettle: stillToSettle.slice(0, 8),
    specialAssignments,
    principles: principles.length ? principles : [
      "One accountable owner for each result",
      "Clear decision rights and escalation paths",
      "Functional owners keep their defined work",
    ],
    growthImpact: {
      value: firstText(16, growth.value, growth.metric),
      text: firstText(180, growth.text, growth.caption),
    },
    pinnacle,
    rac,
    tokens,
    dense: resultCount >= 14,
    vocab: {
      chartTitle: pinnacle ? "Results ownership" : "Org chart",
      chartName: pinnacle ? "Results Ownership Chart" : "Org Chart (Who Owns What)",
      pinnacleLabel: pinnacle ? "Our pinnacle" : "Our North Star",
    },
  };
}

module.exports = { readOwnershipChart, ownerKey, isPlaceholderOwner };
