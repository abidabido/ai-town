const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  ts = require("typescript"),
  assert = require("assert/strict");
const root = fs.mkdtempSync(os.tmpdir() + "/genesis-horizon-");
fs.writeFileSync(
  path.join(root, "horizon.cjs"),
  ts.transpileModule(fs.readFileSync("data/genesisHorizon.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
);
const H = require(root + "/horizon.cjs");
const {
  HORIZON_CHECKPOINT_YEARS,
  REFLEX_ARCHITECTURE,
  REVISION_ARCHITECTURE,
  createHorizon,
  runHorizon,
  stepHorizon,
  citizenView,
  reconsider,
  runMarkedStones,
  trueStone,
  trueRecurrence,
  markedStoneEcho,
} = H;

const revision = { ...REVISION_ARCHITECTURE };
const reflex = { ...REFLEX_ARCHITECTURE };
const seed = 271828;

const affine = runHorizon({
  seed,
  law: "affine-recurrence",
  architecture: revision,
  years: 500,
});
const affineAgain = runHorizon({
  seed,
  law: "affine-recurrence",
  architecture: revision,
  years: 500,
});
assert.deepEqual(affine, affineAgain, "matched seeds must reproduce");
assert.deepEqual(
  affine.checkpoints.map((c) => c.year),
  [...HORIZON_CHECKPOINT_YEARS],
);
const truth = trueRecurrence(seed, "affine-recurrence");
assert.equal(affine.claimed, true);
assert.equal(affine.unresolved, false);
assert.equal(affine.finalMae, 0);
assert.ok(affine.claimTick !== null && affine.claimTick < 40);
assert.equal(affine.checkpoints.at(-1).topHypothesis, "affine:" + truth.q + ":" + truth.r);
assert.equal(affine.checkpoints.at(-1).topFamily, "affine-lag");
assert.equal(affine.checkpoints.at(-1).generation, 2);
assert.ok(affine.inheritance);
assert.equal(affine.inheritance.year, 25);
assert.equal(affine.inheritance.claimedImmediatelyAfter, false);
assert.notEqual(
  affine.inheritance.parentNextAction,
  affine.inheritance.childNextAction,
);
assert.ok(affine.inheritance.gaps > 0);
assert.equal(affine.institution, null, "a solo bench does not found an institution");
const year25 = affine.checkpoints.find((c) => c.year === 25);
const year50 = affine.checkpoints.find((c) => c.year === 50);
assert.equal(year25.generation, 2);
assert.equal(year25.claimed, false, "a corrupted inheritance is not a discovery");
assert.notEqual(year25.topFamily, "affine-lag");
assert.ok(year25.maxBelief < 0.5);
assert.equal(year50.claimed, true, "clean later notes can restore the candidate");
assert.equal(year50.topFamily, "affine-lag");
assert.equal(year50.meanAbsError, 0);

const reflexRun = runHorizon({
  seed,
  law: "affine-recurrence",
  architecture: reflex,
  years: 500,
});
assert.equal(reflexRun.claimed, false);
assert.equal(reflexRun.unresolved, true);
assert.ok(reflexRun.finalMae > 0);
assert.equal(reflexRun.inheritance, null);
assert.notEqual(reflexRun.actionDigest, affine.actionDigest);
assert.equal(reflexRun.actionDigest.split(",").slice(0, 4).join(","), "0,1,2,3");

const noRevision = runHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, reviseBeliefs: false, transmit: false },
  years: 30,
});
assert.equal(noRevision.claimed, false, "without belief revision there is no claim");

const modular = runHorizon({
  seed,
  law: "modular-residue",
  architecture: { ...revision, transmit: false },
  years: 20,
});
assert.equal(modular.claimed, false);
assert.equal(modular.unresolved, true);
assert.ok(modular.checkpoints.every((c) => c.claimed === false));
assert.ok(modular.finalMae > 0);

const curious = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false, collective: false },
  subjects: [{ id: 0, name: "Mara", curiosity: 72 }],
  years: 2,
});
const cautious = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false },
  subjects: [{ id: 0, name: "Mara", curiosity: 20 }],
  years: 2,
});
stepHorizon(curious);
stepHorizon(cautious);
assert.equal(curious.agents[0].trace[0].input, 3);
assert.equal(cautious.agents[0].trace[0].input, 0);
const reflexA = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: reflex,
  subjects: [{ id: 0, name: "Mara", curiosity: 72 }],
  years: 1,
});
const reflexB = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: reflex,
  subjects: [{ id: 0, name: "Mara", curiosity: 20 }],
  years: 1,
});
stepHorizon(reflexA);
stepHorizon(reflexB);
assert.equal(reflexA.agents[0].trace[0].input, reflexB.agents[0].trace[0].input);

const withContrast = createHorizon({
  seed: 99,
  law: "modular-residue",
  architecture: { ...revision, transmit: false, plan: false },
  years: 2,
});
const withoutContrast = createHorizon({
  seed: 99,
  law: "modular-residue",
  architecture: { ...revision, transmit: false, plan: false, counterfactual: false },
  years: 2,
});
for (let n = 0; n < 20; n++) {
  stepHorizon(withContrast);
  stepHorizon(withoutContrast);
}
assert.notEqual(
  withContrast.agents[0].trace.map((r) => r.input).join(","),
  withoutContrast.agents[0].trace.map((r) => r.input).join(","),
);

const remembered = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false },
  years: 3,
});
for (let n = 0; n < 30; n++) stepHorizon(remembered);
const kept = JSON.parse(JSON.stringify(remembered));
const forgotten = JSON.parse(JSON.stringify(remembered));
forgotten.agents[0].trace = [];
forgotten.agents[0].counts = [0, 0, 0, 0];
reconsider(forgotten);
reconsider(kept);
const nextKept = [];
const nextForgotten = [];
for (let n = 0; n < 3; n++) {
  const beforeK = kept.agents[0].trace.length;
  const beforeF = forgotten.agents[0].trace.length;
  stepHorizon(kept);
  stepHorizon(forgotten);
  nextKept.push(kept.agents[0].trace[beforeK].input);
  nextForgotten.push(forgotten.agents[0].trace[beforeF].input);
}
assert.notEqual(nextKept.join(","), nextForgotten.join(","));

const stubborn = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false, abandonPlanOnError: false },
  years: 3,
  glitchTick: 20,
});
const sensitive = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false, abandonPlanOnError: true },
  years: 3,
  glitchTick: 20,
});
for (let n = 0; n < 24; n++) {
  stepHorizon(stubborn);
  stepHorizon(sensitive);
}
assert.notEqual(
  stubborn.agents[0].trace.map((r) => r.input).slice(21).join(","),
  sensitive.agents[0].trace.map((r) => r.input).slice(21).join(","),
);

const solo = runHorizon({
  seed: 42,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false, collective: false },
  years: 5,
});
const collective = runHorizon({
  seed: 42,
  law: "affine-recurrence",
  architecture: { ...revision, transmit: false, collective: true },
  subjects: [
    { id: 0, name: "Mara", curiosity: 72 },
    { id: 4, name: "Sage", curiosity: 81 },
  ],
  years: 5,
});
assert.ok(solo.claimTick !== null && collective.claimTick !== null);
assert.ok(
  collective.claimTick < solo.claimTick,
  "shared samples should support an earlier candidate",
);
assert.equal(collective.institution, "Bench circle 0-4");
assert.equal(solo.institution, null);

const chamber = createHorizon({
  seed,
  law: "affine-recurrence",
  architecture: revision,
  years: 30,
});
while (chamber.tick < 25 * 48) stepHorizon(chamber);
const view = citizenView(chamber);
const lostKeys = new Set(
  chamber.sealed.lost.map((r) => r.input + ":" + r.prev + ":" + r.actual),
);
for (const row of view.notebook)
  assert.equal(lostKeys.has(row.input + ":" + row.prev + ":" + row.recorded), false);
assert.ok(chamber.sealed.lost.length > 0);
assert.ok(view.gaps.length > 0);
assert.equal(JSON.stringify(view.publicArchive).includes("runnerUp"), false);
assert.ok(view.privateContrasts.length > 0);
assert.equal(JSON.stringify(view).includes("affine:" + truth.q), false);
const banned = /artificial|simulation|simulated|creator|consciousness|nyx|grok/i;
assert.equal(banned.test(JSON.stringify(view)), false);
for (const note of view.slate) assert.equal(banned.test(note.text), false);

const stoneSeed = 17;
const stones = runMarkedStones(stoneSeed, "revision");
const stoneReflex = runMarkedStones(stoneSeed, "reflex");
const stoneBad = runMarkedStones(stoneSeed, "corrupted");
assert.deepEqual(stones.guess, trueStone(stoneSeed));
assert.equal(stones.claimed, true);
assert.equal(stoneReflex.guess, null);
assert.equal(stoneReflex.claimed, false);
assert.equal(stoneBad.claimed, false);
assert.equal(stoneBad.unresolved, true);
assert.equal(markedStoneEcho(stoneSeed, 2), markedStoneEcho(stoneSeed, 2));
assert.notEqual(markedStoneEcho(stoneSeed, 0), markedStoneEcho(stoneSeed, 1));

const forced = JSON.parse(JSON.stringify(createHorizon({
  seed: 3,
  law: "affine-recurrence",
  architecture: reflex,
  years: 1,
})));
const otherMind = JSON.parse(JSON.stringify(createHorizon({
  seed: 3,
  law: "affine-recurrence",
  architecture: revision,
  years: 1,
})));
const readings = [];
for (const input of [0, 1, 2, 3, 1]) {
  const prev = forced.sealed.hidden;
  const actual =
    forced.sealed.kind === "affine-recurrence"
      ? prev + forced.sealed.q * input + forced.sealed.r
      : 0;
  forced.sealed.hidden = actual;
  const prev2 = otherMind.sealed.hidden;
  const actual2 = prev2 + otherMind.sealed.q * input + otherMind.sealed.r;
  otherMind.sealed.hidden = actual2;
  readings.push([actual, actual2]);
}
assert.deepEqual(
  readings.map((pair) => pair[0]),
  readings.map((pair) => pair[1]),
);

console.log(
  "PASS: reproducible checkpoints at 1, 5, 10, 25, 50, 100, 250 and 500 years; in-grammar recurrence identified only with belief revision; reflex and frozen-belief controls do not claim; out-of-grammar residue stays unresolved; curiosity, counterfactual contrast, autobiographical trace, plan-abandonment and shared samples change later actions; inheritance drops a real page and is not treated as a discovery; later clean notes can restore the candidate; marked stones identify only from echoes; citizen-facing text omits the sealed rule and forbidden framings. This does not show subjective consciousness.",
);
