import fs from "node:fs";
import { BINGO_LINE_INDICES } from "./bingo-engine.mjs";
import {
  ALL_DOTS_EDGES,
  countBoxSides,
  getAdjacentBoxes,
  getBoxEdges,
} from "./dots-engine.mjs";
import { NPAT_CATEGORIES } from "./npat-engine.mjs";
import { BOT_DRAWABLE_WORDS, getScribbleBotStrokes } from "./scribble-drawings.mjs";
import { SCRIBBLE_WORDS } from "./scribble-engine.mjs";

const NPAT_DICTIONARY = JSON.parse(
  fs.readFileSync(new URL("./npat-dictionary.json", import.meta.url), "utf8"),
);

export const BOT_PROFILES = {
  beginner: {
    difficulty: "beginner",
    name: "DoodleBot",
    label: "Beginner",
    minDelayMs: 1800,
    maxDelayMs: 3400,
  },
  medium: {
    difficulty: "medium",
    name: "Sketchy",
    label: "Medium",
    minDelayMs: 1450,
    maxDelayMs: 2600,
  },
  pro: {
    difficulty: "pro",
    name: "PaperChamp",
    label: "Pro",
    minDelayMs: 1200,
    maxDelayMs: 1950,
  },
};

export function getBotProfile(difficulty = "medium") {
  return BOT_PROFILES[difficulty] ?? BOT_PROFILES.medium;
}

/**
 * Returns a realistic human-like thinking delay strictly between 1.2s and 3.5s.
 */
export function getBotDelayMs(difficulty = "medium") {
  const profile = getBotProfile(difficulty);
  const span = profile.maxDelayMs - profile.minDelayMs;
  return Math.round(profile.minDelayMs + Math.random() * span);
}

const REACTIONS = {
  scored: [
    "Boom! Points on the page!",
    "Clean ink, clean score!",
    "Haha, spotted that right away!",
    "Watch out, pencil is warming up!",
  ],
  blocked: [
    "Hey, you blocked my line!",
    "Oof, nice defensive move!",
    "Wait, I needed that square!",
    "Sneaky move, human!",
  ],
  lost_round: [
    "Whoa, speedy hands!",
    "Okay okay, you win this round.",
    "Fair play! Next round is mine.",
    "My ink slipped on that one!",
  ],
  won_round: [
    "Victory on the notebook!",
    "Top of the sheet! Rematch?",
    "Sharpest pencil in the room!",
  ],
};

export function getBotReaction(event) {
  const list = REACTIONS[event] ?? REACTIONS.scored;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * ===================== 5x5 BINGO BOT AI =====================
 */
export function pickBingoBotNumber(board, calledNumbers, difficulty = "medium") {
  const calledSet = new Set(calledNumbers ?? []);
  const availableCells = [];
  for (let i = 0; i < board.length; i++) {
    const val = board[i];
    if (val !== null && !calledSet.has(val)) {
      availableCells.push({ cellIdx: i, num: val });
    }
  }
  if (availableCells.length === 0) return null;

  // Beginner: picks random uncrossed numbers
  if (difficulty === "beginner") {
    return availableCells[Math.floor(Math.random() * availableCells.length)].num;
  }

  // Precompute crossed count per Bingo line
  const lineCrossedCount = BINGO_LINE_INDICES.map((cells) => {
    let count = 0;
    for (const cIdx of cells) {
      if (calledSet.has(board[cIdx])) count += 1;
    }
    return count;
  });

  // Medium: prioritizes numbers advancing lines already with 2 or 3 crossed cells
  if (difficulty === "medium") {
    let bestScore = -1;
    let candidates = [];
    for (const item of availableCells) {
      let score = 0;
      for (let lIdx = 0; lIdx < BINGO_LINE_INDICES.length; lIdx++) {
        if (!BINGO_LINE_INDICES[lIdx].includes(item.cellIdx)) continue;
        const crossed = lineCrossedCount[lIdx];
        if (crossed === 4) score += 500;
        else if (crossed === 3) score += 120;
        else if (crossed === 2) score += 45;
        else if (crossed === 1) score += 8;
        else score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        candidates = [item.num];
      } else if (score === bestScore) {
        candidates.push(item.num);
      }
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // Pro: evaluates multi-line intersections + center control + closest line completion
  let bestProScore = -1;
  let bestProNums = [];
  for (const item of availableCells) {
    let score = item.cellIdx === 12 ? 35 : 0; // Center tile advances 4 lines
    let intersectingLines = 0;

    for (let lIdx = 0; lIdx < BINGO_LINE_INDICES.length; lIdx++) {
      if (!BINGO_LINE_INDICES[lIdx].includes(item.cellIdx)) continue;
      intersectingLines += 1;
      const crossed = lineCrossedCount[lIdx];
      if (crossed === 4) score += 10000;
      else if (crossed === 3) score += 700;
      else if (crossed === 2) score += 110;
      else if (crossed === 1) score += 18;
      else score += 4;
    }

    score += intersectingLines * 12;

    if (score > bestProScore) {
      bestProScore = score;
      bestProNums = [item.num];
    } else if (score === bestProScore) {
      bestProNums.push(item.num);
    }
  }
  return bestProNums[Math.floor(Math.random() * bestProNums.length)];
}

/**
 * ===================== NPAT BOT AI =====================
 */
const SILLY_MISSES = ["Potato", "Waffle", "Cloud", "Noodle", "Banana"];

function pickWordFromList(list, usedSet) {
  const fresh = list.filter((w) => !usedSet.has(w.toLowerCase()));
  const pool = fresh.length > 0 ? fresh : list;
  return pool[Math.floor(Math.random() * pool.length)] ?? "";
}

/**
 * Builds a step-by-step writing plan for the Bot across the 45s NPAT round.
 */
export function generateNpatBotPlan(letter, difficulty = "medium", usedWordsSet = new Set()) {
  const upper = String(letter || "A").toUpperCase();
  const entry = NPAT_DICTIONARY[upper] ?? NPAT_DICTIONARY.A;
  const answers = { name: "", place: "", animal: "", thing: "" };

  const shuffledCats = [...NPAT_CATEGORIES].sort(() => Math.random() - 0.5);

  if (difficulty === "beginner") {
    // Fill 2 or 3 categories slowly; leave 1 blank or make an occasional silly miss
    const leaveBlankCat = shuffledCats[0];
    const missCat = Math.random() < 0.35 ? shuffledCats[1] : null;
    for (const cat of NPAT_CATEGORIES) {
      if (cat === leaveBlankCat) {
        answers[cat] = "";
      } else if (cat === missCat) {
        answers[cat] = SILLY_MISSES[Math.floor(Math.random() * SILLY_MISSES.length)];
      } else {
        answers[cat] = pickWordFromList(entry[cat].common, usedWordsSet);
      }
    }
    return {
      answers,
      stepDelaysMs: [2400, 3200, 2900, 3100],
      finishEarly: false,
    };
  }

  if (difficulty === "medium") {
    for (const cat of NPAT_CATEGORIES) {
      answers[cat] = pickWordFromList(entry[cat].common, usedWordsSet);
    }
    return {
      answers,
      stepDelaysMs: [1800, 2200, 2100, 2400],
      finishEarly: Math.random() < 0.45,
    };
  }

  // Pro: fills all 4 rapidly with rare 10-pt unique words and finishes early
  for (const cat of NPAT_CATEGORIES) {
    answers[cat] = pickWordFromList(entry[cat].rare, usedWordsSet);
  }
  return {
    answers,
    stepDelaysMs: [1300, 1450, 1400, 1550],
    finishEarly: true,
  };
}

/**
 * ===================== SCRIBBLE BOT AI =====================
 */
export function pickScribbleBotWordAndStrokes(wordChoices = []) {
  const drawableChoice = wordChoices.find((w) =>
    BOT_DRAWABLE_WORDS.includes(w.toUpperCase()),
  );
  const chosen = drawableChoice ?? wordChoices[0] ?? "HOUSE";
  const strokes = getScribbleBotStrokes(chosen);
  return { word: chosen, strokes };
}

/**
 * Progressive hint-matching guess generator for the Bot during human drawing turns.
 */
export function pickScribbleBotGuess({
  secretWord,
  revealedIndices = [],
  guessHistory = [],
  elapsedMs = 0,
  difficulty = "medium",
}) {
  const target = String(secretWord || "").toUpperCase();
  if (!target) return null;
  const triedSet = new Set(guessHistory.map((g) => g.toUpperCase()));

  // Match all words of identical length satisfying every revealed letter slot
  const candidates = SCRIBBLE_WORDS.filter((candidate) => {
    if (candidate.length !== target.length) return false;
    if (triedSet.has(candidate)) return false;
    for (const idx of revealedIndices) {
      if (candidate[idx] !== target[idx]) return false;
    }
    return true;
  });

  if (difficulty === "beginner") {
    // Guesses unrelated/same-length words slowly; may miss or guess very late after 3 hints
    const otherWords = candidates.filter((w) => w !== target);
    if (revealedIndices.length >= 3 && elapsedMs > 46000 && Math.random() < 0.7) {
      return target;
    }
    if (otherWords.length > 0) {
      return otherWords[Math.floor(Math.random() * otherWords.length)];
    }
    const fallbackPool = SCRIBBLE_WORDS.filter(
      (w) => !triedSet.has(w) && w !== target,
    );
    return fallbackPool.length > 0
      ? fallbackPool[Math.floor(Math.random() * fallbackPool.length)]
      : null;
  }

  if (difficulty === "medium") {
    // Narrows candidates gradually and solves around the halfway mark (26s+ or 2 hints)
    if (elapsedMs >= 26000 || revealedIndices.length >= 2 || candidates.length <= 2) {
      return target;
    }
    const wrongSameLen = candidates.filter((w) => w !== target);
    if (wrongSameLen.length > 0) {
      return wrongSameLen[Math.floor(Math.random() * wrongSameLen.length)];
    }
    return target;
  }

  // Pro: nails the word fast once 1 or 2 letters reveal (or ~14s+)
  if (revealedIndices.length >= 1 || elapsedMs >= 14000 || candidates.length === 1) {
    return target;
  }
  const nearMatches = candidates.filter((w) => w !== target);
  if (nearMatches.length > 0) {
    return nearMatches[Math.floor(Math.random() * nearMatches.length)];
  }
  return target;
}

/**
 * ===================== DOTS & BOXES BOT AI =====================
 */

/**
 * Measures how many boxes playing `sacrificeEdge` opens in a chain reaction.
 */
function measureSacrificeChainLength(drawnSet, sacrificeEdge) {
  const simDrawn = new Set(drawnSet);
  simDrawn.add(sacrificeEdge);
  let chainBoxes = 0;

  // Greedily consume every box that reaches 3 sides in the opened corridor
  let found = true;
  while (found) {
    found = false;
    for (let boxIdx = 0; boxIdx < 16; boxIdx++) {
      if (countBoxSides(simDrawn, boxIdx) === 3) {
        for (const e of getBoxEdges(boxIdx)) {
          if (!simDrawn.has(e)) {
            simDrawn.add(e);
            chainBoxes += 1;
            found = true;
            break;
          }
        }
      }
    }
  }
  return chainBoxes;
}

export function pickDotsBotEdge(drawnEdges, difficulty = "medium") {
  const drawnSet = new Set(drawnEdges ?? []);
  const available = ALL_DOTS_EDGES.filter((e) => !drawnSet.has(e));
  if (available.length === 0) return null;

  // Beginner: picks random available edges, sometimes handing over 3-sided boxes
  if (difficulty === "beginner") {
    return available[Math.floor(Math.random() * available.length)];
  }

  // Step 1 (Medium & Pro): Always capture any 3-sided box immediately
  const capturingEdges = available.filter((edgeId) =>
    getAdjacentBoxes(edgeId).some((b) => countBoxSides(drawnSet, b) === 3),
  );
  if (capturingEdges.length > 0) {
    return capturingEdges[Math.floor(Math.random() * capturingEdges.length)];
  }

  // Step 2: Safe edges do not create a 3-sided box on either side
  const safeEdges = available.filter((edgeId) =>
    getAdjacentBoxes(edgeId).every((b) => countBoxSides(drawnSet, b) < 2),
  );

  if (difficulty === "medium") {
    const pool = safeEdges.length > 0 ? safeEdges : available;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Pro: pick safe edges cleanly, otherwise sacrifice the shortest available chain first
  if (safeEdges.length > 0) {
    // Prefer edges touching 0-sided boxes first so chains remain fragmented
    safeEdges.sort((a, b) => {
      const maxSidesA = Math.max(
        ...getAdjacentBoxes(a).map((box) => countBoxSides(drawnSet, box)),
      );
      const maxSidesB = Math.max(
        ...getAdjacentBoxes(b).map((box) => countBoxSides(drawnSet, box)),
      );
      return maxSidesA - maxSidesB;
    });
    const bestTier = Math.max(
      ...getAdjacentBoxes(safeEdges[0]).map((box) => countBoxSides(drawnSet, box)),
    );
    const topSafe = safeEdges.filter(
      (e) =>
        Math.max(
          ...getAdjacentBoxes(e).map((box) => countBoxSides(drawnSet, box)),
        ) === bestTier,
    );
    return topSafe[Math.floor(Math.random() * topSafe.length)];
  }

  // Forced to open a chain: pick the edge giving away the shortest chain
  let shortestChain = Infinity;
  let bestSacrifices = [];
  for (const edgeId of available) {
    const len = measureSacrificeChainLength(drawnSet, edgeId);
    if (len < shortestChain) {
      shortestChain = len;
      bestSacrifices = [edgeId];
    } else if (len === shortestChain) {
      bestSacrifices.push(edgeId);
    }
  }
  return bestSacrifices[Math.floor(Math.random() * bestSacrifices.length)];
}
