import { Chess } from "chess.js";

const PIECE_WEIGHT = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables oriented for White (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const PST_BY_TYPE = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

function evaluateBoardScore(chess) {
  if (chess.isCheckmate()) {
    return chess.turn() === "w" ? -999999 : 999999;
  }
  if (chess.isDraw()) {
    return 0;
  }

  let total = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const pstRow = sq.color === "w" ? r : 7 - r;
      const pstBonus = PST_BY_TYPE[sq.type]?.[pstRow]?.[c] ?? 0;
      const val = PIECE_WEIGHT[sq.type] + pstBonus;
      total += sq.color === "w" ? val : -val;
    }
  }
  return total;
}

function scoreMoveOrder(move) {
  let score = 0;
  if (move.captured) {
    score += 10 * PIECE_WEIGHT[move.captured] - PIECE_WEIGHT[move.piece];
  }
  if (move.promotion) {
    score += PIECE_WEIGHT[move.promotion];
  }
  if (move.san.includes("+")) {
    score += 45;
  }
  return score;
}

function orderedMoves(chess) {
  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  return moves;
}

function alphaBeta(chess, depth, alpha, beta, maximizingWhite) {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoardScore(chess);
  }

  const moves = orderedMoves(chess);
  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  }

  let minEval = Infinity;
  for (const move of moves) {
    chess.move(move);
    const ev = alphaBeta(chess, depth - 1, alpha, beta, true);
    chess.undo();
    if (ev < minEval) minEval = ev;
    if (ev < beta) beta = ev;
    if (beta <= alpha) break;
  }
  return minEval;
}

/**
 * Non-blocking async Chess AI selecting moves across 3 skill tiers:
 * - Beginner: legal moves with occasional natural blunders
 * - Medium: 2-ply minimax material + capture search
 * - Pro: 3-ply alpha-beta minimax with piece-square positional tables, yielding between root moves
 */
export async function pickChessBotMoveAsync(fen, difficulty = "medium") {
  const chess = new Chess(fen);
  const moves = orderedMoves(chess);
  if (moves.length === 0) return null;

  const botIsWhite = chess.turn() === "w";

  if (difficulty === "beginner") {
    // Occasional blunder (45% completely random legal move, otherwise 1-ply greedy)
    if (Math.random() < 0.45) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
    const candidates = moves.slice(0, Math.min(8, moves.length));
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const searchDepth = difficulty === "medium" ? 1 : 2; // +1 root ply => 2-ply medium, 3-ply pro
  let bestMove = moves[0];
  let bestVal = botIsWhite ? -Infinity : Infinity;
  let alpha = -Infinity;
  let beta = Infinity;

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    chess.move(move);
    const val = alphaBeta(chess, searchDepth, alpha, beta, !botIsWhite);
    chess.undo();

    if (botIsWhite) {
      if (val > bestVal) {
        bestVal = val;
        bestMove = move;
      }
      if (val > alpha) alpha = val;
    } else {
      if (val < bestVal) {
        bestVal = val;
        bestMove = move;
      }
      if (val < beta) beta = val;
    }

    // Yield periodically to keep Node WebSocket loop and live Chess clocks 100% responsive
    if (i % 4 === 3) {
      await new Promise((resolve) =>
        typeof setImmediate === "function"
          ? setImmediate(resolve)
          : setTimeout(resolve, 0),
      );
    }
  }

  return bestMove;
}
