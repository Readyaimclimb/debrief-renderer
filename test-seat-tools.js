// Know Your Role Card and Results Ownership Chart checks. Builds HTML only.
// Fixtures are fictional Summit Ridge Equipment. No real client names or numbers.

const { buildRoleCardHTML } = require("./assemble-role-card.js");
const { buildOwnershipChartHTML, readOwnershipChart, rankedLeaders } = require("./assemble-ownership-chart.js");
const { safeLogo, hexColor, esc } = require("./lib/seat-tools-safe.js");

let passed = 0;
let failed = 0;

function ok(name, cond, detail) {
  if (cond) {
    passed += 1;
    console.log("  ok   " + name);
  } else {
    failed += 1;
    console.log("  FAIL " + name + (detail ? " :: " + detail : ""));
  }
}

function includes(html, needle) {
  return String(html || "").includes(needle);
}

function banned(html, label) {
  ok(label + " has no em dash", !includes(html, "\u2014") && !includes(html, "\u2013"));
  ok(label + " has no candidate score", !/\b([1-5]\s*\/\s*5|score[d]?\s+\d|out of 10)\b/i.test(html));
  ok(label + " has no verdict or rank", !/\b(verdict|ranked #|hire recommendation)\b/i.test(html));
  ok(label + " has no real-client leak", !/Brilliant Equipment|Nick Yaws|Trisha|Shaggy|Faith Wade/i.test(html));
}

const BRAND = {
  brandDeep: "#1b3a4b",
  brandAccent: "#d97706",
  brandText: "#0f5f8a",
  logo: "data:image/png;base64,SUMMITLOGOAAA",
};

function filledCard(overrides) {
  return {
    company: "Summit Ridge Equipment",
    branding: BRAND,
    vocabulary: "pinnacle",
    pinnacleEnabled: true,
    seat: "Inside Sales Lead",
    facts: [
      { label: "In this seat", value: "Riley Hart", status: "filled" },
      { label: "Bucket", value: "Get Work · Sales" },
      { label: "Reports to", value: "Morgan Ellis" },
      { label: "Day to day with", value: "Casey Nguyen" },
    ],
    goal: { type: "number", status: "set", value: "$1.8M", caption: "closed revenue in 12 months" },
    purpose: "Own the quote-to-order path. Protect margin and turn open quotes into repeat accounts.",
    metrics: [
      { value: "$150K", label: "monthly sales goal" },
      { value: "0", label: "preventable returns" },
      { value: "18+", label: "quotes sent a week" },
      { value: "72%", label: "calls that become sales" },
      { value: "40", label: "follow-ups a week" },
    ],
    obsessions: [
      { title: "Quote speed and accuracy", text: "Every quote is correct, clear, and sent the same day." },
      { title: "Relentless follow-up", text: "No open quote goes quiet without a next step." },
      { title: "Product confidence", text: "Match the right machine to the job the first time." },
    ],
    responsibilities: [
      "Prepare accurate customer quotes",
      "Follow up on every open quote",
      "Protect margin while winning the work",
      "Hand clean orders to operations",
    ],
    playbooks: ["Quote preparation", "Quote follow-up", "Order entry", "Account care"],
    decisions: [
      { tone: "own", title: "You decide", note: "No need to ask", items: ["Daily quote work", "Routine follow-up"] },
      { tone: "coordinate", title: "Take it to Casey", note: "When work gets stuck", items: ["Handoffs that stall"] },
      { tone: "escalate", title: "Take it to Morgan", note: "When it is above the seat", items: ["Price outside the book"] },
    ],
    worksWith: ["Sales", "Warehouse", "Office", "Finance"],
    great: [
      "Quotes go out the same day",
      "Follow-up is written down",
      "Margin holds on every order",
    ],
    statement: "The Inside Sales Lead creates revenue through steady follow-up and clean handoffs.",
    reviewQuestions: [
      "Is the result you own clear?",
      "Which decisions could you own now?",
      "Where does work stall with another seat?",
      "What do you need to hit the weekly numbers?",
      "What on this card should change?",
    ],
    ...overrides,
  };
}

function openCard() {
  return filledCard({
    seat: "Second-in-Command",
    facts: [
      { label: "In this seat", value: "Open", status: "open" },
      { label: "Scope", value: "Company-wide" },
      { label: "Reports to", value: "Morgan Ellis" },
      { label: "Works across", value: "All three buckets" },
    ],
    goal: {
      type: "text",
      status: "proposed",
      value: "Make Summit Ridge dependable without daily owner rescue.",
      caption: "Hit the plan. Finish weekly commitments. Cut routine escalations.",
    },
    metrics: [
      { value: "90%+", label: "commitments done on time" },
      { value: "100%", label: "weekly numbers ready" },
      { value: "100%", label: "off-track items owned" },
      { value: "90%+", label: "blockers cleared on time" },
      { value: "100%", label: "coaching sessions held" },
      { value: "90%+", label: "playbook milestones met" },
    ],
  });
}

function seat(id, title, owner, bucket, functionId, extra) {
  return {
    id,
    title,
    owner,
    status: "filled",
    bucket,
    functionId,
    summary: title + " weekly work",
    responsibilities: ["Own the weekly result", "Write the handoff", "Ask early"],
    ...extra,
  };
}

function chartSix(overrides) {
  return {
    company: {
      name: "Summit Ridge Equipment",
      logo: BRAND.logo,
      purpose: "Keep crews working with equipment that shows up ready.",
      pinnacle: "Be the yard other dealers copy.",
      tagline: "Parts. People. Uptime.",
    },
    branding: BRAND,
    vocabulary: "pinnacle",
    view: "three-buckets",
    leadership: [
      { role: "CEO", owner: "Morgan Ellis", status: "filled", summary: "Vision, strategy, and owner decisions", responsibilities: ["Set direction", "Hold key accounts"] },
      { role: "General Manager", owner: "Open", status: "open", note: "Priority hire", summary: "Company execution and coordination", responsibilities: ["Run the weekly rhythm"] },
    ],
    functions: [
      { id: "sales", icon: "trending-up", name: "Sales leadership", tagline: "Drive profitable revenue", bucket: "get-work", summary: "Revenue and the sales team", owner: { name: "Morgan Ellis", note: "Interim", status: "interim" }, mission: "Win profitable work.", responsibilities: ["Pipeline", "Pricing"] },
      { id: "operations", icon: "hard-hat", name: "Operations", tagline: "Deliver on time", bucket: "do-work", summary: "Ready equipment, on time", owner: { name: "Open", note: "Seat is open", status: "open" }, mission: "Deliver ready machines.", responsibilities: ["Shop flow", "Quality"] },
      { id: "finance", icon: "scale", name: "Finance", tagline: "Protect cash", bucket: "get-paid", summary: "Cash and reporting", owner: { name: "Priya Shah", note: "Fractional", status: "filled" }, mission: "Keep cash clear.", responsibilities: ["Billing", "Forecast"] },
    ],
    seats: [
    seat("counter", "Parts Counter", "Riley Hart", "get-work", "sales"),
    seat("field", "Field Sales", "Jordan Hale", "get-work", "sales"),
    seat("shop", "Shop Lead", "Alex Romero", "do-work", "operations"),
    seat("yard", "Yard Lead", "Sam Okonkwo", "do-work", "operations", { status: "confirm", note: "Scope to confirm" }),
    seat("billing", "Billing Clerk", "Priya Shah", "get-paid", "finance"),
    seat("office", "Office Coordinator", "Casey Nguyen", "do-work", "operations"),
  ],
    specialAssignments: [
      { name: "Yard move", owner: "Morgan Ellis", status: "filled" },
      { name: "Rental desk", owner: "To be confirmed", status: "open" },
    ],
    ...overrides,
  };
}

function chartEighteen(overrides) {
  const base = chartSix();
  base.functions = base.functions.concat([
    { id: "marketing", icon: "megaphone", name: "Marketing", tagline: "Create demand", bucket: "get-work", summary: "Campaigns and leads", owner: { name: "Lee Park", note: "Fractional", status: "filled" }, mission: "Fill the pipeline.", responsibilities: ["Campaigns"] },
    { id: "office", icon: "clipboard-check", name: "Office administration", tagline: "Keep the day moving", bucket: "do-work", summary: "Scheduling and records", owner: { name: "Casey Nguyen", note: "Office Manager", status: "filled" }, mission: "Keep records clean.", responsibilities: ["Scheduling"] },
    { id: "hr", icon: "users", name: "Human resources", tagline: "Build the crew", bucket: "all", summary: "Hiring, onboarding, and people support", owner: { name: "Dana Brooks", note: "Fractional", status: "filled" }, mission: "Support the crew.", responsibilities: ["Hiring"] },
  ]);
  base.seats = [
    seat("counter", "Parts Counter", "Riley Hart", "get-work", "sales"),
    seat("field", "Field Sales", "Jordan Hale", "get-work", "sales"),
    seat("support", "Sales Support", "Quinn Adler", "get-work", "sales", {
      alsoInBucket: "get-paid",
      alsoInBucketItem: { title: "Invoice processing", summary: "Part of the Sales Support seat" },
    }),
    seat("market-desk", "Marketplace Desk", "Chris Nolan", "get-work", "sales", { alsoInBucket: "do-work" }),
    seat("inventory", "Inventory", "Pat Singh", "do-work", "operations"),
    seat("shop", "Shop Lead", "Alex Romero", "do-work", "operations"),
    seat("associates", "Shop Associates", "Crew A", "do-work", "operations"),
    seat("yard", "Yard Lead", "Sam Okonkwo", "do-work", "operations", { status: "confirm", note: "Scope to confirm" }),
    seat("night-yard", "Night Yard", "Chris Nolan", "do-work", "operations"),
    seat("rebuild", "Rebuild Bench", "To be confirmed", "do-work", "operations", { status: "open", note: "Open" }),
    seat("billing", "Billing Clerk", "Morgan Blake", "get-paid", "finance"),
    seat("collections", "Collections", "Morgan Blake", "get-paid", "finance"),
    seat("receiving", "Receiving", "Pat Singh", "do-work", "operations"),
    seat("shipping", "Shipping", "Alex Romero", "do-work", "operations"),
    seat("warranty", "Warranty Desk", "Riley Hart", "get-work", "sales"),
    seat("rentals", "Rental Desk", "To be confirmed", "do-work", "operations", { status: "open", note: "Open" }),
    seat("training", "Crew Trainer", "Casey Nguyen", "do-work", "office"),
  ];
  return { ...base, ...overrides };
}

console.log("seat tools: role card and ownership chart");

ok("safeLogo rejects javascript", safeLogo("javascript:alert(1)") === "");
ok("safeLogo rejects http", safeLogo("http://evil.example/logo.png") === "");
ok("safeLogo rejects svg data", safeLogo("data:image/svg+xml;base64,PHN2Zz4=") === "");
ok("safeLogo keeps png data", safeLogo("data:image/png;base64,SUMMITLOGOAAA").indexOf("data:image/png;base64,") === 0);
ok("safeLogo keeps https", safeLogo("https://cdn.example.com/logo.png") === "https://cdn.example.com/logo.png");
ok("hexColor rejects css injection", hexColor("red;}</style><script>", "#000000") === "#000000");
ok("esc encodes tags", esc("<script>alert(1)</script>") === "&lt;script&gt;alert(1)&lt;/script&gt;");

const filled = buildRoleCardHTML(filledCard());
const open = buildRoleCardHTML(openCard());
const escaped = buildRoleCardHTML(filledCard({
  company: "Summit <script>alert(1)</script>",
  seat: "Lead <img src=x onerror=alert(1)>",
  branding: { ...BRAND, logo: "javascript:alert(1)", brandAccent: "red;}</style>" },
}));
const capped = buildRoleCardHTML(filledCard({
  responsibilities: Array.from({ length: 20 }, (_, i) => "Duty " + (i + 1)),
  playbooks: Array.from({ length: 20 }, (_, i) => "Play " + (i + 1)),
  worksWith: Array.from({ length: 12 }, (_, i) => "Partner " + (i + 1)),
  metrics: Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: "metric " + (i + 1) })),
}));
const cardTrue = buildRoleCardHTML(filledCard({ vocabulary: "trueseat", pinnacleEnabled: false }));
const cardPin = buildRoleCardHTML(filledCard({ vocabulary: "pinnacle", pinnacleEnabled: true }));
const cardRac = buildRoleCardHTML(filledCard({ branding: { ...BRAND, poweredBy: "Powered by Ready Aim Climb" } }));
const cardWhite = buildRoleCardHTML(filledCard());

ok("filled card is two letter pages", (filled.match(/class="sheet sheet--letter/g) || []).length === 2);
ok("filled card prints number goal", includes(filled, "$1.8M") && includes(filled, 'class="goal"'));
ok("filled card prints five metrics", includes(filled, "$150K") && !includes(filled, 'class="metrics metrics--six"'));
ok("open card uses text goal", includes(open, "goal--text") && includes(open, "proposed"));
ok("open card tints the open fact", includes(open, 'data-status="open"'));
ok("open card uses six metrics", includes(open, "metrics--six") && includes(open, "90%+"));
ok("card prints decisions in three tones", includes(filled, 'data-tone="own"') && includes(filled, 'data-tone="coordinate"') && includes(filled, 'data-tone="escalate"'));
ok("card prints quarterly writing lines", includes(filled, 'class="questions') && includes(filled, "<i></i>"));
ok("card prints sign-off", includes(filled, "Team member") && includes(filled, "Date reviewed"));
ok("card uses 56x4 rule class", includes(filled, 'class="rule"'));
ok("card embeds Barlow 400 and 700", includes(filled, "font-weight:400") && includes(filled, "font-weight:700") && includes(filled, "woff2"));
ok("card keeps green for great", includes(filled, "#1e7a46") && includes(filled, "What great looks like"));
ok("pinnacle card uses Win the week", includes(cardPin, "Win the week"));
ok("pinnacle card uses Three obsessions", includes(cardPin, "Three obsessions"));
ok("trueseat card uses Weekly numbers", includes(cardTrue, "Weekly numbers"));
ok("trueseat card uses Three priorities", includes(cardTrue, "Three priorities"));
ok("trueseat card hides Win the week", !includes(cardTrue, "Win the week"));
ok("RAC card shows Powered by Ready Aim Climb", includes(cardRac, "Powered by Ready Aim Climb"));
ok("white-label card hides RAC", !includes(cardWhite, "Powered by Ready Aim Climb"));
ok("white-label card shows Trueseat", includes(cardWhite, "Powered by Trueseat"));
ok("card escapes company markup", !includes(escaped, "<script>alert(1)</script>") && includes(escaped, "Summit &lt;script&gt;"));
ok("card drops unsafe logo", !includes(escaped, "javascript:alert(1)"));
ok("card ignores unsafe accent", !includes(escaped, "red;}</style>"));
ok("card caps responsibilities at 8", includes(capped, "Duty 8") && !includes(capped, "Duty 9"));
ok("card caps metrics at 6", includes(capped, "metric 6") && !includes(capped, "metric 7"));
ok("card prints live company", includes(filled, "Summit Ridge Equipment"));
ok("card prints live owner", includes(filled, "Riley Hart"));

const sixThree = buildOwnershipChartHTML(chartSix({ view: "three-buckets" }));
const sixSix = buildOwnershipChartHTML(chartSix({ view: "six-functions" }));
const bigThree = buildOwnershipChartHTML(chartEighteen({ view: "three-buckets" }));
const bigSix = buildOwnershipChartHTML(chartEighteen({ view: "six-functions" }));
const chartTrue = buildOwnershipChartHTML(chartSix({ vocabulary: "trueseat", pinnacleEnabled: false }));
const chartPin = buildOwnershipChartHTML(chartSix({ vocabulary: "pinnacle" }));
const chartRac = buildOwnershipChartHTML(chartSix({ branding: { ...BRAND, poweredBy: "Powered by Ready Aim Climb" }, isRacDirectClient: true }));
const chartWhite = buildOwnershipChartHTML(chartSix());
const chartXss = buildOwnershipChartHTML(chartSix({
  company: { name: "Summit <b>Ridge</b>", purpose: "<img src=x onerror=alert(1)>" },
  seats: [seat("x", "Parts", "<script>alert(1)</script>", "get-work", "sales")],
}));
const chartCap = readOwnershipChart({
  company: "Summit Ridge Equipment",
  seats: Array.from({ length: 80 }, (_, i) => seat("s" + i, "Seat " + i, "Owner " + i, "do-work", "operations")),
});
const shared = readOwnershipChart(chartEighteen());
const settle = readOwnershipChart(chartEighteen());

ok("six-seat three-bucket is landscape", includes(sixThree, 'class="sheet sheet--landscape chart'));
ok("six-seat six-function is tabloid", includes(sixSix, 'class="sheet sheet--tabloid chart"'));
ok("18-seat three-bucket is landscape", includes(bigThree, 'class="sheet sheet--landscape chart'));
ok("18-seat six-function is tabloid", includes(bigSix, 'class="sheet sheet--tabloid chart'));
ok("chart prints Summit Ridge", includes(sixThree, "Summit Ridge Equipment"));
ok("pinnacle chart uses Results ownership", includes(chartPin, "Results ownership"));
ok("trueseat chart uses Org chart", includes(chartTrue, "Org chart"));
ok("trueseat chart hides Results ownership", !includes(chartTrue, "Results ownership"));
ok("pinnacle chart uses Our pinnacle", includes(chartPin, "Our pinnacle"));
ok("trueseat chart uses Our North Star", includes(chartTrue, "Our North Star"));
ok("RAC chart shows Powered by Ready Aim Climb", includes(chartRac, "Powered by Ready Aim Climb"));
ok("white-label chart hides RAC", !includes(chartWhite, "Powered by Ready Aim Climb"));
ok("white-label chart shows Trueseat", includes(chartWhite, "Powered by Trueseat"));
ok("chart escapes owner markup", !includes(chartXss, "<script>alert(1)</script>") && includes(chartXss, "&lt;script&gt;"));
ok("chart escapes company markup", !includes(chartXss, "<b>Ridge</b>"));
ok("chart caps seats at 60", chartCap.seats.length === 60);
ok("two-hat owner is auto shared", shared.seats.filter((s) => s.owner === "Chris Nolan").every((s) => s.shared));
ok("alsoInBucketItem adds a second row", shared.extraRows.some((r) => r.title === "Invoice processing"));
ok("18-seat chart marks shared in HTML", includes(bigThree, "data-shared"));
ok("still to settle is auto generated", settle.stillToSettle.some((x) => /General Manager|Rebuild Bench|Yard Lead|Rental desk/i.test(x.title)));
ok("three-bucket prints Still to settle", includes(bigThree, "Still to settle"));
ok("HR bucket all lands in the across strip", includes(bigThree, "across all three"));
ok("open status is present", includes(sixThree, 'data-status="open"'));
ok("interim status is present", includes(sixThree, 'data-status="interim"'));
ok("confirm status is present", includes(bigThree, 'data-status="confirm"'));
ok("six-function prints responsibilities", includes(sixSix, "Own the weekly result") || includes(bigSix, "Own the weekly result"));
ok("chart uses live brand token", includes(sixThree, "#d97706") || includes(sixThree, "#1b3a4b"));
ok("chart embeds Barlow", includes(sixThree, "font-family:Barlow") && includes(sixThree, "woff2"));

function chainSlice(html) {
  const start = String(html).indexOf('class="chain chain--stack"');
  const end = String(html).indexOf('class="buckets"') >= 0
    ? String(html).indexOf('class="buckets"')
    : String(html).indexOf('class="functions"');
  return start >= 0 && end > start ? String(html).slice(start, end) : "";
}

function assertVerticalChain(html, label) {
  const chain = chainSlice(html);
  const ceoAt = chain.indexOf("leader--top");
  const gmAt = chain.indexOf("leader--second");
  ok(label + " stacks leadership vertically", includes(chain, "chain--stack") && includes(chain, "chain__link"));
  ok(label + " puts CEO on top", ceoAt >= 0 && chain.indexOf(">CEO<") > ceoAt);
  ok(label + " puts GM under CEO", gmAt > ceoAt && chain.indexOf("General Manager") > gmAt);
  ok(label + " is never side-by-side", !includes(html, "grid-template-columns: 1fr 26px") && chain.indexOf("arrow-right") === -1);
}

assertVerticalChain(sixThree, "6-seat three-bucket");
assertVerticalChain(sixSix, "6-seat six-function");
assertVerticalChain(bigThree, "18-seat three-bucket");
assertVerticalChain(bigSix, "18-seat six-function");

const reversed = buildOwnershipChartHTML(chartSix({
  leadership: [
    { role: "General Manager", owner: "Open", status: "open", note: "Priority hire", summary: "Company execution" },
    { role: "Founder", owner: "Morgan Ellis", status: "filled", summary: "Vision and owner decisions" },
  ],
}));
const reversedChain = chainSlice(reversed);
ok("founder still stacks above GM when listed second", reversedChain.indexOf("Founder") < reversedChain.indexOf("General Manager"));
ok("rankedLeaders puts Owner above Integrator", rankedLeaders([
  { role: "Integrator" },
  { role: "Owner" },
]).top.role === "Owner");

const ceoOnlyThree = buildOwnershipChartHTML(chartSix({
  leadership: [{ role: "CEO", owner: "Morgan Ellis", status: "filled", summary: "Vision, strategy, and owner decisions" }],
}));
const ceoOnlySix = buildOwnershipChartHTML(chartSix({
  view: "six-functions",
  leadership: [{ role: "CEO", owner: "Morgan Ellis", status: "filled", summary: "Vision, strategy, and owner decisions", responsibilities: ["Set direction"] }],
}));
ok("CEO-only three-bucket keeps CEO on top", includes(chainSlice(ceoOnlyThree), "leader--top") && includes(ceoOnlyThree, "Morgan Ellis"));
ok("CEO-only three-bucket does not invent a GM", !includes(chainSlice(ceoOnlyThree), "leader--second") && !includes(chainSlice(ceoOnlyThree), "General Manager") && !includes(chainSlice(ceoOnlyThree), "Second-in-Command"));
ok("CEO-only three-bucket still draws the connector", includes(chainSlice(ceoOnlyThree), "chain__link"));
ok("CEO-only six-function does not invent a GM", !includes(chainSlice(ceoOnlySix), "leader--second") && !includes(chainSlice(ceoOnlySix), "Second-in-Command"));

banned(filled, "filled card");
banned(open, "open card");
banned(sixThree, "six-seat three-bucket");
banned(sixSix, "six-seat six-function");
banned(bigThree, "18-seat three-bucket");
banned(bigSix, "18-seat six-function");

console.log("");
console.log(passed + " passed, " + failed + " failed");
if (failed) process.exit(1);
