export const UTTT_WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function createEmptyUtttState() {
  return {
    boards: Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => null)),
    miniWinners: Array.from({ length: 9 }, () => null),
    activeBoard: null,
    currentTurnIndex: 0,
    globalWinner: null,
    lastMove: null,
  };
}

/**
 * Checks a 9-cell 3x3 array for "X", "O", or "D" (full draw).
 */
export function check3x3Outcome(cells) {
  for (const [a, b, c] of UTTT_WIN_LINES) {
    const v = cells[a];
    if ((v === "X" || v === "O") && v === cells[b] && v === cells[c]) {
      return v;
    }
  }
  if (cells.every((c) => c !== null)) {
    return "D";
  }
  return null;
}

/**
 * Checks global macro board for 3 mini-boards in a row, falling back to
 * mini-board capture count if all 9 mini-boards finish without a line.
 */
export function checkGlobalUtttWinner(miniWinners) {
  for (const [a, b, c] of UTTT_WIN_LINES) {
    const v = miniWinners[a];
    if ((v === "X" || v === "O") && v === miniWinners[b] && v === miniWinners[c]) {
      return v;
    }
  }
  if (miniWinners.every((w) => w !== null)) {
    const xCount = miniWinners.filter((w) => w === "X").length;
    const oCount = miniWinners.filter((w) => w === "O").length;
    if (xCount > oCount) return "X";
    if (oCount > xCount) return "O";
    return "D";
  }
  return null;
}

/**
 * Lists all legal { boardIdx, cellIdx } coordinates for the current activeBoard rule.
 */
export function getLegalUtttMoves(boards, miniWinners, activeBoard) {
  const allowedBoards =
    activeBoard !== null && miniWinners[activeBoard] === null
      ? [activeBoard]
      : Array.from({ length: 9 }, (_, idx) => idx).filter(
          (idx) => miniWinners[idx] === null,
        );

  const moves = [];
  for (const bIdx of allowedBoards) {
    const cells = boards[bIdx];
    for (let cIdx = 0; cIdx < 9; cIdx++) {
      if (cells[cIdx] === null) {
        moves.push({ boardIdx: bIdx, cellIdx: cIdx });
      }
    }
  }
  return moves;
}

/**
 * Applies a validated Ultimate Tic-Tac-Toe move cleanly.
 */
export function applyUtttMove(boards, miniWinners, boardIdx, cellIdx, mark) {
  const nextBoards = boards.map((b, i) =>
    i === boardIdx ? b.map((c, j) => (j === cellIdx ? mark : c)) : b,
  );
  const nextMiniWinners = [...miniWinners];
  nextMiniWinners[boardIdx] = check3x3Outcome(nextBoards[boardIdx]);

  const globalWinner = checkGlobalUtttWinner(nextMiniWinners);
  const nextActiveBoard =
    globalWinner !== null
      ? null
      : nextMiniWinners[cellIdx] === null
        ? cellIdx
        : null;

  return {
    boards: nextBoards,
    miniWinners: nextMiniWinners,
    activeBoard: nextActiveBoard,
    globalWinner,
    lastMove: { boardIdx, cellIdx, mark },
  };
}
