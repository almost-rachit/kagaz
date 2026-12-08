export const BINGO_LINE_INDICES = [
  // 5 Horizontal rows
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
  // 5 Vertical columns
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
  // 2 Diagonals
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

export function createEmptyBingoBoard() {
  return Array.from({ length: 25 }, () => null);
}

/**
 * Validates an in-progress board (unique integers 1..25 or nulls, length 25).
 */
export function isValidPartialBingoBoard(board) {
  if (!Array.isArray(board) || board.length !== 25) return false;
  const seen = new Set();
  for (const val of board) {
    if (val === null) continue;
    if (!Number.isInteger(val) || val < 1 || val > 25 || seen.has(val)) {
      return false;
    }
    seen.add(val);
  }
  return true;
}

/**
 * Validates a full 25-cell permutation containing each integer 1..25 exactly once.
 */
export function isValidCompleteBingoBoard(board) {
  if (!isValidPartialBingoBoard(board)) return false;
  return board.every((val) => val !== null);
}

export function countPlacedNumbers(board) {
  if (!Array.isArray(board)) return 0;
  let count = 0;
  for (const val of board) {
    if (val !== null) count += 1;
  }
  return count;
}

/**
 * Computes completed line indices for a full 5x5 Bingo board given called numbers.
 */
export function getCompletedBingoLines(board, calledNumbers) {
  if (!isValidCompleteBingoBoard(board)) return [];
  const calledSet = new Set(calledNumbers);
  const completed = [];
  for (let lineIdx = 0; lineIdx < BINGO_LINE_INDICES.length; lineIdx++) {
    const cells = BINGO_LINE_INDICES[lineIdx];
    if (cells.every((cellIdx) => calledSet.has(board[cellIdx]))) {
      completed.push(lineIdx);
    }
  }
  return completed;
}
