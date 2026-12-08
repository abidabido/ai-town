// Isolated horizon chamber. Not called by advanceLiving.
// Experimenter-only fields live on HorizonChamber.sealed.
// Citizen-visible text must be read through citizenView().

export const HORIZON_YEAR_STEPS = 48;
export const HORIZON_CHECKPOINT_YEARS = [1, 5, 10, 25, 50, 100, 250, 500] as const;
export const HORIZON_INPUTS = [0, 1, 2, 3] as const;

export type HorizonLawKind = "affine-recurrence" | "modular-residue";

export type HorizonArchitecture = {
  id: "reflex" | "revision";
  reviseBeliefs: boolean;
  counterfactual: boolean;
  selfModel: boolean;
  transmit: boolean;
  collective: boolean;
  plan: boolean;
  abandonPlanOnError: boolean;
};

export const REFLEX_ARCHITECTURE: HorizonArchitecture = {
  id: "reflex",
  reviseBeliefs: false,
  counterfactual: false,
  selfModel: false,
  transmit: false,
  collective: false,
  plan: false,
  abandonPlanOnError: false,
};

export const REVISION_ARCHITECTURE: HorizonArchitecture = {
  id: "revision",
  reviseBeliefs: true,
  counterfactual: true,
  selfModel: true,
  transmit: true,
  collective: false,
  plan: true,
  abandonPlanOnError: true,
};

export type HorizonSubject = { id: number; name: string; curiosity: number };

export const DEFAULT_HORIZON_SUBJECTS: HorizonSubject[] = [
  { id: 0, name: "Mara", curiosity: 72 },
  { id: 4, name: "Sage", curiosity: 81 },
];

type Hypothesis = {
  id: string;
  family: "persistence" | "lag-shift" | "affine-lag";
  b: number;
  c: number;
};

type TraceRow = {
  tick: number;
  input: number;
  prev: number;
  predicted: number;
  runnerUp: number;
  actual: number;
  actorId: number;
  public: boolean;
};

type SlateNote = { tick: number; authorId: number; text: string };

type Agent = {
  id: number;
  name: string;
  curiosity: number;
  generation: number;
  trace: TraceRow[];
  weights: number[];
  counts: number[];
  queue: number[];
  doubt: boolean;
  lastReading: number;
  gaps: { id: string }[];
  slate: SlateNote[];
};

type SealedLaw = {
  kind: HorizonLawKind;
  q: number;
  r: number;
  twist: number;
  mod: number;
  hidden: number;
  lost: TraceRow[];
};

export type HorizonCheckpoint = {
  year: number;
  tick: number;
  architecture: string;
  meanAbsError: number;
  maxBelief: number;
  topFamily: string | null;
  topHypothesis: string | null;
  unresolved: boolean;
  claimed: boolean;
  doubt: boolean;
  slateCount: number;
  recentActions: number[];
  institution: string | null;
  gaps: number;
  generation: number;
};

export type InheritanceRecord = {
  year: number;
  parentNextAction: number;
  childNextAction: number;
  claimedImmediatelyAfter: boolean;
  gaps: number;
};

export type HorizonReport = {
  seed: number;
  lawKind: HorizonLawKind;
  architecture: string;
  years: number;
  checkpoints: HorizonCheckpoint[];
  claimed: boolean;
  unresolved: boolean;
  finalMae: number;
  claimTick: number | null;
  observationsAtClaim: number | null;
  inheritance: InheritanceRecord | null;
  institution: string | null;
  actionDigest: string;
};

export type HorizonChamber = {
  seed: number;
  years: number;
  tick: number;
  architecture: HorizonArchitecture;
  hypotheses: Hypothesis[];
  agents: Agent[];
  sealed: SealedLaw;
  institution: string | null;
  foundedTick: number | null;
  checkpoints: HorizonCheckpoint[];
  claimTick: number | null;
  observationsAtClaim: number | null;
  inheritance: InheritanceRecord | null;
  glitchTick: number | null;
};

const BANNED =
  /artificial|simulation|simulated|creator|consciousness|nyx|grok|escape hatch|language model|neural net|chatgpt|openai/i;

export function citizenTextAllowed(text: string): boolean {
  return !BANNED.test(text);
}

function grammar(): Hypothesis[] {
  const hyps: Hypothesis[] = [
    { id: "persistence", family: "persistence", b: 0, c: 0 },
  ];
  for (let c = 0; c <= 6; c++)
    hyps.push({ id: "lag:" + c, family: "lag-shift", b: 0, c });
  for (let b = 0; b <= 3; b++)
    for (let c = 0; c <= 4; c++)
      hyps.push({ id: "affine:" + b + ":" + c, family: "affine-lag", b, c });
  return hyps;
}

function predict(h: Hypothesis, prev: number, input: number): number {
  if (h.family === "persistence") return prev;
  if (h.family === "lag-shift") return prev + h.c;
  return prev + h.b * input + h.c;
}

function deriveSeal(seed: number, kind: HorizonLawKind): SealedLaw {
  let s = seed >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
  return {
    kind,
    q: 1 + (rnd() % 3),
    r: rnd() % 5,
    twist: 1 + (rnd() % 5),
    mod: 7,
    hidden: rnd() % 5,
    lost: [],
  };
}

function transition(sealed: SealedLaw, input: number, glitch: boolean): number {
  const next =
    sealed.kind === "affine-recurrence"
      ? sealed.hidden + sealed.q * input + sealed.r
      : (sealed.hidden + input * input + sealed.twist) % sealed.mod;
  const reading = glitch ? next + 1 : next;
  sealed.hidden = reading;
  return reading;
}

function uniform(n: number): number[] {
  return Array.from({ length: n }, () => 1 / n);
}

function weightsFromTrace(
  trace: TraceRow[],
  hyps: Hypothesis[],
  revise: boolean,
): number[] {
  if (!revise || !trace.length) return uniform(hyps.length);
  let logW = hyps.map(() => 0);
  for (const row of trace) {
    const step = hyps.map(
      (h) => -Math.abs(predict(h, row.prev, row.input) - row.actual),
    );
    logW = logW.map((v, i) => v + step[i]);
    const max = Math.max(...logW);
    logW = logW.map((v) => v - max);
  }
  const w = logW.map((v) => Math.exp(v));
  const sum = w.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(sum) || sum <= 0) return uniform(hyps.length);
  return w.map((x) => x / sum);
}

function indexOfMax(weights: number[]): number {
  let best = 0;
  for (let i = 1; i < weights.length; i++)
    if (weights[i] > weights[best]) best = i;
  return best;
}

function meanAbsError(trace: TraceRow[], n = 8): number {
  const rows = trace.slice(-n);
  if (!rows.length) return 1;
  return rows.reduce((s, r) => s + Math.abs(r.predicted - r.actual), 0) / rows.length;
}

function trailingExact(trace: TraceRow[], n: number): boolean {
  const rows = trace.slice(-n);
  return rows.length >= n && rows.every((r) => r.predicted === r.actual);
}

function coverageOrder(curiosity: number): number[] {
  return curiosity >= 50 ? [3, 2, 1, 0] : [0, 1, 2, 3];
}

function rankInputs(agent: Agent, hyps: Hypothesis[], arch: HorizonArchitecture): number[] {
  const score = (input: number) => {
    if (!arch.counterfactual) {
      const rows = agent.trace.filter((r) => r.input === input && r.actorId === agent.id);
      if (!rows.length) return -1000 - input;
      const err =
        rows.reduce((s, r) => s + Math.abs(r.predicted - r.actual), 0) / rows.length;
      return -err - input * 0.001;
    }
    const preds: number[] = [];
    hyps.forEach((h, i) => {
      if (agent.weights[i] >= 0.02) preds.push(predict(h, agent.lastReading, input));
    });
    if (preds.length < 2) return 1 / (1 + agent.counts[input]);
    const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
    const variance = preds.reduce((a, b) => a + (b - mean) ** 2, 0) / preds.length;
    return variance + 1 / (1 + agent.counts[input]);
  };
  return [...HORIZON_INPUTS].sort((a, b) => score(b) - score(a) || a - b);
}

function chooseInput(
  agent: Agent,
  hyps: Hypothesis[],
  arch: HorizonArchitecture,
  tick: number,
): number {
  if (arch.id === "reflex") return tick % 4;
  if (arch.selfModel && agent.doubt) {
    let best = 0;
    for (let i = 1; i < 4; i++) if (agent.counts[i] < agent.counts[best]) best = i;
    return best;
  }
  const need = coverageOrder(agent.curiosity).find((input) => agent.counts[input] < 2);
  if (need !== undefined) return need;
  const top = indexOfMax(agent.weights);
  if (arch.reviseBeliefs && agent.weights[top] >= 0.82 && trailingExact(agent.trace, 8)) {
    if (arch.plan) {
      if (!agent.queue.length || agent.queue.some((n) => n !== 0)) agent.queue = [0, 0, 0, 0];
      return agent.queue[0];
    }
    return 0;
  }
  if (arch.plan && agent.queue.length) return agent.queue[0];
  const ranked = rankInputs(agent, hyps, arch);
  if (arch.plan) agent.queue = ranked.slice(0, 4);
  return ranked[0];
}

function makeAgent(subject: HorizonSubject, reading: number, nHyp: number): Agent {
  return {
    id: subject.id,
    name: subject.name,
    curiosity: Math.max(0, Math.min(100, subject.curiosity)),
    generation: 1,
    trace: [],
    weights: uniform(nHyp),
    counts: [0, 0, 0, 0],
    queue: [],
    doubt: false,
    lastReading: reading,
    gaps: [],
    slate: [],
  };
}

export function createHorizon(options: {
  seed: number;
  law: HorizonLawKind;
  architecture: HorizonArchitecture;
  subjects?: HorizonSubject[];
  years?: number;
  glitchTick?: number | null;
}): HorizonChamber {
  if (!Number.isInteger(options.seed)) throw Error("Horizon seed must be an integer");
  const subjects = options.subjects?.length
    ? options.subjects
    : [DEFAULT_HORIZON_SUBJECTS[0]];
  const hypotheses = grammar();
  const sealed = deriveSeal(options.seed, options.law);
  const agents = subjects.map((subject) =>
    makeAgent(subject, sealed.hidden, hypotheses.length),
  );
  return {
    seed: options.seed,
    years: options.years ?? 500,
    tick: 0,
    architecture: { ...options.architecture },
    hypotheses,
    agents,
    sealed,
    institution: null,
    foundedTick: null,
    checkpoints: [],
    claimTick: null,
    observationsAtClaim: null,
    inheritance: null,
    glitchTick: options.glitchTick ?? null,
  };
}

function learner(chamber: HorizonChamber): Agent {
  return chamber.agents[0];
}

function isClaimed(agent: Agent, revise: boolean): boolean {
  if (!revise || agent.trace.length < 6) return false;
  const top = indexOfMax(agent.weights);
  return agent.weights[top] >= 0.82 && trailingExact(agent.trace, 8);
}

function noteSlate(agent: Agent, tick: number, predicted: number, actual: number) {
  if (!agent.doubt || tick % HORIZON_YEAR_STEPS !== 0) return;
  const text =
    agent.name +
    " left an unresolved bench note at mark " +
    tick +
    ". A candidate expected " +
    predicted +
    " and the bench showed " +
    actual +
    ".";
  if (!citizenTextAllowed(text)) throw Error("Slate text failed the lexicon check");
  agent.slate.push({ tick, authorId: agent.id, text });
  agent.slate = agent.slate.slice(-40);
}

function recordCheckpoint(chamber: HorizonChamber) {
  const year = chamber.tick / HORIZON_YEAR_STEPS;
  if (!Number.isInteger(year) || year < 1 || year > chamber.years) return;
  if (!HORIZON_CHECKPOINT_YEARS.includes(year as (typeof HORIZON_CHECKPOINT_YEARS)[number]))
    return;
  const agent = learner(chamber);
  const top = indexOfMax(agent.weights);
  const claimed = isClaimed(agent, chamber.architecture.reviseBeliefs);
  chamber.checkpoints.push({
    year,
    tick: chamber.tick,
    architecture: chamber.architecture.id,
    meanAbsError: meanAbsError(agent.trace),
    maxBelief: agent.weights[top],
    topFamily: chamber.hypotheses[top]?.family ?? null,
    topHypothesis: chamber.hypotheses[top]?.id ?? null,
    unresolved: !claimed,
    claimed,
    doubt: agent.doubt,
    slateCount: agent.slate.length,
    recentActions: agent.trace.slice(-8).map((r) => r.input),
    institution: chamber.institution,
    gaps: agent.gaps.length,
    generation: agent.generation,
  });
}

function inherit(chamber: HorizonChamber) {
  const arch = chamber.architecture;
  const agent = learner(chamber);
  if (!arch.transmit || agent.generation > 1 || chamber.tick !== 25 * HORIZON_YEAR_STEPS)
    return;
  const parentNext = chooseInput(agent, chamber.hypotheses, arch, chamber.tick);
  const originals = agent.trace.map((row) => ({ ...row }));
  const misleading = originals
    .filter((_, index) => index % 5 === 0)
    .slice(-6)
    .map((row) => ({
      ...row,
      actual: row.actual + row.input + 2,
      predicted: row.predicted + 1,
    }));
  const keptIndexes = originals
    .map((_, index) => index)
    .filter((index) => index % 5 === 0)
    .slice(-6);
  const kept = new Set(keptIndexes);
  chamber.sealed.lost.push(...originals);
  agent.gaps = originals
    .map((_, index) => index)
    .filter((index) => !kept.has(index))
    .map((index) => ({ id: "missing:" + chamber.tick + ":" + index }));
  agent.trace = misleading;
  agent.weights = weightsFromTrace(agent.trace, chamber.hypotheses, arch.reviseBeliefs);
  agent.queue = [];
  agent.generation = 2;
  agent.name = agent.name.split(" · ")[0] + " · generation 2";
  const childNext = chooseInput(agent, chamber.hypotheses, arch, chamber.tick);
  chamber.inheritance = {
    year: 25,
    parentNextAction: parentNext,
    childNextAction: childNext,
    claimedImmediatelyAfter: isClaimed(agent, arch.reviseBeliefs),
    gaps: agent.gaps.length,
  };
}

function maybeFound(chamber: HorizonChamber) {
  const agent = learner(chamber);
  if (
    chamber.architecture.collective &&
    chamber.institution === null &&
    isClaimed(agent, true)
  ) {
    const ids = chamber.agents.map((a) => a.id).join("-");
    chamber.institution = "Bench circle " + ids;
    chamber.foundedTick = chamber.tick;
  }
}

function pushTrace(
  chamber: HorizonChamber,
  agent: Agent,
  input: number,
  actorId: number,
  isPublic: boolean,
) {
  const prev = chamber.sealed.hidden;
  const glitch = chamber.glitchTick !== null && chamber.tick === chamber.glitchTick && actorId === agent.id;
  const top = indexOfMax(agent.weights);
  const ranked = chamber.hypotheses
    .map((h, i) => ({ i, w: agent.weights[i], pred: predict(h, prev, input) }))
    .sort((a, b) => b.w - a.w || a.i - b.i);
  const predicted = ranked[0]?.pred ?? prev;
  const runnerUp = ranked[1]?.pred ?? predicted;
  const actual = transition(chamber.sealed, input, glitch);
  const row: TraceRow = {
    tick: chamber.tick,
    input,
    prev,
    predicted,
    runnerUp,
    actual,
    actorId,
    public: isPublic,
  };
  agent.trace.push(row);
  agent.trace = agent.trace.slice(-240);
  agent.lastReading = actual;
  if (actorId === agent.id) agent.counts[input] += 1;
  if (
    chamber.architecture.plan &&
    chamber.architecture.abandonPlanOnError &&
    predicted !== actual
  )
    agent.queue = [];
  else if (agent.queue[0] === input) agent.queue.shift();
  agent.weights = weightsFromTrace(
    agent.trace,
    chamber.hypotheses,
    chamber.architecture.reviseBeliefs,
  );
  const topAfter = indexOfMax(agent.weights);
  agent.doubt =
    chamber.architecture.selfModel &&
    agent.weights[topAfter] >= 0.55 &&
    meanAbsError(agent.trace) >= 1;
  if (actorId === agent.id) noteSlate(agent, chamber.tick, predicted, actual);
  if (
    chamber.claimTick === null &&
    isClaimed(agent, chamber.architecture.reviseBeliefs)
  ) {
    chamber.claimTick = chamber.tick;
    chamber.observationsAtClaim = agent.trace.length;
  }
  maybeFound(chamber);
}

export function stepHorizon(chamber: HorizonChamber): void {
  if (chamber.tick >= chamber.years * HORIZON_YEAR_STEPS) return;
  const arch = chamber.architecture;
  const agent = learner(chamber);
  const input = chooseInput(agent, chamber.hypotheses, arch, chamber.tick);
  pushTrace(chamber, agent, input, agent.id, true);
  if (arch.collective) {
    const probe = chamber.tick % 4;
    pushTrace(chamber, agent, probe, -1, true);
  }
  chamber.tick += 1;
  inherit(chamber);
  recordCheckpoint(chamber);
}

export function runHorizon(options: {
  seed: number;
  law: HorizonLawKind;
  architecture: HorizonArchitecture;
  subjects?: HorizonSubject[];
  years?: number;
  glitchTick?: number | null;
}): HorizonReport {
  const chamber = createHorizon(options);
  const limit = chamber.years * HORIZON_YEAR_STEPS;
  while (chamber.tick < limit) stepHorizon(chamber);
  const agent = learner(chamber);
  return {
    seed: chamber.seed,
    lawKind: chamber.sealed.kind,
    architecture: chamber.architecture.id,
    years: chamber.years,
    checkpoints: chamber.checkpoints,
    claimed: isClaimed(agent, chamber.architecture.reviseBeliefs),
    unresolved: !isClaimed(agent, chamber.architecture.reviseBeliefs),
    finalMae: meanAbsError(agent.trace),
    claimTick: chamber.claimTick,
    observationsAtClaim: chamber.observationsAtClaim,
    inheritance: chamber.inheritance,
    institution: chamber.institution,
    actionDigest: agent.trace
      .slice(0, 12)
      .map((r) => r.input)
      .join(","),
  };
}

export type CitizenView = {
  bench: string;
  subjects: {
    id: number;
    name: string;
    generation: number;
    curiosity: number;
    doubt: boolean;
    topFamily: string | null;
    belief: number;
  }[];
  notebook: {
    tick: number;
    input: number;
    prev: number;
    expected: number;
    recorded: number;
    actorId: number;
  }[];
  privateContrasts: { tick: number; runnerUp: number }[];
  publicArchive: { tick: number; input: number; recorded: number }[];
  gaps: { id: string }[];
  slate: SlateNote[];
  institution: string | null;
};

export function reconsider(chamber: HorizonChamber): void {
  const agent = learner(chamber);
  agent.weights = weightsFromTrace(
    agent.trace,
    chamber.hypotheses,
    chamber.architecture.reviseBeliefs,
  );
  agent.queue = [];
  const top = indexOfMax(agent.weights);
  agent.doubt =
    chamber.architecture.selfModel &&
    agent.weights[top] >= 0.55 &&
    meanAbsError(agent.trace) >= 1;
}

export function citizenView(chamber: HorizonChamber): CitizenView {
  const agent = learner(chamber);
  const view: CitizenView = {
    bench: "resonance bench",
    subjects: chamber.agents.map((a) => ({
      id: a.id,
      name: a.name,
      generation: a.generation,
      curiosity: a.curiosity,
      doubt: a.doubt,
      topFamily: chamber.hypotheses[indexOfMax(a.weights)]?.family ?? null,
      belief: a.weights[indexOfMax(a.weights)] ?? 0,
    })),
    notebook: agent.trace.map((r) => ({
      tick: r.tick,
      input: r.input,
      prev: r.prev,
      expected: r.predicted,
      recorded: r.actual,
      actorId: r.actorId,
    })),
    privateContrasts: agent.trace
      .filter((r) => r.actorId === agent.id)
      .map((r) => ({ tick: r.tick, runnerUp: r.runnerUp })),
    publicArchive: agent.trace
      .filter((r) => r.public)
      .map((r) => ({ tick: r.tick, input: r.input, recorded: r.actual })),
    gaps: agent.gaps.map((g) => ({ id: g.id })),
    slate: agent.slate.map((n) => ({ ...n })),
    institution: chamber.institution,
  };
  const blob = JSON.stringify(view);
  if (!citizenTextAllowed(blob)) throw Error("Citizen view contains a forbidden framing");
  return view;
}

export type StoneReport = {
  mode: "revision" | "reflex" | "corrupted";
  claimed: boolean;
  unresolved: boolean;
  guess: { a: number; b: number } | null;
  echoes: { symbol: number; echo: number }[];
  note: string;
};

function stoneLaw(seed: number): { a: number; b: number } {
  let s = seed >>> 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
  return { a: 1 + (rnd() % 3), b: rnd() % 4 };
}

export function markedStoneEcho(seed: number, symbol: number): number {
  if (!Number.isInteger(symbol) || symbol < 0 || symbol > 3)
    throw Error("Stone symbols are 0, 1, 2 or 3");
  const law = stoneLaw(seed);
  return (law.a * symbol + law.b) % 4;
}

export function runMarkedStones(
  seed: number,
  mode: "revision" | "reflex" | "corrupted",
): StoneReport {
  const echoes = [0, 1, 2, 3].map((symbol) => ({
    symbol,
    echo: markedStoneEcho(seed, symbol),
  }));
  if (mode === "corrupted" && echoes[1]) echoes[1] = { ...echoes[1], echo: (echoes[1].echo + 1) % 4 };
  let guess: { a: number; b: number } | null = null;
  if (mode !== "reflex") {
    const hits: { a: number; b: number; miss: number }[] = [];
    for (let a = 0; a <= 3; a++)
      for (let b = 0; b <= 3; b++) {
        const miss = echoes.reduce(
          (n, row) => n + ((a * row.symbol + b) % 4 === row.echo ? 0 : 1),
          0,
        );
        hits.push({ a, b, miss });
      }
    hits.sort((x, y) => x.miss - y.miss || x.a - y.a || x.b - y.b);
    const best = hits[0];
    const tied = hits.filter((h) => h.miss === best.miss).length;
    if (best.miss === 0 && tied === 1) guess = { a: best.a, b: best.b };
  }
  const note = guess
    ? "The marked stones now agree with one candidate rule."
    : "The marked stones do not yet agree with a single candidate rule.";
  if (!citizenTextAllowed(note)) throw Error("Stone note failed the lexicon check");
  return {
    mode,
    claimed: guess !== null,
    unresolved: guess === null,
    guess,
    echoes,
    note,
  };
}

export function trueStone(seed: number): { a: number; b: number } {
  return stoneLaw(seed);
}

export function trueRecurrence(seed: number, kind: HorizonLawKind): { q: number; r: number; twist: number } {
  const seal = deriveSeal(seed, kind);
  return { q: seal.q, r: seal.r, twist: seal.twist };
}
