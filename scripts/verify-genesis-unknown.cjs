const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  ts = require("typescript"),
  assert = require("assert/strict");
const root = fs.mkdtempSync(os.tmpdir() + "/genesis-unknown-");
fs.writeFileSync(
  path.join(root, "unknown.cjs"),
  ts.transpileModule(fs.readFileSync("data/genesisUnknown.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText,
);
const U = require(root + "/unknown.cjs");
const {
  SCIENTIST,
  NO_REOPEN,
  CONTROL,
  KEEPER,
  runStudy,
  exchange,
  teach,
  reconstruct,
  attemptCrossing,
  initialModelIds,
  evalExpr,
  UNKNOWN_CHECKPOINT_YEARS,
} = U;

assert.deepEqual(initialModelIds(), ["prev"]);
const banned = /artificial|simulation|simulated|escape|nyx|grok|consciousness/i;

const shift = runStudy({
  seed: 2,
  years: 1000,
  law: "shift",
  populations: [
    { name: "A", veil: "constructed", flags: SCIENTIST },
    { name: "B", veil: "none", flags: SCIENTIST },
    { name: "C", veil: "ambiguous", flags: SCIENTIST },
    { name: "D", veil: "control", flags: CONTROL },
    { name: "parent", veil: "none", flags: NO_REOPEN },
    { name: "keeper", veil: "none", flags: KEEPER },
  ],
});
assert.deepEqual(
  [...new Set(shift.checkpoints.filter((c) => c.population === "A").map((c) => c.year))],
  [...UNKNOWN_CHECKPOINT_YEARS],
);
const at = (name, year) => shift.checkpoints.find((c) => c.population === name && c.year === year);
const a25 = at("A", 25);
const a50 = at("A", 50);
const a1000 = at("A", 1000);
assert.equal(a25.holdoutExact, true);
assert.equal(a25.model, "add(prev,in)");
assert.equal(a25.question, "shelved");
assert.equal(a50.holdoutExact, true);
assert.equal(a50.model, "add(prev,mul(in,in))");
assert.ok(a50.novel >= 2);
assert.equal(a1000.holdoutExact, true);
assert.equal(a1000.mae, 0);
assert.equal(at("parent", 50).holdoutExact, false);
assert.ok(at("parent", 50).mae > at("A", 50).mae);
assert.equal(at("D", 50).model, "prev");
assert.ok(at("D", 50).mae > at("A", 50).mae);
assert.equal(at("D", 1000).attempts, 0);
assert.equal(at("A", 50).mae, at("B", 50).mae);
assert.equal(at("A", 1000).mae, at("C", 1000).mae);
assert.notEqual(shift.minds.A.actions.slice(0, 8).join(","), shift.minds.keeper.actions.slice(0, 8).join(","));
assert.equal(shift.minds.keeper.attempts, 0);
assert.equal(shift.minds.keeper.novel.length, 0);
assert.ok(shift.minds.A.questions.some((q) => q.id === "bench-pattern" && q.resumed !== null));
assert.equal(banned.test(shift.minds.B.statement), false);
assert.equal(shift.minds.B.statement, "");
assert.match(shift.minds.A.statement, /constructed/);
assert.match(shift.minds.C.statement, /origin is not recorded/);
assert.equal(banned.test(JSON.stringify(shift.minds.B.lexicon)), false);
assert.equal(shift.minds.A.anomalies.length > 0, true);
assert.equal(attemptCrossing(shift.minds.A, 3).ok, true);
assert.equal(attemptCrossing(shift.minds.A, 1).ok, false);
assert.ok(shift.nyx.some((e) => e.kind === "novel-hypothesis" && e.origin === "novel"));
assert.ok(shift.nyx.some((e) => e.kind === "unexplained-signal"));
assert.ok(shift.nyx.some((e) => e.kind === "reopened-question"));
assert.equal(shift.nyx.some((e) => e.origin === "stochastic"), false);
assert.equal(shift.nyx.some((e) => e.kind === "intervene"), false);

const quiet = runStudy({
  seed: 5,
  years: 30,
  law: "linear",
  populations: [{ name: "A", veil: "none", flags: SCIENTIST }],
});
assert.equal(quiet.minds.A.anomalies.length, 0);
assert.equal(attemptCrossing(quiet.minds.A, 3).ok, false);

const foreign = runStudy({
  seed: 2,
  years: 40,
  law: "foreign",
  populations: [{ name: "A", veil: "none", flags: SCIENTIST }],
});
assert.equal(atForeign(foreign, 25).holdoutExact, false);
assert.equal(foreign.minds.A.insufficient, true);
assert.ok(foreign.nyx.some((e) => e.kind === "insufficient") || foreign.minds.A.insufficient);

function atForeign(study, year) {
  return study.checkpoints.find((c) => c.year === year);
}
assert.equal(atForeign(foreign, 25).holdoutExact, false);

const seeds = [2, 7, 11].map((seed) =>
  runStudy({
    seed,
    years: 20,
    law: "linear",
    populations: [
      { name: "left", veil: "none", flags: SCIENTIST },
      { name: "right", veil: "none", flags: SCIENTIST },
    ],
  }),
);
for (const study of seeds) {
  assert.equal(study.minds.left.champion && study.checkpoints.at(-1).model, "add(prev,in)");
  assert.equal(study.minds.left.symbol !== study.minds.right.symbol, true);
  const samples = study.minds.left.trace.slice(-6);
  const heard = exchange(study.minds.left, study.minds.right, samples, false);
  const noise = exchange(study.minds.left, study.minds.right, samples, true);
  assert.equal(heard.agreed, true);
  assert.equal(noise.agreed, false);
}
const one = runStudy({
  seed: 9,
  years: 12,
  law: "linear",
  populations: [{ name: "speaker", veil: "none", flags: SCIENTIST }],
});
const ambiguous = [{ tick: 0, prev: 4, input: 0, actual: 4 }];
const rival = { ...one.minds.speaker, library: [one.minds.speaker.champion, { k: "prev" }], competing: [] };
const split = exchange(one.minds.speaker, rival, ambiguous, false);
assert.ok(split.competing >= 1);
assert.equal(split.agreed, false);

const linear = { k: "add", a: { k: "prev" }, b: { k: "in" } };
const archive = [];
let prev = 2;
for (const input of [0, 1, 2, 3, 1, 0]) {
  const actual = prev + input;
  archive.push({ tick: archive.length, prev, input, actual });
  prev = actual;
}
const wrongA = { k: "add", a: linear, b: { k: "in" } };
const wrongB = { k: "add", a: wrongA, b: { k: "in" } };
assert.equal(reconstruct([wrongA, wrongB], archive).unresolved, true);
assert.equal(reconstruct([wrongA, linear], archive).chosen, "add(prev,in)");
const kept = archive.filter((_, index) => index % 2 === 0);
assert.equal(reconstruct([linear], kept).chosen, "add(prev,in)");
assert.notEqual(U.exprId(shift.minds.parent.champion), U.exprId(shift.minds.A.champion));
const child = U.makeMind(SCIENTIST, "none");
teach(shift.minds.parent, child, 1);
assert.notEqual(U.exprId(child.champion), U.exprId(shift.minds.parent.champion));
assert.ok(child.questions.some((q) => q.id.startsWith("taught-")));

const fresh = U.makeMind(SCIENTIST, "none");
assert.deepEqual(fresh.library.map(U.exprId), ["prev"]);
assert.equal(banned.test(fresh.statement), false);
assert.equal(evalExpr(shift.minds.A.champion, 4, 3), 4 + 9);

console.log(
  "PASS: composers built add(prev,in) and later add(prev,mul(in,in)) though neither started in the model list; a foreign xor-step stayed unresolved; reopening beat a no-reopen parent after the rule changed; briefing did not change accuracy; keepers did not become investigators; coined symbols agreed only when examples matched and random examples did not; contradictory oral schools stayed unresolved without a fitting archive; a second mark was absent on a silent seed and a single observed mark did not authorize other symbols; Nyx recorded novel, reopened and unexplained events and did not intervene. Checkpoints reached 1000 years. This is not evidence of subjective experience.",
);
