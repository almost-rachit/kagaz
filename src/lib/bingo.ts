export const BINGO_LETTERS = ["B", "I", "N", "G", "O"] as const;

export const BINGO_LINE_INDICES: readonly (readonly number[])[] = [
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
] as const;

export interface BingoLineCoords {
  lineIdx: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Returns SVG coordinates in a 0..100 viewBox for each completed row/col/diagonal.
 */
export function getBingoLineCoords(lineIdx: number): BingoLineCoords {
  if (lineIdx >= 0 && lineIdx < 5) {
    const y = 10 + lineIdx * 20;
    return { lineIdx, x1: 4, y1: y, x2: 96, y2: y };
  }
  if (lineIdx >= 5 && lineIdx < 10) {
    const x = 10 + (lineIdx - 5) * 20;
    return { lineIdx, x1: x, y1: 4, x2: x, y2: 96 };
  }
  if (lineIdx === 10) {
    return { lineIdx, x1: 6, y1: 6, x2: 94, y2: 94 };
  }
  return { lineIdx, x1: 94, y1: 6, x2: 6, y2: 94 };
}

/**
 * Generates a Fisher-Yates randomized 25-cell 5x5 Bingo board with numbers 1..25.
 */
export function generateRandomBingoBoard(): number[] {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

/**
 * Returns the sorted list of numbers 1..25 not yet placed on the board.
 */
export function getRemainingNumbers(board: readonly (number | null)[]): number[] {
  const placed = new Set(board.filter((v): v is number => v !== null));
  const remaining: number[] = [];
  for (let n = 1; n <= 25; n++) {
    if (!placed.has(n)) remaining.push(n);
  }
  return remaining;
}

/**
 * Computes completed line indices and the set of cell indices belonging to completed lines.
 */
export function analyzeCompletedLines(
  board: readonly (number | null)[],
  calledNumbers: readonly number[],
): {
  completedLineCount: number;
  completedLineIndices: number[];
  completedCellSet: Set<number>;
} {
  if (board.length !== 25 || board.some((v) => v === null)) {
    return {
      completedLineCount: 0,
      completedLineIndices: [],
      completedCellSet: new Set(),
    };
  }
  const calledSet = new Set(calledNumbers);
  const completedLineIndices: number[] = [];
  const completedCellSet = new Set<number>();

  BINGO_LINE_INDICES.forEach((line, lineIdx) => {
    if (line.every((idx) => calledSet.has(board[idx] as number))) {
      completedLineIndices.push(lineIdx);
      for (const idx of line) {
        completedCellSet.add(idx);
      }
    }
  });

  return {
    completedLineCount: completedLineIndices.length,
    completedLineIndices,
    completedCellSet,
  };
}
