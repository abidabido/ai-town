const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  ts = require("typescript");
const root = fs.mkdtempSync(os.tmpdir() + "/genesis-horizon-run-");
fs.writeFileSync(
  path.join(root, "horizon.cjs"),
  ts.transpileModule(fs.readFileSync("data/genesisHorizon.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
);
const { runHorizon, runMarkedStones, REVISION_ARCHITECTURE, REFLEX_ARCHITECTURE } =
  require(root + "/horizon.cjs");

const seed = 271828;
const jobs = [
  ["revision / affine", REVISION_ARCHITECTURE, "affine-recurrence"],
  ["reflex / affine", REFLEX_ARCHITECTURE, "affine-recurrence"],
  [
    "revision / residue",
    { ...REVISION_ARCHITECTURE, transmit: false },
    "modular-residue",
  ],
];
for (const [label, architecture, law] of jobs) {
  const report = runHorizon({ seed, law, architecture, years: 500 });
  console.log("\n" + label);
  console.log(
    "claimed=" +
      report.claimed +
      " unresolved=" +
      report.unresolved +
      " finalMae=" +
      report.finalMae.toFixed(3) +
      " claimTick=" +
      report.claimTick +
      " institution=" +
      (report.institution ?? "none"),
  );
  for (const point of report.checkpoints)
    console.log(
      "  year " +
        String(point.year).padStart(3) +
        " mae=" +
        point.meanAbsError.toFixed(3) +
        " belief=" +
        point.maxBelief.toFixed(3) +
        " family=" +
        point.topFamily +
        " claimed=" +
        point.claimed +
        " unresolved=" +
        point.unresolved +
        " doubt=" +
        point.doubt +
        " gen=" +
        point.generation +
        " gaps=" +
        point.gaps,
    );
}
const stones = runMarkedStones(seed, "revision");
console.log("\nmarked stones claimed=" + stones.claimed + " unresolved=" + stones.unresolved);
console.log("note: " + stones.note);
console.log(
  "\nSealed coefficients are omitted from this report. A claim is an internal confidence rule, not evidence of subjective experience.",
);
