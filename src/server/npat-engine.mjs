export const NPAT_CATEGORIES = ["name", "place", "animal", "thing"];
export const NPAT_MAX_ROUNDS = 5;
export const NPAT_WRITING_SECONDS = 45;
export const NPAT_GRACE_SECONDS = 5;
export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function createEmptyNpatAnswers() {
  return { name: "", place: "", animal: "", thing: "" };
}

export function normalizeWord(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function startsWithChosenLetter(raw, letter) {
  const trimmed = String(raw || "").trim();
  if (!trimmed || !letter) return false;
  return trimmed[0].toUpperCase() === letter.toUpperCase();
}

export function getRemainingLetters(usedLetters) {
  const usedSet = new Set(usedLetters || []);
  return ALPHABET.filter((ch) => !usedSet.has(ch));
}

/**
 * Builds initial peer-approval booleans for a round once writing ends:
 * non-empty words starting with `letter` default to true, others default to false.
 */
export function buildInitialApprovals(players, letter) {
  const approvals = {};
  for (const player of players) {
    const ans = player.npatAnswers ?? createEmptyNpatAnswers();
    approvals[player.playerId] = {
      name: startsWithChosenLetter(ans.name, letter),
      place: startsWithChosenLetter(ans.place, letter),
      animal: startsWithChosenLetter(ans.animal, letter),
      thing: startsWithChosenLetter(ans.thing, letter),
    };
  }
  return approvals;
}

/**
 * Computes per-player, per-category points for a round:
 * - 10 pts for a unique valid (approved & non-empty) word
 * - 5 pts when 2+ players have the same valid normalized word
 * - 0 pts for blank or unapproved answers
 */
export function computeNpatRoundScores(players, approvals) {
  /** @type {Record<string, Record<string, number>>} */
  const cellPoints = {};
  /** @type {Record<string, number>} */
  const roundTotals = {};

  for (const player of players) {
    cellPoints[player.playerId] = { name: 0, place: 0, animal: 0, thing: 0 };
    roundTotals[player.playerId] = 0;
  }

  for (const cat of NPAT_CATEGORIES) {
    /** @type {Map<string, string[]>} */
    const wordOwners = new Map();

    for (const player of players) {
      const ans = player.npatAnswers ?? createEmptyNpatAnswers();
      const isApproved = Boolean(approvals?.[player.playerId]?.[cat]);
      const norm = normalizeWord(ans[cat]);
      if (!isApproved || !norm) continue;
      if (!wordOwners.has(norm)) {
        wordOwners.set(norm, []);
      }
      wordOwners.get(norm).push(player.playerId);
    }

    for (const owners of wordOwners.values()) {
      const pts = owners.length === 1 ? 10 : 5;
      for (const pid of owners) {
        cellPoints[pid][cat] = pts;
        roundTotals[pid] += pts;
      }
    }
  }

  return { cellPoints, roundTotals };
}
