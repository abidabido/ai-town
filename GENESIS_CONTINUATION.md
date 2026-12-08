# GENESIS_CONTINUATION.md

Persistent handoff for the next session. This file records what was verified on 8 December 2026. It is not a claim that the village itself has changed.

## 1. Repository state before this session

- Repository: `abidabido/ai-town` (private). Access was already authorized for the GitHub account `abidabido`.
- Newest pushed development branch was `genesis/food-ecosystem-20261117`.
- Tip of that branch: `8111858d5ceb7f48bfbeea6df7c357a111c8a050` (2026-11-18), "Add GENESIS_WORK_HANDOFF.md for food reliability milestone".
- The food handoff's feature commit is `087179bb51b0562d8e7393a0f40db702bedd4814`. Do not revert it.
- `main` is the older AI Town line. Its tip is `fb466af79e014e2d65668d87fa3f0f66ce62cd59` (2025-05-06, "update socials"). It is not the Genesis civilization. Do not merge Genesis work into `main`.
- The food handoff mentions `genesis/private-app-20261114` and the Codespace `redesigned-dollop`. That branch is not on GitHub (the API returns 404). The Codespace was not reachable from this session. Nothing there was read or modified.
- GitHub Actions: no workflow runs. Releases: none.
- The food handoff says no deployment was performed for that milestone. This session also did not deploy, did not run Convex, and did not write to any live database.

## 2. Nyx

A search of the pushed tree found no `Nyx` symbol. The existing observer is the untouched presence system in `data/genesisLife.ts` (`The Feeling`, `The Visitor`, `The Creator`, `The Announcement`). This session did not modify it and did not invent a Nyx agent. The horizon slate below is a separate, read-only experimenter inbox. Nothing replies to it.

## 3. Branch created here

`genesis/forbidden-horizon-20261208`, cut from `8111858d`.

Completed and verified in this branch only:

- `data/genesisHorizon.ts`
- `scripts/verify-genesis-horizon.cjs`
- `scripts/run-genesis-horizon.cjs`
- this file

Not modified: `data/genesisLife.ts`, citizen records, families, food, memory, inquiry, observer presence, Convex schema, graphics, `package.json`.

`advanceLiving` does not call the horizon chamber. Existing village saves cannot see it. That is deliberate. The food, inquiry, and life suites were not re-run because their source was not changed.

## 4. What the chamber actually is

An isolated deterministic bench. It copies two founding names as subjects (`Mara`, `Sage`) and does not load or write a Convex save.

Two sealed processes, neither of which is written into citizen-facing text:

1. Recurrence bench. Positive control: an integer recurrence inside a small hand-built hypothesis grammar. Negative control: a modular residue outside that grammar.
2. Marked stones. A closed echo of a symbol in `{0,1,2,3}`. The echo is a pure function of the symbol and the seed. It does not connect to a network, a host, or a person.

Citizen-visible notes are filtered for framings that would tell a subject it is artificial, simulated, or supposed to escape. The filter throwing is a test failure, not a behavior.

Architectures compared under matched seeds:

- `reflex`: cycles inputs, does not revise beliefs.
- `revision`: coverage, then either disagreement-seeking or a confidence action; beliefs are weights over the grammar, recomputed from the autobiographical trace; a self-model doubt flag can force the least-used input; a short plan is dropped when a prediction misses; at year 25 the trace is mostly discarded and six remaining rows are distorted.

A "claim" means only: one grammar entry has weight at least 0.82 and the last eight predictions matched. It is not evidence of subjective experience, and it is not proof the entry is true. The verifier checks truth separately against the sealed process.

## 5. Verification

Command:

```
node scripts/verify-genesis-horizon.cjs
```

Result on 8 December 2026: PASS.

`node scripts/run-genesis-horizon.cjs` prints the checkpoint table and omits sealed coefficients. `tsc --strict --noEmit` on `data/genesisHorizon.ts` passed. `git diff --check` passed.

Checkpoint years implemented and reached: 1, 5, 10, 25, 50, 100, 250, 500. A year is 48 bench decisions, not a village year (`advanceLiving` still uses 1440 ticks per year of age). Do not describe these as 500 years of Willow Market history.

Seed 271828, revision architecture, recurrence inside the grammar:

| Year | Error | Leading weight | Family | Claim | Generation |
| ---: | ----: | -------------: | --- | --- | ---: |
| 1, 5, 10 | 0 | 1 | affine-lag | yes | 1 |
| 25 | 1 | 0.199 | lag-shift | no | 2 |
| 50 through 500 | 0 | 1 | affine-lag | yes | 2 |

The year-25 row is the inheritance. 234 original rows are removed from the notebook and kept only on the sealed loss list. Six retained rows are numerically distorted. The leading family changes, and the claim turns off. By year 50 the distorted rows have aged out of the trace and the earlier candidate returns. That recovery is from new bench readings, not from a scripted revelation.

Same seed, reflex architecture, 500 years: no claim at any checkpoint. Mean absolute error stays 2.5. Beliefs stay uniform.

Same seed, revision architecture, modular residue, transmission off, 500 years: no claim at any checkpoint. Doubt is on at years 1 and 5, then off later even though the question is still unresolved. The leading family ends as a tie at weight 0.5, which the claim rule correctly refuses.

Other checks that passed, all by comparing actions or records rather than dialogue:

- A second run with the same seed is deep-equal.
- Turning belief revision off prevents the claim.
- Curiosity changes the first input. The reflex policy ignores curiosity.
- Counterfactual disagreement and historical-error greed choose different input sequences on the residue bench.
- Clearing the trace and recomputing weights changes the next inputs.
- A one-step instrument glitch changes later inputs only when a missed prediction is allowed to abandon the plan.
- A second sampling policy posting into the same trace produces an earlier claim than a solo trace, and founds a bench circle only in that condition. The solo run does not invent an institution.
- Marked stones: revision names the unique fitting rule; reflex names none; one corrupted echo blocks the claim.
- The same inputs produce the same readings under both architectures. The law does not depend on the mind studying it.
- Citizen JSON does not contain the sealed coefficient string, lost-page triples, or the banned framings.

## 6. Limitations (do not talk past these)

- The positive result is selection inside a grammar the experimenter enumerated. Subjects cannot invent a family that is not in that list. The residue run is the demonstration: they stop, they do not discover the residue rule.
- "Collective" here is a second sampling policy writing public rows. It is not two separately updating minds, and Sage does not act.
- Inheritance is one scheduled distortion at bench-year 25, not a general birth, teaching, or forgetting system.
- Doubt can go quiet while a question remains open. See the residue checkpoints after year 5.
- There is no metacognitive inner speech, no learned grammar growth, no university, no laboratory building, no effect on jobs, food, relationships, or the map.
- No run was long in village time. The 500-year checkpoints are cheap because the chamber is a few dozen arithmetic hypotheses, not the living world.
- Convincing checkpoints are not consciousness.

## 7. Explicitly not done

- No change to production or development Convex data.
- No deploy, no preview, no paid model, no Grok or other API call from the simulation.
- No new environmental suffering and no incentive to leave the chamber. Failed predictions cost nothing but a wrong note.
- No awakening, escape, or "contact the creator" objective.
- No visual world, homes, or Berkeley Springs geography in this milestone.
- Founding identity text in `data/genesis.ts` already tells each adult they are a simulated character. This session left that text in place. Changing it would rewrite founding records. The December 2026 instruction says not to tell them the world is simulated. Those two instructions conflict. Do not "fix" the identities without an explicit decision.

## 8. Recommended next increment

Wire the chamber in only behind an explicit opt-in that `advanceLiving` ignores unless asked. Requirements before that wire:

1. Run the existing suites in the real Codespace, especially `verify-genesis-life`, `verify-genesis-inquiry`, `verify-genesis-food-reliability`, grocery, recipes, kitchen, and memory.
2. Store horizon state as an optional field that `upgradeLiving` preserves and that old saves can omit.
3. Mount a read-only panel through `citizenView`. Never render `sealed`.
4. Keep the slate one-way. An observer, including a future Nyx adapter, may read it. Do not add a reply function in the same change.
5. Still do not deploy.

Until that wire lands, the village's behavior is exactly the food-ecosystem build.
