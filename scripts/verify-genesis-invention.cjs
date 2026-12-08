const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  ts = require("typescript"),
  assert = require("assert/strict");
const root = fs.mkdtempSync(os.tmpdir() + "/genesis-invention-");
function load(name) {
  fs.writeFileSync(
    path.join(root, name + ".cjs"),
    ts.transpileModule(fs.readFileSync("data/" + name + ".ts", "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
  );
  return require(root + "/" + name + ".cjs");
}
const I = load("genesisInvention");
const B = load("genesisThoughtBridge");
const source = fs.readFileSync("data/genesisInvention.ts", "utf8");
assert.equal(/\bxor\b/i.test(source), false);

const opts = { ite: true, lt: true, minSamples: 1, onConflict: "withhold" };
function hidden(prev, input) {
  return prev + (input ^ 1);
}
const train = [];
for (const prev of [0, 1, 2, 3, 4]) for (const input of [0, 1, 2, 3]) train.push({ prev, input, actual: hidden(prev, input) });
const learned = I.learnCase(train, opts);
assert.ok(learned.tool);
assert.equal(learned.conflicts.length, 0);
assert.equal(learned.reason, "the classes agreed");
assert.equal(I.suppliedNodes(learned.tool).includes("lt"), true);
assert.equal(I.suppliedNodes(learned.tool).includes("ite"), true);
assert.equal(I.termText(learned.tool).includes("ite"), true);
for (const prev of [10, 11, 12]) {
  for (const input of [0, 1, 2, 3]) {
    const got = I.predict(learned.tool, prev, input);
    assert.equal(got.certain, true);
    assert.equal(got.v, hidden(prev, input));
  }
}
assert.equal(I.predict(learned.tool, 10, 4).certain, false);
assert.equal(I.baselinePlusMul(train).exact, false);
assert.equal(I.learnCase(train, { ...opts, ite: false }).tool, null);
assert.equal(I.learnCase(train, { ...opts, lt: false }).tool, null);

const seeds = [1, 2, 3].map(() => I.behavior(I.learnCase(train, opts).tool));
assert.equal(new Set(seeds).size, 1);

const messy = [];
for (const prev of [0, 1]) for (const input of [0, 1, 2, 3]) messy.push({ prev, input, actual: hidden(prev, input) });
messy.push({ prev: 2, input: 2, actual: 2 + 9 });
const skeptic = I.learnCase(messy, { ...opts, minSamples: 2, onConflict: "withhold" });
const rusher = I.learnCase(messy, { ...opts, minSamples: 1, onConflict: "latest" });
assert.equal(skeptic.reason, "a conflict blocks a claim");
assert.equal(I.predict(skeptic.tool, 4, 2).certain, false);
assert.equal(rusher.reason, "the latest result was used");
assert.equal(I.predict(rusher.tool, 4, 2).certain, true);
assert.notEqual(I.predict(rusher.tool, 4, 2).v, hidden(4, 2));
const rushed = I.makeMind("rush", { skepticism: 10 });
const burned = I.noteExperience(rushed, true);
assert.ok(burned.skepticism > rushed.skepticism);
assert.match(burned.commitment, /conflict/);
assert.notEqual(skeptic.reason, rusher.reason);

const imagined = I.runChoices(true, 6);
const reflex = I.runChoices(false, 6);
const unconfirmed = I.runChoices(true, 2, false);
assert.equal(imagined.lateAction, "keep");
assert.ok(imagined.score > reflex.score);
assert.equal(unconfirmed.imagined.length, 0);
assert.equal(unconfirmed.lateAction, "draw");
assert.equal(unconfirmed.score, I.runChoices(false, 2, false).score);
assert.equal(imagined.imagined.every((row) => row.kind === "imagination"), true);
assert.equal(imagined.observations.every((row) => row.kind === "observation"), true);
assert.equal(imagined.observations.some((row) => row.kind === "imagination"), false);

const builder = I.seekInstrument(I.makeMind("builder", { risk: 80, curiosity: 70 }));
const cautious = I.seekInstrument(I.makeMind("careful", { risk: 10, curiosity: 70 }));
const practical = I.seekInstrument(I.makeMind("practical", { curiosity: 0, risk: 100 }));
assert.equal(builder.kept, "coil+thread");
assert.equal(builder.bellAccuracy, 1);
assert.equal(cautious.kept, null);
assert.equal(practical.skipped, true);
assert.equal(practical.tried.length, 0);
const cycle = [1, 0, 0, 1, 0, 0, 1, 0, 0];
const period = I.findPeriod(cycle, 4);
assert.equal(period.period, 3);
assert.ok(period.calls <= 4 * cycle.length * 4);
assert.equal(I.findPeriod([0, 1, 2, 3, 4, 5, 6, 7, 8], 4).period, null);

const part = (inputs) => inputs.map((input) => ({ prev: 1, input, actual: hidden(1, input) }));
const alone = I.learnCase(part([0, 1]), opts);
const joint = I.mergeTables(part([0, 1]), part([2, 3]), 1);
assert.equal(I.predict(alone.tool, 8, 2).certain, false);
assert.deepEqual(joint.covered, [0, 1, 2, 3]);
assert.equal(I.predict(joint.tool, 8, 2).v, hidden(8, 2));
const honestHits = [0, 1, 2, 3].filter((input) => I.predict(joint.tool, 5, input).v === hidden(5, input)).length;
const rivalRows = part([0, 1, 2, 3]).map((row) => (row.input === 2 ? { ...row, actual: row.prev + 0 } : row));
const rival = I.learnCase(rivalRows, opts);
const rivalHits = [0, 1, 2, 3].filter((input) => I.evalTerm(rival.tool, input).v === (input ^ 1)).length;
assert.ok(I.credibility(honestHits, 4, 1) > I.credibility(rivalHits, 4, 5));

const oral = I.dropLastCase(learned.tool);
assert.equal(I.evalTerm(learned.tool, 3).certain, true);
assert.equal(I.evalTerm(oral, 3).certain, false);
assert.equal(I.evalTerm(oral, 0).certain, true);
const symbolA = I.coin(I.behavior(learned.tool), "north");
const symbolB = I.coin(I.behavior(learned.tool), "later");
assert.notEqual(symbolA, symbolB);
assert.equal(I.behavior(learned.tool), I.behavior(I.learnCase(train, opts).tool));

const plus = I.learnCase(
  [0, 1, 2, 3].map((input) => ({ prev: 2, input, actual: 2 + input + 1 })),
  opts,
);
const packet = (tool, symbol) => ({
  symbol,
  samples: [0, 1, 2, 3].map((input) => ({ input, residual: I.evalTerm(tool, input).v })),
});
assert.equal(I.interpretPacket(learned.tool, packet(learned.tool, symbolB), true), "translation");
assert.equal(I.interpretPacket(learned.tool, packet(plus.tool, "south"), true), "incompatible");
assert.equal(
  I.interpretPacket(learned.tool, { symbol: "noise", samples: [{ input: 1, residual: 0 }, { input: 1, residual: 4 }] }, true),
  "noise",
);
assert.equal(I.interpretPacket(learned.tool, packet(learned.tool, symbolB), false), "silent");

const unstable = [];
for (const input of [0, 1, 2, 3]) for (const tick of [0, 1]) unstable.push({ prev: 0, input, actual: tick % 4 });
const refused = I.learnCase(unstable, opts);
assert.equal(refused.tool, null);
assert.equal(refused.conflicts.length, 4);

const events = [
  { id: "obs-1", parents: [], tick: 1, seed: 2, civ: "north", kind: "samples", detail: "train", origin: "programmed" },
  { id: "tool-1", parents: ["obs-1"], tick: 2, seed: 2, civ: "north", kind: "composed-procedure", detail: I.behavior(learned.tool), origin: "composed" },
  { id: "miss", parents: ["obs-1"], tick: 3, seed: 2, civ: "north", kind: "unexplained", detail: refused.reason, origin: "unexplained" },
  { id: "word", parents: ["tool-1"], tick: 4, seed: 2, civ: "north", kind: "symbol", detail: symbolA, origin: "learned" },
];
const report = I.observatoryReport(events);
assert.equal(report.guided, false);
assert.equal(report.composed, 1);
assert.equal(report.unexplained, 1);
assert.equal(report.programmed, 1);
assert.deepEqual(events[1].parents, ["obs-1"]);
assert.equal(I.mayReopen(20, true).allowed, false);
assert.equal(I.mayReopen(80, true).allowed, true);
assert.match(I.mayReopen(20, true).reason, /avoids/);

assert.equal(B.THOUGHT_BRIDGE.wired, false);
assert.equal(B.THOUGHT_BRIDGE.inspectedTip, "eaef426019305be3baabf0ae52eb20095a33c593");
const page = B.journalPage({ citizenId: 4, tick: 12, kind: "imagination", text: "keeping the draw costs more later" });
assert.deepEqual(Object.keys(page).sort(), ["creator", "owner", "quality", "text", "tick", "transfers"].sort());
assert.equal(page.creator, 4);
assert.equal(B.beliefKey({ citizenId: 4, tick: 12, kind: "imagination", text: "x" }), null);
assert.equal(B.beliefKey({ citizenId: 4, tick: 12, kind: "inference", text: "x" }), "bench:inference");
assert.match(page.text, /^imagination:/);

console.log(
  "PASS: a case procedure built from comparison and conditional matched a hidden bit-flip on unseen previous values and refused an unseen input; +/* search did not; removing conditional or comparison removed the procedure; a skeptic withheld a conflicting class while a rusher published the latest sample and then raised skepticism; imagined delays changed the later action only after two confirming observations; coil+thread was kept by search and a low-risk mind never reached it; a curiosity-zero mind built nothing; period finding stopped at its cap; split samples became predictive only after they were combined, and a larger rival school lost on accuracy; an oral copy dropped a case the archive kept; a same-behavior packet translated, a different law was incompatible, noise stayed noise, and a closed channel stayed silent; an unstable residual stayed unexplained. Nyx did not guide. The thought bridge is not wired to the living world. This is not evidence of subjective experience.",
);
console.log(
  JSON.stringify({
    examined: learned.examined,
    baselineExamined: I.baselinePlusMul(train).examined,
    imagineScore: imagined.score,
    reflexScore: reflex.score,
    falseClaim: rusher.reason,
    unexplained: refused.conflicts.length,
  }),
);
