// Read-only compatibility notes for a later hook into genesis-private.
// This module does not import the living world and does not write a save.

export const THOUGHT_BRIDGE = {
  repository: "abidabido/genesis-private",
  inspectedTip: "eaef426019305be3baabf0ae52eb20095a33c593",
  inspectedBranch: "genesis/loop-verification",
  wired: false,
  doNotOverwrite: ["life.cognition", "life.memory", "citizens", "life.people"],
  existingCognition:
    "life.cognition version 1 is a meeting-decision pilot for at most two existing adults. Do not replace its models.",
  existingMemory: "life.memory diaries record actor-only events. Bench notes are not those diaries.",
  additiveJournal: "life.people[id].journal.pages",
  additiveBeliefPrefix: "bench:",
} as const;

export type ThoughtKind = "observation" | "imagination" | "inference" | "memory";

export type ThoughtNote = {
  citizenId: number;
  tick: number;
  kind: ThoughtKind;
  text: string;
};

export type JournalPage = {
  creator: number;
  owner: number;
  tick: number;
  quality: number;
  text: string;
  transfers: { from: number; to: number; tick: number }[];
};

export function journalPage(note: ThoughtNote): JournalPage {
  return {
    creator: note.citizenId,
    owner: note.citizenId,
    tick: note.tick,
    quality: note.kind === "observation" ? 2 : 1,
    text: note.kind + ": " + note.text,
    transfers: [],
  };
}

export function beliefKey(note: ThoughtNote): string | null {
  if (note.kind === "imagination" || note.kind === "memory") return null;
  return THOUGHT_BRIDGE.additiveBeliefPrefix + note.kind;
}
