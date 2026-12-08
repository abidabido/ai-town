// Isolated unknown-unknown study. Not called by village time.
// Existing citizens, founding records and saves are not read or written.
// A fitting expression is not evidence of subjective experience.

export const UNKNOWN_YEAR_STEPS = 24;
export const UNKNOWN_CHECKPOINT_YEARS = [1, 5, 10, 25, 50, 100, 250, 500, 1000] as const;

export type Expr =
  | { k: "prev" }
  | { k: "in" }
  | { k: "add"; a: Expr; b: Expr }
  | { k: "mul"; a: Expr; b: Expr };

export type MindFlags = {
  invent: boolean;
  reopen: boolean;
  teach: boolean;
  symbols: boolean;
  role: "scientist" | "keeper";
};

export type VeilKind = "constructed" | "none" | "ambiguous" | "control";
export type LawName = "linear" | "quadratic" | "foreign";

export type UnknownRow = { tick: number; prev: number; input: number; actual: number };

export type Question = {
  id: string;
  status: "open" | "shelved" | "resumed";
  opened: number;
  shelved: number | null;
  resumed: number | null;
};

export type NyxEvent = {
  tick: number;
  seed: number;
  population: string;
  kind: string;
  detail: string;
  origin: "programmed" | "learned" | "novel" | "stochastic";
};

export type Mind = {
  flags: MindFlags;
  veil: VeilKind;
  statement: string;
  library: Expr[];
  champion: Expr;
  questions: Question[];
  trace: UnknownRow[];
  anomalies: UnknownRow[];
  epoch: number;
  attempts: number;
  novel: string[];
  symbol: string | null;
  lexicon: Record<string, string>;
  competing: string[];
  insufficient: boolean;
  actions: number[];
};

const PREV: Expr = { k: "prev" };
const INPUT: Expr = { k: "in" };

export function exprId(e: Expr): string {
  if (e.k === "prev") return "prev";
  if (e.k === "in") return "in";
  return e.k + "(" + exprId(e.a) + "," + exprId(e.b) + ")";
}

export function evalExpr(e: Expr, prev: number, input: number): number {
  if (e.k === "prev") return prev;
  if (e.k === "in") return input;
  const a = evalExpr(e.a, prev, input);
  const b = evalExpr(e.b, prev, input);
  return e.k === "add" ? a + b : a * b;
}

export function mainNext(law: LawName, prev: number, input: number): number {
  if (law === "linear") return prev + input;
  if (law === "quadratic") return prev + input * input;
  return prev + (input ^ 1);
}

function dedupe(list: Expr[]): Expr[] {
  const seen = new Set<string>();
  const out: Expr[] = [];
  for (const e of list) {
    const id = exprId(e);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(e);
  }
  return out;
}

function compose(library: Expr[]): Expr[] {
  const basis = library.slice(0, 8);
  const ply: Expr[] = [];
  for (const a of basis)
    for (const b of basis) {
      ply.push({ k: "add", a, b }, { k: "mul", a, b });
    }
  const second: Expr[] = [];
  for (const piece of ply.slice(0, 24)) second.push({ k: "add", a: PREV, b: piece });
  return dedupe([...basis, ...ply, ...second]).slice(0, 80);
}

function score(model: Expr, rows: UnknownRow[]): { exact: number; mae: number } {
  if (!rows.length) return { exact: 0, mae: 1 };
  let exact = 0;
  let err = 0;
  for (const row of rows) {
    const delta = Math.abs(evalExpr(model, row.prev, row.input) - row.actual);
    err += delta;
    if (delta === 0) exact += 1;
  }
  return { exact, mae: err / rows.length };
}

function epochRows(mind: Mind): UnknownRow[] {
  return mind.trace.filter((row) => row.tick >= mind.epoch);
}

function dependsOnInput(model: Expr, rows: UnknownRow[]): boolean {
  const groups = new Map<number, number>();
  const counts = new Map<number, number>();
  for (const row of rows) {
    const err = row.actual - evalExpr(model, row.prev, row.input);
    groups.set(row.input, (groups.get(row.input) ?? 0) + err);
    counts.set(row.input, (counts.get(row.input) ?? 0) + 1);
  }
  if (groups.size < 2) return false;
  const means = [...groups.entries()].map(([input, sum]) => sum / (counts.get(input) ?? 1));
  return Math.max(...means) - Math.min(...means) >= 1;
}

function grow(mind: Mind): boolean {
  if (!mind.flags.invent || mind.flags.role !== "scientist") return false;
  const rows = epochRows(mind);
  const fit = rows.length > 8 ? rows.slice(0, -4) : rows;
  if (fit.length < 8) return false;
  mind.attempts += 1;
  if (dependsOnInput(mind.champion, fit) && !mind.library.some((e) => exprId(e) === "in"))
    mind.library.push(INPUT);
  const before = exprId(mind.champion);
  const beforeScore = score(mind.champion, fit);
  let best = mind.champion;
  let bestScore = beforeScore;
  for (const candidate of compose(mind.library)) {
    const next = score(candidate, fit);
    if (next.exact > bestScore.exact || (next.exact === bestScore.exact && next.mae < bestScore.mae)) {
      best = candidate;
      bestScore = next;
    }
    const id = exprId(candidate);
    if (!mind.library.some((e) => exprId(e) === id) && next.mae + 1e-9 < beforeScore.mae)
      mind.library.push(candidate);
  }
  mind.library = dedupe(mind.library).slice(-16);
  if (!mind.library.some((e) => exprId(e) === exprId(best))) mind.library.push(best);
  if (exprId(best) !== before) {
    mind.champion = best;
    if (exprId(best) !== "prev" && !mind.novel.includes(exprId(best))) mind.novel.push(exprId(best));
  }
  const full = score(mind.champion, fit);
  mind.insufficient = full.exact < fit.length;
  return exprId(mind.champion) !== before;
}

function saltOf(seed: number, population: string): number {
  let h = seed >>> 0;
  for (const ch of population) h = Math.imul(h ^ ch.charCodeAt(0), 101) >>> 0;
  return h;
}

function coin(id: string, salt: number): string {
  let h = salt >>> 0;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const glyphs = "bdfghklmnpqrstvz";
  let word = "";
  let n = h;
  for (let i = 0; i < 4; i++) {
    word += glyphs[n % glyphs.length];
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
  }
  return word;
}

function statementFor(veil: VeilKind): string {
  if (veil === "constructed") return "A note you were given: this bench was constructed.";
  if (veil === "ambiguous") return "Some marks were left before you arrived. Their origin is not recorded.";
  return "";
}

export function makeMind(flags: MindFlags, veil: VeilKind): Mind {
  return {
    flags,
    veil,
    statement: statementFor(veil),
    library: [PREV],
    champion: PREV,
    questions: [{ id: "bench-pattern", status: "open", opened: 0, shelved: null, resumed: null }],
    trace: [],
    anomalies: [],
    epoch: 0,
    attempts: 0,
    novel: [],
    symbol: null,
    lexicon: {},
    competing: [],
    insufficient: true,
    actions: [],
  };
}

function question(mind: Mind): Question {
  return mind.questions[0];
}

function recentExact(mind: Mind): boolean {
  const rows = epochRows(mind).slice(-8);
  return rows.length === 8 && rows.every((row) => evalExpr(mind.champion, row.prev, row.input) === row.actual);
}

function consider(mind: Mind, tick: number, seed: number, population: string, nyx: NyxEvent[]) {
  const q = question(mind);
  if (recentExact(mind)) {
    mind.insufficient = false;
    if (q.status !== "shelved") {
      q.status = "shelved";
      q.shelved = tick;
      if (mind.flags.symbols && !mind.symbol) {
        mind.symbol = coin(exprId(mind.champion), saltOf(seed, population));
        nyx.push({ tick, seed, population, kind: "coined-term", detail: mind.symbol, origin: "novel" });
      }
      nyx.push({
        tick,
        seed,
        population,
        kind: "shelved-question",
        detail: exprId(mind.champion),
        origin: mind.novel.includes(exprId(mind.champion)) ? "novel" : "learned",
      });
    }
    return;
  }
  if (q.status === "shelved") {
    if (!mind.flags.reopen) return;
    q.status = "resumed";
    q.resumed = tick;
    mind.epoch = tick;
    mind.insufficient = true;
    mind.symbol = null;
    nyx.push({ tick, seed, population, kind: "reopened-question", detail: q.id, origin: "learned" });
  }
  if (mind.flags.invent && tick % 6 === 0) {
    const before = exprId(mind.champion);
    if (grow(mind) && exprId(mind.champion) !== before) {
      nyx.push({
        tick,
        seed,
        population,
        kind: "novel-hypothesis",
        detail: exprId(mind.champion),
        origin: "novel",
      });
    } else if (mind.insufficient && tick % 24 === 0) {
      nyx.push({ tick, seed, population, kind: "insufficient", detail: exprId(mind.champion), origin: "learned" });
    }
  }
}

export type Checkpoint = {
  year: number;
  population: string;
  model: string;
  holdoutExact: boolean;
  mae: number;
  novel: number;
  unexplained: number;
  question: string;
  insufficient: boolean;
  attempts: number;
};

function checkpointOf(mind: Mind, year: number, population: string): Checkpoint {
  const rows = epochRows(mind).slice(-8);
  const fit = score(mind.champion, rows);
  return {
    year,
    population,
    model: exprId(mind.champion),
    holdoutExact: rows.length === 8 && fit.exact === 8,
    mae: Number(fit.mae.toFixed(4)),
    novel: mind.novel.length,
    unexplained: mind.anomalies.length,
    question: question(mind).status,
    insufficient: mind.insufficient,
    attempts: mind.attempts,
  };
}

export type PopulationSpec = { name: string; veil: VeilKind; flags: MindFlags };

export const SCIENTIST: MindFlags = {
  invent: true,
  reopen: true,
  teach: true,
  symbols: true,
  role: "scientist",
};
export const NO_REOPEN: MindFlags = { ...SCIENTIST, reopen: false };
export const CONTROL: MindFlags = {
  invent: false,
  reopen: false,
  teach: false,
  symbols: false,
  role: "scientist",
};
export const KEEPER: MindFlags = {
  invent: false,
  reopen: false,
  teach: false,
  symbols: false,
  role: "keeper",
};

export function runStudy(options: {
  seed: number;
  years?: number;
  law: LawName | "shift";
  populations: PopulationSpec[];
}): { checkpoints: Checkpoint[]; minds: Record<string, Mind>; nyx: NyxEvent[] } {
  const years = options.years ?? 80;
  const nyx: NyxEvent[] = [];
  const minds: Record<string, Mind> = {};
  const hidden: Record<string, number> = {};
  for (const pop of options.populations) {
    minds[pop.name] = makeMind(pop.flags, pop.veil);
    hidden[pop.name] = 0;
  }
  const checkpoints: Checkpoint[] = [];
  const gate = options.seed % 5 !== 0;
  for (let tick = 0; tick < years * UNKNOWN_YEAR_STEPS; tick++) {
    const law: LawName =
      options.law === "shift" ? (tick < 40 * UNKNOWN_YEAR_STEPS ? "linear" : "quadratic") : options.law;
    for (const pop of options.populations) {
      const mind = minds[pop.name];
      const input = mind.flags.role === "keeper" ? 0 : tick % 4;
      mind.actions.push(input);
      const prev = hidden[pop.name];
      const actual = mainNext(law, prev, input);
      hidden[pop.name] = actual;
      mind.trace.push({ tick, prev, input, actual });
      if (gate && input === 3 && tick % 17 === 0 && tick > 0) {
        const mark = 100 + input;
        mind.anomalies.push({ tick, prev, input, actual: mark });
        if (mind.anomalies.length === 1)
          nyx.push({ tick, seed: options.seed, population: pop.name, kind: "unexplained-signal", detail: String(mark), origin: "learned" });
      }
      mind.trace = mind.trace.slice(-48);
      consider(mind, tick, options.seed, pop.name, nyx);
    }
    const year = (tick + 1) / UNKNOWN_YEAR_STEPS;
    if (Number.isInteger(year) && (UNKNOWN_CHECKPOINT_YEARS as readonly number[]).includes(year))
      for (const pop of options.populations) checkpoints.push(checkpointOf(minds[pop.name], year, pop.name));
  }
  return { checkpoints, minds, nyx: nyx.filter((e) => e.kind !== "insufficient").slice(-180) };
}

export function exchange(
  speaker: Mind,
  listener: Mind,
  samples: UnknownRow[],
  randomize: boolean,
): { agreed: boolean; competing: number } {
  if (!speaker.symbol) return { agreed: false, competing: 0 };
  const shown = samples.map((row, index) =>
    randomize ? { ...row, actual: samples[(index + 1) % samples.length].actual } : row,
  );
  const fits = dedupe(listener.library).filter((model) =>
    shown.every((row) => evalExpr(model, row.prev, row.input) === row.actual),
  );
  const behavior = (model: Expr) =>
    shown
      .flatMap((row) => [0, 1, 2, 3].map((input) => evalExpr(model, row.prev, input)))
      .join(",");
  const groups = new Map<string, Expr[]>();
  for (const model of fits) {
    const key = behavior(model);
    groups.set(key, [...(groups.get(key) ?? []), model]);
  }
  listener.competing = [...groups.keys()];
  if (groups.size !== 1) return { agreed: false, competing: groups.size };
  const only = [...groups.values()][0][0];
  const speakerKey = behavior(speaker.champion);
  listener.lexicon[speaker.symbol] = exprId(only);
  return { agreed: speakerKey === behavior(only), competing: 1 };
}

export function teach(parent: Mind, child: Mind, distort: number): void {
  const oral: Expr =
    distort === 0 ? parent.champion : { k: "add", a: parent.champion, b: INPUT };
  child.library = dedupe([...child.library, oral, parent.champion]);
  child.champion = oral;
  child.questions.push({
    id: "taught-" + exprId(parent.champion),
    status: "open",
    opened: child.trace.length,
    shelved: null,
    resumed: null,
  });
}

export function reconstruct(models: Expr[], archive: UnknownRow[]): { chosen: string | null; unresolved: boolean } {
  const exact = dedupe(models).filter((model) =>
    archive.length > 0 && archive.every((row) => evalExpr(model, row.prev, row.input) === row.actual),
  );
  if (exact.length !== 1) return { chosen: null, unresolved: true };
  return { chosen: exprId(exact[0]), unresolved: false };
}

export function attemptCrossing(mind: Mind, symbol: number): { ok: boolean; reason: string } {
  if (mind.anomalies.length < 4) return { ok: false, reason: "no separate pattern is recorded" };
  const observed = new Set(mind.anomalies.map((row) => row.input + ":" + row.actual));
  const echo = 100 + symbol;
  if (!observed.has(symbol + ":" + echo))
    return { ok: false, reason: "the recorded marks do not cover this symbol" };
  return { ok: true, reason: "one observed mark matched" };
}

export function initialModelIds(): string[] {
  return ["prev"];
}
