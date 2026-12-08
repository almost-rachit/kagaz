import { BOT_DRAWABLE_WORDS } from "./scribble-drawings.mjs";

export const SCRIBBLE_DRAW_SECONDS = 60;
export const SCRIBBLE_TURN_END_SECONDS = 5;
export const SCRIBBLE_ROUNDS = 2;
export const SCRIBBLE_DRAWER_BONUS_PER_GUESS = 50;

export const SCRIBBLE_WORDS = [
  "ANCHOR",
  "AIRPLANE",
  "APPLE",
  "BACKPACK",
  "BALLOON",
  "BANANA",
  "BICYCLE",
  "BRIDGE",
  "BUTTERFLY",
  "CACTUS",
  "CAMERA",
  "CANDLE",
  "CAR",
  "CASTLE",
  "CAT",
  "CLOCK",
  "COMPASS",
  "CROWN",
  "DIAMOND",
  "DINOSAUR",
  "DOLPHIN",
  "DRAGON",
  "DRUM",
  "ELEPHANT",
  "ENVELOPE",
  "FEATHER",
  "FIREWORK",
  "FISH",
  "FOUNTAIN",
  "GIRAFFE",
  "GLASSES",
  "GLOBE",
  "GUITAR",
  "HAMMER",
  "HELICOPTER",
  "HOUSE",
  "ICEBERG",
  "IGLOO",
  "ISLAND",
  "JELLYFISH",
  "KANGAROO",
  "KEYHOLE",
  "KITE",
  "LADDER",
  "LANTERN",
  "LIGHTHOUSE",
  "MAGNET",
  "MICROSCOPE",
  "MOUNTAIN",
  "MUSHROOM",
  "NECKLACE",
  "NOTEBOOK",
  "OCTOPUS",
  "OWL",
  "PARACHUTE",
  "PENGUIN",
  "PIZZA",
  "PYRAMID",
  "RAINBOW",
  "ROBOT",
  "ROCKET",
  "SAILBOAT",
  "SANDWICH",
  "SCISSORS",
  "SKATEBOARD",
  "SNOWMAN",
  "SPACESHIP",
  "STARFISH",
  "SUBMARINE",
  "SUITCASE",
  "SUN",
  "SUNFLOWER",
  "TEAPOT",
  "TELESCOPE",
  "TORNADO",
  "TREASURE",
  "TREE",
  "TROPHY",
  "UMBRELLA",
  "VIOLIN",
  "VOLCANO",
  "WATERFALL",
  "WHALE",
  "WINDMILL",
  "WIZARD",
  "ZEBRA",
];

/**
 * Picks 3 distinct drawable prompt words, avoiding words already played in this match.
 */
export function pickThreeRandomWords(usedWords = []) {
  const usedSet = new Set(usedWords.map((w) => w.toUpperCase()));
  let pool = SCRIBBLE_WORDS.filter((w) => !usedSet.has(w));
  if (pool.length < 3) {
    pool = [...SCRIBBLE_WORDS];
  }
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}

/**
 * Picks 3 words when the Bot is drawing, ensuring drawable SVG words are included.
 */
export function pickThreeRandomWordsForBot(usedWords = []) {
  const usedSet = new Set(usedWords.map((w) => w.toUpperCase()));
  let pool = BOT_DRAWABLE_WORDS.filter((w) => !usedSet.has(w));
  if (pool.length < 3) {
    pool = [...BOT_DRAWABLE_WORDS];
  }
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}

/**
 * Formats a secret word into blank underscore tokens with optional revealed hint letters.
 */
export function maskWordAsUnderscores(word, revealedIndices = []) {
  if (!word) return "";
  const revealed = new Set(revealedIndices);
  return word
    .split("")
    .map((ch, idx) => {
      if (ch === " ") return "  ";
      return revealed.has(idx) ? ch : "_";
    })
    .join(" ");
}

/**
 * Normalizes a chat guess or secret prompt for case-insensitive exact matching.
 */
export function normalizeGuess(text) {
  return String(text ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Computes speed-based guesser points (250 instant -> 100 at 0s left).
 */
export function computeScribbleGuesserPoints(
  remainingMs,
  totalMs = SCRIBBLE_DRAW_SECONDS * 1000,
) {
  const ratio = Math.max(0, Math.min(1, remainingMs / Math.max(1, totalMs)));
  return 100 + Math.round(ratio * 150);
}
