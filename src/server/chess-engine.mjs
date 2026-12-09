import { Chess } from "chess.js";

export const CHESS_TIME_CONTROLS = {
  bullet: { baseMs: 60 * 1000, incrementMs: 0, label: "Bullet (1+0)" },
  blitz: { baseMs: 180 * 1000, incrementMs: 2 * 1000, label: "Blitz (3+2)" },
  rapid: { baseMs: 600 * 1000, incrementMs: 0, label: "Rapid (10+0)" },
  untimed: { baseMs: 0, incrementMs: 0, label: "No Timer" },
};

const PIECE_VALUES = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

const STARTING_COUNTS = {
  w: { p: 8, n: 2, b: 2, r: 2, q: 1 },
  b: { p: 8, n: 2, b: 2, r: 2, q: 1 },
};

export function createChessInstance(fen) {
  return fen ? new Chess(fen) : new Chess();
}

export function getCapturedAndAdvantage(chess) {
  const onBoard = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };

  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === "k") continue;
      onBoard[sq.color][sq.type] += 1;
    }
  }

  const byWhite = [];
  const byBlack = [];
  let whiteMat = 0;
  let blackMat = 0;

  for (const piece of ["q", "r", "b", "n", "p"]) {
    const blackLost = Math.max(0, STARTING_COUNTS.b[piece] - onBoard.b[piece]);
    const whiteLost = Math.max(0, STARTING_COUNTS.w[piece] - onBoard.w[piece]);
    for (let i = 0; i < blackLost; i++) byWhite.push(piece);
    for (let i = 0; i < whiteLost; i++) byBlack.push(piece);
    whiteMat += onBoard.w[piece] * PIECE_VALUES[piece];
    blackMat += onBoard.b[piece] * PIECE_VALUES[piece];
  }

  return {
    byWhite,
    byBlack,
    whiteAdvantage: whiteMat - blackMat,
  };
}

export function evaluateChessEndState(chess) {
  if (!chess.isGameOver()) {
    return { isOver: false, winnerColor: null, reason: null };
  }
  if (chess.isCheckmate()) {
    // Side whose turn it is has been checkmated; opposite side wins
    const winnerColor = chess.turn() === "w" ? "b" : "w";
    return { isOver: true, winnerColor, reason: "Checkmate" };
  }
  if (chess.isStalemate()) {
    return { isOver: true, winnerColor: "D", reason: "Stalemate" };
  }
  if (chess.isThreefoldRepetition()) {
    return { isOver: true, winnerColor: "D", reason: "Threefold Repetition" };
  }
  if (chess.isInsufficientMaterial()) {
    return { isOver: true, winnerColor: "D", reason: "Insufficient Material" };
  }
  return { isOver: true, winnerColor: "D", reason: "50-Move / Draw" };
}
