export const NPAT_CATEGORIES = ["name", "place", "animal", "thing"];
export const NPAT_MAX_ROUNDS = 5;
export const NPAT_WRITING_SECONDS = 45;
export const NPAT_GRACE_SECONDS = 5;
export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function createEmptyNpatAnswers() {
  return { name: "", place: "", animal: "", thing: "" };
}

export function createEmptyNpatTimestamps() {
  return { name: null, place: null, animal: null, thing: null };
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
 * Computes per-player, per-category points and clash status for a round:
 * - Unique valid (approved & non-empty) word: 10 points ("unique")
 * - Duplicate valid word across 2+ players: 10 points ONLY to fastest timestamp ("faster"),
 *   and 0 points to all slower duplicate players ("too_slow")
 * - Blank or rejected word: 0 points ("invalid")
 */
export function computeNpatRoundScores(players, approvals) {
  /** @type {Record<string, Record<string, number>>} */
  const cellPoints = {};
  /** @type {Record<string, Record<string, "unique" | "faster" | "too_slow" | "invalid">>} */
  const clashStatus = {};
  /** @type {Record<string, number>} */
  const roundTotals = {};

  for (const player of players) {
    cellPoints[player.playerId] = { name: 0, place: 0, animal: 0, thing: 0 };
    clashStatus[player.playerId] = {
      name: "invalid",
      place: "invalid",
      animal: "invalid",
      thing: "invalid",
    };
    roundTotals[player.playerId] = 0;
  }

  for (const cat of NPAT_CATEGORIES) {
    /** @type {Map<string, { playerId: string; ts: number }[]>} */
    const wordOwners = new Map();

    players.forEach((player, orderIdx) => {
      const ans = player.npatAnswers ?? createEmptyNpatAnswers();
      const isApproved = Boolean(approvals?.[player.playerId]?.[cat]);
      const norm = normalizeWord(ans[cat]);
      if (!isApproved || !norm) return;

      const rawTs = player.npatTimestamps?.[cat];
      const cleanTs =
        typeof rawTs === "number" && Number.isFinite(rawTs) && rawTs >= 0
          ? rawTs
          : 999999 + orderIdx;

      if (!wordOwners.has(norm)) {
        wordOwners.set(norm, []);
      }
      wordOwners.get(norm).push({ playerId: player.playerId, ts: cleanTs });
    });

    for (const owners of wordOwners.values()) {
      if (owners.length === 1) {
        const { playerId } = owners[0];
        cellPoints[playerId][cat] = 10;
        clashStatus[playerId][cat] = "unique";
        roundTotals[playerId] += 10;
        continue;
      }

      // Tie-breaker: lowest completion timestamp wins all 10 points
      const sorted = [...owners].sort((a, b) => a.ts - b.ts);
      sorted.forEach((entry, rankIdx) => {
        if (rankIdx === 0) {
          cellPoints[entry.playerId][cat] = 10;
          clashStatus[entry.playerId][cat] = "faster";
          roundTotals[entry.playerId] += 10;
        } else {
          cellPoints[entry.playerId][cat] = 0;
          clashStatus[entry.playerId][cat] = "too_slow";
        }
      });
    }
  }

  return { cellPoints, clashStatus, roundTotals };
}
