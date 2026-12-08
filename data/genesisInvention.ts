// Isolated invention bench. Not called by village time.
// A composed procedure is not a supplied primitive, and a fit is not experience.

export type Term =
  | { k: "in" }
  | { k: "n"; n: number }
  | { k: "add"; a: Term; b: Term }
  | { k: "sub"; a: Term; b: Term }
  | { k: "lt"; a: Term; b: Term }
  | { k: "ite"; c: Term; y: Term; n: Term }
  | { k: "unknown" };

export type Verdict = { v: number; certain: boolean };

export type Sample = { prev: number; input: number; actual: number };

export type Mind = {
  id: string;
  skepticism: number;
  risk: number;
  persistence: number;
  curiosity: number;
  creativity: number;
  commitment: string;
};

export type NyxEvent = {
  id: string;
  parents: string[];
  tick: number;
  seed: number;
  civ: string;
  kind: string;
  detail: string;
  origin: "programmed" | "learned" | "composed" | "unexplained";
};

const SUPPLIED = new Set(["in", "n", "add", "sub", "lt", "ite", "unknown"]);

export function evalTerm(term: Term, input: number): Verdict {
  if (term.k === "unknown") return { v: 0, certain: false };
  if (term.k === "in") return { v: input, certain: true };
  if (term.k === "n") return { v: term.n, certain: true };
  if (term.k === "ite") {
    const cond = evalTerm(term.c, input);
    if (!cond.certain) return { v: 0, certain: false };
    return evalTerm(cond.v === 1 ? term.y : term.n, input);
  }
  const left = evalTerm(term.a, input);
  const right = evalTerm(term.b, input);
  if (!left.certain || !right.certain) return { v: 0, certain: false };
  if (term.k === "add") return { v: left.v + right.v, certain: true };
  if (term.k === "sub") return { v: left.v - right.v, certain: true };
  return { v: left.v < right.v ? 1 : 0, certain: true };
}

export function predict(tool: Term, prev: number, input: number): Verdict {
  const residual = evalTerm(tool, input);
  if (!residual.certain) return { v: 0, certain: false };
  return { v: prev + residual.v, certain: true };
}

function eqInput(n: number): Term {
  const input: Term = { k: "in" };
  const value: Term = { k: "n", n };
  return {
    k: "sub",
    a: { k: "n", n: 1 },
    b: { k: "add", a: { k: "lt", a: input, b: value }, b: { k: "lt", a: value, b: input } },
  };
}

export function termText(term: Term): string {
  if (term.k === "in") return "in";
  if (term.k === "n") return String(term.n);
  if (term.k === "unknown") return "?";
  if (term.k === "ite") return "ite(" + termText(term.c) + "," + termText(term.y) + "," + termText(term.n) + ")";
  return term.k + "(" + termText(term.a) + "," + termText(term.b) + ")";
}

export function suppliedNodes(term: Term): string[] {
  if (term.k === "ite") return [term.k, ...suppliedNodes(term.c), ...suppliedNodes(term.y), ...suppliedNodes(term.n)];
  if (term.k === "add" || term.k === "sub" || term.k === "lt")
    return [term.k, ...suppliedNodes(term.a), ...suppliedNodes(term.b)];
  return [term.k];
}

export type LearnOptions = { ite: boolean; lt: boolean; minSamples: number; onConflict: "withhold" | "latest" };

export function learnCase(rows: Sample[], options: LearnOptions): {
  tool: Term | null;
  conflicts: number[];
  examined: number;
  reason: string;
} {
  const grouped = new Map<number, number[]>();
  for (const row of rows) {
    const list = grouped.get(row.input) ?? [];
    list.push(row.actual - row.prev);
    grouped.set(row.input, list);
  }
  const conflicts: number[] = [];
  const table = new Map<number, number>();
  let examined = 0;
  for (const [input, values] of grouped) {
    examined += values.length;
    const distinct = [...new Set(values)];
    if (distinct.length !== 1) {
      conflicts.push(input);
      if (options.onConflict !== "latest") continue;
      table.set(input, values[values.length - 1]);
      continue;
    }
    if (values.length < options.minSamples) continue;
    table.set(input, distinct[0]);
  }
  if (!options.ite || !options.lt || table.size === 0)
    return { tool: null, conflicts, examined, reason: conflicts.length ? "a conflict blocks a claim" : "no stable class" };
  let tool: Term = { k: "unknown" };
  for (const [input, residual] of [...table.entries()].sort((a, b) => b[0] - a[0])) {
    examined += 1;
    tool = { k: "ite", c: eqInput(input), y: { k: "n", n: residual }, n: tool };
  }
  return {
    tool,
    conflicts,
    examined,
    reason:
      conflicts.length === 0
        ? "the classes agreed"
        : options.onConflict === "latest"
          ? "the latest result was used"
          : "a conflict blocks a claim",
  };
}

export function baselinePlusMul(rows: Sample[]): { exact: boolean; examined: number } {
  const candidates: ((prev: number, input: number) => number)[] = [
    (prev) => prev,
    (_prev, input) => input,
    (prev, input) => prev + input,
    (prev, input) => prev + input * input,
    (_prev, input) => input * input,
    (prev, input) => prev * input,
    () => 0,
    () => 1,
  ];
  const exact = candidates.some((fn) => rows.every((row) => fn(row.prev, row.input) === row.actual));
  return { exact, examined: candidates.length };
}

export function behavior(tool: Term, inputs = [0, 1, 2, 3]): string {
  return inputs.map((input) => {
    const got = evalTerm(tool, input);
    return got.certain ? String(got.v) : "?";
  }).join(",");
}

export type DelayObservation = {
  t: number;
  action: "draw" | "keep";
  now: number;
  delayed: number | null;
  kind: "observation";
};

export type ImaginedStep = {
  t: number;
  action: "draw" | "keep";
  projected: number;
  kind: "imagination";
  certain: boolean;
};

export function runChoices(imagine: boolean, seedDraws: number, consistent = true): {
  score: number;
  observations: DelayObservation[];
  imagined: ImaginedStep[];
  lateAction: "draw" | "keep";
} {
  const costs = Array(40).fill(0);
  const observations: DelayObservation[] = [];
  const imagined: ImaginedStep[] = [];
  let score = 0;
  let draws = 0;
  let lateAction: "draw" | "keep" = "draw";
  for (let t = 0; t < 16; t++) {
    const known = observations.filter((row) => row.action === "draw" && row.delayed !== null);
    const stable = known.length >= 2 && new Set(known.map((row) => row.delayed)).size === 1;
    let action: "draw" | "keep";
    if (t < seedDraws) action = t % 2 === 0 ? "draw" : "keep";
    else if (!imagine || !stable) action = "draw";
    else {
      const penalty = known[0].delayed ?? 0;
      const drawProjected = 2 + penalty;
      const keepProjected = 0;
      imagined.push(
        { t, action: "draw", projected: drawProjected, kind: "imagination", certain: true },
        { t, action: "keep", projected: keepProjected, kind: "imagination", certain: true },
      );
      action = drawProjected > keepProjected ? "draw" : "keep";
    }
    lateAction = action;
    const now = action === "draw" ? 2 : 0;
    if (action === "draw") {
      costs[t + 2] += !consistent && draws >= 1 ? -1 : -5;
      draws += 1;
    }
    score += now + costs[t];
    const earlier = observations.find((row) => row.t === t - 2 && row.action === "draw");
    if (earlier) earlier.delayed = costs[t];
    observations.push({ t, action, now, delayed: null, kind: "observation" });
  }
  return { score, observations, imagined, lateAction };
}

export type Part = "stone" | "paper" | "coil" | "thread";

const TRIALS: [Part, Part][] = [
  ["paper", "stone"],
  ["paper", "coil"],
  ["stone", "coil"],
  ["coil", "thread"],
  ["paper", "thread"],
  ["stone", "thread"],
];

function deviceReading(parts: [Part, Part], pulse: number, t: number): number {
  const key = [...parts].sort().join("+");
  if (key === "coil+thread") return pulse;
  if (key === "paper+stone") return t % 2;
  return 0;
}

export function seekInstrument(mind: Mind, ticks = 18): {
  tried: string[];
  kept: string | null;
  falseLeads: string[];
  bellAccuracy: number | null;
  skipped: boolean;
} {
  if (mind.curiosity <= 0) return { tried: [], kept: null, falseLeads: [], bellAccuracy: null, skipped: true };
  const budget = mind.risk >= 50 ? TRIALS.length : 1;
  const series = Array.from({ length: ticks }, (_, t) => ({
    t,
    pulse: t % 3 === 0 ? 1 : 0,
    bellNext: t % 3 === 0 ? 1 : 0,
  }));
  const fit = series.slice(0, 9);
  const hold = series.slice(9);
  const tried: string[] = [];
  const falseLeads: string[] = [];
  let kept: string | null = null;
  let bellAccuracy: number | null = null;
  for (const parts of TRIALS.slice(0, budget)) {
    const name = [...parts].sort().join("+");
    tried.push(name);
    const scoreOf = (rows: typeof series) =>
      rows.filter((row) => deviceReading(parts, row.pulse, row.t) === row.bellNext).length / rows.length;
    if (scoreOf(fit) >= 0.99 && scoreOf(hold) >= 0.99) {
      kept = name;
      bellAccuracy = scoreOf(hold);
      break;
    }
    if (scoreOf(fit) > scoreOf(hold) + 0.2) falseLeads.push(name);
  }
  return { tried, kept, falseLeads, bellAccuracy, skipped: false };
}

export function findPeriod(values: number[], cap: number): { period: number | null; calls: number } {
  let calls = 0;
  function repeats(period: number, index: number, left: number, seen: number): boolean {
    calls += 1;
    if (calls > cap * values.length) return false;
    if (left <= 0 || index + period >= values.length) return seen > 0;
    if (values[index] !== values[index + period]) return false;
    return repeats(period, index + 1, left - 1, seen + 1);
  }
  for (let period = 1; period <= cap; period++) if (repeats(period, 0, cap, 0)) return { period, calls };
  return { period: null, calls };
}

export type Packet = { symbol: string; samples: { input: number; residual: number }[] };

export function interpretPacket(local: Term | null, packet: Packet, listen: boolean): "silent" | "noise" | "translation" | "incompatible" {
  if (!listen || !local) return "silent";
  const seen = new Map<number, number>();
  for (const sample of packet.samples) {
    const prior = seen.get(sample.input);
    if (prior !== undefined && prior !== sample.residual) return "noise";
    seen.set(sample.input, sample.residual);
  }
  if (seen.size === 0) return "noise";
  const matches = [...seen.entries()].every(([input, residual]) => {
    const got = evalTerm(local, input);
    return got.certain && got.v === residual;
  });
  return matches ? "translation" : "incompatible";
}

export function dropLastCase(term: Term): Term {
  if (term.k !== "ite") return { k: "unknown" };
  if (term.n.k !== "ite") return { k: "unknown" };
  return { ...term, n: dropLastCase(term.n) };
}

export function coin(behaviorKey: string, salt: string): string {
  let h = 2166136261;
  for (const ch of behaviorKey + "|" + salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const glyphs = "bdfghklmnpqrstvz";
  let word = "";
  for (let i = 0; i < 4; i++) {
    word += glyphs[h % glyphs.length];
    h = Math.imul(h, 1664525) + 1013904223 >>> 0;
  }
  return word;
}

export function mergeTables(left: Sample[], right: Sample[], minSamples: number): { tool: Term | null; covered: number[] } {
  const learned = learnCase([...left, ...right], { ite: true, lt: true, minSamples, onConflict: "withhold" });
  const covered = [0, 1, 2, 3].filter((input) => learned.tool && evalTerm(learned.tool, input).certain);
  return { tool: learned.tool, covered };
}

export function credibility(hits: number, trials: number, members: number): number {
  void members;
  if (trials <= 0) return 0;
  return hits / trials;
}

export function mayReopen(persistence: number, avoided: boolean): { allowed: boolean; reason: string } {
  if (!avoided) return { allowed: true, reason: "no avoidance mark" };
  if (persistence >= 70) return { allowed: true, reason: "persistence outweighs the avoidance mark" };
  return { allowed: false, reason: "the school avoids this procedure" };
}

export function observatoryReport(events: NyxEvent[]) {
  const count = (origin: NyxEvent["origin"]) => events.filter((event) => event.origin === origin).length;
  return {
    programmed: count("programmed"),
    learned: count("learned"),
    composed: count("composed"),
    unexplained: count("unexplained"),
    guided: false,
    originsDistinct: SUPPLIED.has("lt") && SUPPLIED.has("ite"),
  };
}

export function noteExperience(mind: Mind, failed: boolean): Mind {
  if (!failed) return { ...mind, commitment: "the classes agreed" };
  return {
    ...mind,
    skepticism: Math.min(100, mind.skepticism + 12),
    commitment: "a conflict should have blocked the claim",
  };
}

export function makeMind(id: string, patch: Partial<Mind>): Mind {
  return {
    id,
    skepticism: 20,
    risk: 80,
    persistence: 40,
    curiosity: 70,
    creativity: 50,
    commitment: "no standing procedure",
    ...patch,
  };
}
