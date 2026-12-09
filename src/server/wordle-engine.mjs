import fs from "node:fs";

const WORDLE_DATA = JSON.parse(
  fs.readFileSync(new URL("../data/wordle-words.json", import.meta.url), "utf8"),
);

export const WORDLE_TARGETS = WORDLE_DATA.targets
  .map((w) => String(w).trim().toUpperCase())
  .filter((w) => /^[A-Z]{5}$/.test(w));

export const WORDLE_VALID_SET = new Set([
  ...WORDLE_TARGETS,
  ...WORDLE_DATA.extras
    .map((w) => String(w).trim().toUpperCase())
    .filter((w) => /^[A-Z]{5}$/.test(w)),
]);

export const WORDLE_MAX_GUESSES = 6;

export function pickRandomWordleTarget() {
  return WORDLE_TARGETS[Math.floor(Math.random() * WORDLE_TARGETS.length)] ?? "PAPER";
}

export function isValidWordleGuess(rawWord) {
  const upper = String(rawWord || "").trim().toUpperCase();
  return /^[A-Z]{5}$/.test(upper) && WORDLE_VALID_SET.has(upper);
}

/**
 * Evaluates a 5-letter guess against the secret target using standard 2-pass Wordle logic.
 * Pass 1 marks exact matches ("correct"), Pass 2 marks misplaced matches ("present")
 * only up to the remaining budget in target, and remaining positions are "absent".
 */
export function evaluateWordleGuess(guessRaw, targetRaw) {
  const guess = String(guessRaw || "").trim().toUpperCase();
  const target = String(targetRaw || "").trim().toUpperCase();
  const result = ["absent", "absent", "absent", "absent", "absent"];
  const remaining = new Map();

  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      result[i] = "correct";
    } else {
      const ch = target[i];
      remaining.set(ch, (remaining.get(ch) ?? 0) + 1);
    }
  }

  for (let i = 0; i < 5; i++) {
    if (result[i] === "correct") continue;
    const ch = guess[i];
    const count = remaining.get(ch) ?? 0;
    if (count > 0) {
      result[i] = "present";
      remaining.set(ch, count - 1);
    }
  }

  return result;
}
