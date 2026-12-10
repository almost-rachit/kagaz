import NPAT_DICTIONARY from "./npat-dictionary.json" with { type: "json" };
import { BATTLESHIP_CELL_COUNT, BATTLESHIP_GRID_SIZE } from "./battleship-engine.mjs";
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
import {
  check3x3Outcome,
  checkGlobalUtttWinner,
  getLegalUtttMoves,
  UTTT_WIN_LINES,
} from "./uttt-engine.mjs";
import { findWordBombCandidates } from "./wordbomb-engine.mjs";
import { evaluateWordleGuess, WORDLE_TARGETS } from "./wordle-engine.mjs";
import { isPlayableUnoCard, UNO_COLORS } from "./uno-engine.mjs";
export { pickChessBotMoveAsync } from "./chess-ai.mjs";
export {
  pickContactBotActionWord,
  pickContactBotClue,
} from "./contact-engine.mjs";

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
      stepDelaysMs: [4200, 4800, 4500, 4900],
      finishEarly: false,
    };
  }

  if (difficulty === "medium") {
    for (const cat of NPAT_CATEGORIES) {
      answers[cat] = pickWordFromList(entry[cat].common, usedWordsSet);
    }
    return {
      answers,
      stepDelaysMs: [2400, 2700, 2500, 2900],
      finishEarly: Math.random() < 0.45,
    };
  }

  // Pro: fills all 4 rapidly with rare 10-pt unique words and realistic fast timestamps
  for (const cat of NPAT_CATEGORIES) {
    answers[cat] = pickWordFromList(entry[cat].rare, usedWordsSet);
  }
  return {
    answers,
    stepDelaysMs: [1550, 1700, 1650, 1850],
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

/**
 * ===================== WORD BOMB BOT AI =====================
 */
export function pickWordBombBotWord(prompt, usedWords = [], difficulty = "medium") {
  const candidates = findWordBombCandidates(prompt, usedWords);
  if (candidates.length === 0) return null;

  const sortedByLen = [...candidates].sort((a, b) => a.length - b.length);

  if (difficulty === "beginner") {
    // Picks common short words slowly; occasionally chokes on tricky prompts
    if (sortedByLen[0].length >= 6 && Math.random() < 0.25) {
      return null;
    }
    const shortPool = sortedByLen.slice(0, Math.max(1, Math.ceil(sortedByLen.length * 0.45)));
    return shortPool[Math.floor(Math.random() * shortPool.length)];
  }

  if (difficulty === "medium") {
    const start = Math.floor(sortedByLen.length * 0.25);
    const end = Math.max(start + 1, Math.ceil(sortedByLen.length * 0.75));
    const midPool = sortedByLen.slice(start, end);
    return midPool[Math.floor(Math.random() * midPool.length)];
  }

  // Pro: rapidly picks longest valid English words
  const longPool = sortedByLen.slice(Math.max(0, sortedByLen.length - Math.max(2, Math.ceil(sortedByLen.length * 0.3))));
  return longPool[Math.floor(Math.random() * longPool.length)];
}

/**
 * ===================== CLASSIC 3x3 TIC-TAC-TOE BOT AI =====================
 */
function classicTttWinner(cells) {
  for (const [a, b, c] of UTTT_WIN_LINES) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return cells[a];
    }
  }
  return cells.every((c) => c !== null) ? "D" : null;
}

function classicTttMinimax(cells, mark, botMark, oppMark, depth = 0, alpha = -Infinity, beta = Infinity) {
  const outcome = classicTttWinner(cells);
  if (outcome === botMark) return 10 - depth;
  if (outcome === oppMark) return depth - 10;
  if (outcome === "D") return 0;

  const maximizing = mark === botMark;
  let best = maximizing ? -Infinity : Infinity;

  for (let idx = 0; idx < 9; idx++) {
    if (cells[idx] !== null) continue;
    const next = [...cells];
    next[idx] = mark;
    const score = classicTttMinimax(
      next,
      maximizing ? oppMark : botMark,
      botMark,
      oppMark,
      depth + 1,
      alpha,
      beta,
    );
    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, score);
    }
    if (beta <= alpha) break;
  }
  return best;
}

/**
 * 3-tier Classic Tic-Tac-Toe Bot:
 * Beginner picks any legal cell, Medium takes wins and blocks threats,
 * Pro plays the optimal Minimax line.
 */
export function pickClassicTttBotMove(cells = [], botMark = "O", difficulty = "medium") {
  const legal = [];
  for (let idx = 0; idx < 9; idx++) {
    if (cells[idx] === null) legal.push(idx);
  }
  if (legal.length === 0) return null;

  const oppMark = botMark === "X" ? "O" : "X";

  if (difficulty === "beginner") {
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const winning = legal.filter((idx) => {
    const next = [...cells];
    next[idx] = botMark;
    return classicTttWinner(next) === botMark;
  });
  if (winning.length > 0) return winning[0];

  const blocking = legal.filter((idx) => {
    const next = [...cells];
    next[idx] = oppMark;
    return classicTttWinner(next) === oppMark;
  });
  if (blocking.length > 0) return blocking[0];

  if (difficulty === "medium") {
    if (cells[4] === null) return 4;
    const corners = [0, 2, 6, 8].filter((idx) => cells[idx] === null);
    if (corners.length > 0) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return legal[Math.floor(Math.random() * legal.length)];
  }

  let bestScore = -Infinity;
  let bestMoves = [];
  for (const idx of legal) {
    const next = [...cells];
    next[idx] = botMark;
    const score = classicTttMinimax(next, oppMark, botMark, oppMark);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? legal[0];
}

/**
 * ===================== ULTIMATE TIC-TAC-TOE BOT AI =====================
 */
function hasImmediateLineWin(cells, mark) {
  for (const [a, b, c] of UTTT_WIN_LINES) {
    const line = [cells[a], cells[b], cells[c]];
    if (
      line.filter((v) => v === mark).length === 2 &&
      line.includes(null)
    ) {
      return true;
    }
  }
  return false;
}

function countTwoInRow(cells, mark) {
  let count = 0;
  for (const [a, b, c] of UTTT_WIN_LINES) {
    const line = [cells[a], cells[b], cells[c]];
    if (line.filter((v) => v === mark).length === 2 && line.includes(null)) {
      count += 1;
    }
  }
  return count;
}

export function pickUtttBotMove(
  boards,
  miniWinners,
  activeBoard,
  botMark = "O",
  difficulty = "medium",
) {
  const legal = getLegalUtttMoves(boards, miniWinners, activeBoard);
  if (legal.length === 0) return null;

  // Beginner: picks random legal move
  if (difficulty === "beginner") {
    return legal[Math.floor(Math.random() * legal.length)];
  }

  const oppMark = botMark === "O" ? "X" : "O";

  // Medium: prioritizes winning local mini-boards or blocking opponent 2-in-a-row
  if (difficulty === "medium") {
    const localWinners = legal.filter(({ boardIdx, cellIdx }) => {
      const next = [...boards[boardIdx]];
      next[cellIdx] = botMark;
      return check3x3Outcome(next) === botMark;
    });
    if (localWinners.length > 0) {
      return localWinners[Math.floor(Math.random() * localWinners.length)];
    }

    const localBlocks = legal.filter(({ boardIdx, cellIdx }) => {
      const next = [...boards[boardIdx]];
      next[cellIdx] = oppMark;
      return check3x3Outcome(next) === oppMark;
    });
    if (localBlocks.length > 0) {
      return localBlocks[Math.floor(Math.random() * localBlocks.length)];
    }

    const centers = legal.filter((m) => m.cellIdx === 4);
    if (centers.length > 0 && Math.random() < 0.6) {
      return centers[Math.floor(Math.random() * centers.length)];
    }
    return legal[Math.floor(Math.random() * legal.length)];
  }

  // Pro: evaluates global win, local win, routing danger, and board control
  let bestScore = -Infinity;
  let bestMoves = [];

  for (const { boardIdx, cellIdx } of legal) {
    let score = 0;

    const nextLocal = [...boards[boardIdx]];
    nextLocal[cellIdx] = botMark;
    const localResult = check3x3Outcome(nextLocal);
    const nextMini = [...miniWinners];
    nextMini[boardIdx] = localResult;

    // 1. Instant global victory
    if (checkGlobalUtttWinner(nextMini) === botMark) {
      score += 50000;
    }

    // 2. Winning local mini-board & macro positioning (center board/corners favored)
    if (localResult === botMark) {
      score += boardIdx === 4 ? 420 : [0, 2, 6, 8].includes(boardIdx) ? 310 : 230;
      score += countTwoInRow(nextMini, botMark) * 350;
    }

    // 3. Blocking opponent local 2-in-a-row inside current mini-board
    const oppBlockTest = [...boards[boardIdx]];
    oppBlockTest[cellIdx] = oppMark;
    if (check3x3Outcome(oppBlockTest) === oppMark) {
      score += 180;
    }

    // 4. Local center & line building
    if (cellIdx === 4) score += 25;
    score += countTwoInRow(nextLocal, botMark) * 35;

    // 5. Routing evaluation: check which mini-board (cellIdx) opponent gets sent to!
    const targetBoardWinnerAfterMove = nextMini[cellIdx];
    if (targetBoardWinnerAfterMove !== null) {
      // Sending opponent to a finished board gives them free-pick anywhere on board!
      score -= 480;
    } else {
      const targetBoardCells = cellIdx === boardIdx ? nextLocal : boards[cellIdx];
      // Avoid sending opponent to an open board where they can immediately win a mini-board
      if (hasImmediateLineWin(targetBoardCells, oppMark)) {
        score -= 420;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [{ boardIdx, cellIdx }];
    } else if (score === bestScore) {
      bestMoves.push({ boardIdx, cellIdx });
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

/**
 * ===================== GRID BATTLESHIP BOT AI =====================
 */
function getOrthogonalNeighbors(cellIdx) {
  const r = Math.floor(cellIdx / BATTLESHIP_GRID_SIZE);
  const c = cellIdx % BATTLESHIP_GRID_SIZE;
  const out = [];
  if (r > 0) out.push((r - 1) * BATTLESHIP_GRID_SIZE + c);
  if (r < BATTLESHIP_GRID_SIZE - 1) out.push((r + 1) * BATTLESHIP_GRID_SIZE + c);
  if (c > 0) out.push(r * BATTLESHIP_GRID_SIZE + (c - 1));
  if (c < BATTLESHIP_GRID_SIZE - 1) out.push(r * BATTLESHIP_GRID_SIZE + (c + 1));
  return out;
}

export function pickBattleshipBotShot(
  shotsFired = [],
  knownHits = [],
  sunkShipCells = [],
  difficulty = "medium",
) {
  const firedSet = new Set(shotsFired);
  const sunkSet = new Set(sunkShipCells);
  const available = [];
  for (let i = 0; i < BATTLESHIP_CELL_COUNT; i++) {
    if (!firedSet.has(i)) available.push(i);
  }
  if (available.length === 0) return null;

  // Beginner: pure random unfired coordinate
  if (difficulty === "beginner") {
    return available[Math.floor(Math.random() * available.length)];
  }

  const activeHits = knownHits.filter((c) => !sunkSet.has(c));

  // Pro: directional target tracking when 2+ active hits align, plus checkerboard parity hunting
  if (difficulty === "pro" && activeHits.length >= 2) {
    const activeSet = new Set(activeHits);
    const directionalTargets = new Set();

    for (const h of activeHits) {
      const r = Math.floor(h / BATTLESHIP_GRID_SIZE);
      const c = h % BATTLESHIP_GRID_SIZE;
      // Horizontal alignment
      if (
        (c > 0 && activeSet.has(h - 1)) ||
        (c < BATTLESHIP_GRID_SIZE - 1 && activeSet.has(h + 1))
      ) {
        if (c > 0 && !firedSet.has(h - 1)) directionalTargets.add(h - 1);
        if (c < BATTLESHIP_GRID_SIZE - 1 && !firedSet.has(h + 1)) {
          directionalTargets.add(h + 1);
        }
      }
      // Vertical alignment
      if (
        (r > 0 && activeSet.has(h - BATTLESHIP_GRID_SIZE)) ||
        (r < BATTLESHIP_GRID_SIZE - 1 && activeSet.has(h + BATTLESHIP_GRID_SIZE))
      ) {
        if (r > 0 && !firedSet.has(h - BATTLESHIP_GRID_SIZE)) {
          directionalTargets.add(h - BATTLESHIP_GRID_SIZE);
        }
        if (
          r < BATTLESHIP_GRID_SIZE - 1 &&
          !firedSet.has(h + BATTLESHIP_GRID_SIZE)
        ) {
          directionalTargets.add(h + BATTLESHIP_GRID_SIZE);
        }
      }
    }

    if (directionalTargets.size > 0) {
      const pool = Array.from(directionalTargets);
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  // Medium & Pro: target orthogonal adjacent cells of any active unsunk hit
  if (activeHits.length > 0) {
    const adjacentTargets = new Set();
    for (const h of activeHits) {
      for (const n of getOrthogonalNeighbors(h)) {
        if (!firedSet.has(n)) adjacentTargets.add(n);
      }
    }
    if (adjacentTargets.size > 0) {
      const pool = Array.from(adjacentTargets);
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  // Pro hunt mode: checkerboard parity cells (minimum ship length is 2)
  if (difficulty === "pro") {
    const parityCells = available.filter((cellIdx) => {
      const r = Math.floor(cellIdx / BATTLESHIP_GRID_SIZE);
      const c = cellIdx % BATTLESHIP_GRID_SIZE;
      return (r + c) % 2 === 0;
    });
    const pool = parityCells.length > 0 ? parityCells : available;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  return available[Math.floor(Math.random() * available.length)];
}

/**
 * ===================== WORDLE BOT AI =====================
 */
function evalArraysMatch(a, b) {
  for (let i = 0; i < 5; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * 3-tier Wordle Bot AI solving the same secret word alongside human players:
 * - Beginner: takes 5 to 6 tries slowly with imperfect candidate filtering
 * - Medium: solves around 4 tries filtering with prior clues
 * - Pro: solves in 3 to 4 tries using smart letter-elimination frequency scoring
 */
export function pickWordleBotGuess(
  targetWord,
  previousGuesses = [],
  difficulty = "medium",
) {
  const target = String(targetWord || "").toUpperCase();
  const usedSet = new Set(previousGuesses.map((g) => g.toUpperCase()));
  const turn = previousGuesses.length;

  const priorClues = previousGuesses.map((word) => ({
    word,
    eval: evaluateWordleGuess(word, target),
  }));

  const exactCandidates = WORDLE_TARGETS.filter((cand) => {
    if (usedSet.has(cand)) return false;
    return priorClues.every((c) =>
      evalArraysMatch(evaluateWordleGuess(c.word, cand), c.eval),
    );
  });

  if (difficulty === "beginner") {
    if (turn < 4) {
      const pool = WORDLE_TARGETS.filter(
        (w) => !usedSet.has(w) && w !== target,
      );
      if (pool.length > 0) {
        return pool[Math.floor(Math.random() * pool.length)];
      }
    }
    if (turn === 4 && Math.random() < 0.55) {
      const nonTarget = exactCandidates.filter((w) => w !== target);
      if (nonTarget.length > 0) {
        return nonTarget[Math.floor(Math.random() * nonTarget.length)];
      }
    }
    if (exactCandidates.includes(target)) return target;
    return exactCandidates[0] ?? WORDLE_TARGETS[0];
  }

  if (difficulty === "medium") {
    if (turn === 0) {
      const openers = ["STARE", "AUDIO", "PLANT", "EARTH", "CLOUD"];
      return openers[Math.floor(Math.random() * openers.length)];
    }
    if (turn === 1) {
      const nonTarget = exactCandidates.filter((w) => w !== target);
      if (nonTarget.length > 0) {
        return nonTarget[Math.floor(Math.random() * nonTarget.length)];
      }
    }
    if (exactCandidates.length > 0) {
      return exactCandidates[Math.floor(Math.random() * exactCandidates.length)];
    }
    return WORDLE_TARGETS.find((w) => !usedSet.has(w)) ?? target;
  }

  // Pro: strong information opener, then frequency-scored elimination over candidates
  if (turn === 0) {
    const proOpeners = ["CRANE", "SLATE", "TRACE"];
    return proOpeners[Math.floor(Math.random() * proOpeners.length)];
  }
  if (exactCandidates.length <= 2) {
    return exactCandidates[0] ?? target;
  }

  const freq = new Map();
  for (const cand of exactCandidates) {
    const uniq = new Set(cand.split(""));
    for (const ch of uniq) {
      freq.set(ch, (freq.get(ch) ?? 0) + 1);
    }
  }

  let bestWord = exactCandidates[0];
  let bestScore = -1;
  for (const cand of exactCandidates) {
    let score = 0;
    const uniq = new Set(cand.split(""));
    for (const ch of uniq) {
      score += freq.get(ch) ?? 0;
    }
    if (score > bestScore) {
      bestScore = score;
      bestWord = cand;
    }
  }
  return bestWord;
}

/**
 * ===================== UNO BOT AI =====================
 */
function pickMostCommonHandColor(hand, playedColorCounts = {}) {
  const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== "wild") counts[c.color] += 1;
  }
  return [...UNO_COLORS].sort((a, b) => {
    const diff = counts[b] - counts[a];
    if (diff !== 0) return diff;
    return (playedColorCounts[a] ?? 0) - (playedColorCounts[b] ?? 0);
  })[0];
}

export function pickUnoBotAction({
  hand = [],
  topCard,
  activeColor,
  nextPlayerCardCount = 7,
  playedColorCounts = {},
  difficulty = "medium",
}) {
  const playable = hand.filter((c) =>
    isPlayableUnoCard(c, topCard, activeColor),
  );
  if (playable.length === 0) {
    return { action: "draw", callUno: false };
  }

  // Difficulty based forget rates: Beginner forgets often, Pro almost never.
  const willDropToOne = hand.length === 2;
  const callUno =
    willDropToOne &&
    (difficulty === "pro"
      ? Math.random() < 0.9
      : difficulty === "medium"
        ? Math.random() < 0.7
        : Math.random() < 0.4);

  if (difficulty === "beginner") {
    const picked = playable[Math.floor(Math.random() * playable.length)];
    const chosenColor =
      picked.color === "wild"
        ? UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)]
        : undefined;
    return { action: "play", card: picked, chosenColor, callUno };
  }

  const preferredColor = pickMostCommonHandColor(hand, playedColorCounts);
  const nonWilds = playable.filter((c) => c.color !== "wild");

  if (difficulty === "medium") {
    const colorMatches = nonWilds.filter((c) => c.color === activeColor);
    const pool =
      colorMatches.length > 0
        ? colorMatches
        : nonWilds.length > 0
          ? nonWilds
          : playable;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return {
      action: "play",
      card: picked,
      chosenColor: picked.color === "wild" ? preferredColor : undefined,
      callUno,
    };
  }

  // Pro: defensive attack (+4 / +2 / skip) when next player is low (<= 2 cards);
  // otherwise preserves +2 / wild / +4 for defense and prioritizes longest color runs.
  if (nextPlayerCardCount <= 2) {
    const attackOrder = ["wild4", "draw2", "skip", "reverse"];
    for (const val of attackOrder) {
      const hit = playable.find((c) => c.value === val);
      if (hit) {
        return {
          action: "play",
          card: hit,
          chosenColor: hit.color === "wild" ? preferredColor : undefined,
          callUno,
        };
      }
    }
  }

  const normalNonWild = nonWilds.filter((c) => c.value !== "draw2");
  const pool =
    normalNonWild.length > 0
      ? normalNonWild
      : nonWilds.length > 0
        ? nonWilds
        : playable;

  // Prefer matching the color Bot has most of, breaking ties by non-wild number cards
  const scored = [...pool].sort((a, b) => {
    const aSamePref = a.color === preferredColor ? 1 : 0;
    const bSamePref = b.color === preferredColor ? 1 : 0;
    if (bSamePref !== aSamePref) return bSamePref - aSamePref;
    const aIsAction = ["skip", "reverse", "draw2", "wild", "wild4"].includes(a.value) ? 0 : 1;
    const bIsAction = ["skip", "reverse", "draw2", "wild", "wild4"].includes(b.value) ? 0 : 1;
    return bIsAction - aIsAction;
  });

  const best = scored[0];
  return {
    action: "play",
    card: best,
    chosenColor: best.color === "wild" ? preferredColor : undefined,
    callUno,
  };
}
