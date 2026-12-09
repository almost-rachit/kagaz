"use client";

import { Chess, type Square } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import {
  ChessPieceSvg,
  type ChessPieceColor,
  type ChessPieceType,
} from "@/components/ChessPieceSvg";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BotFaceIcon,
  ChessBoardIllustration,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { ChessMoveRecord, ChessTimeControl, RoomSnapshot } from "@/types/kagaz";

interface ChessGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onMove: (from: string, to: string, promotion?: "q" | "r" | "b" | "n") => void;
  onOfferDraw: () => void;
  onRespondDraw: (accept: boolean) => void;
  onResign: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

const TIME_CONTROL_LABELS: Record<ChessTimeControl, string> = {
  bullet: "Bullet (1+0)",
  blitz: "Blitz (3+2)",
  rapid: "Rapid (10+0)",
  untimed: "No Timer",
};

function formatClockMs(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const tenths = Math.floor(clamped / 100);
    const sec = Math.floor(tenths / 10);
    const dec = tenths % 10;
    return `0:0${sec}.${dec}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Interactive Chess Arena featuring FIDE rule validation, live ticking clocks,
 * legal move dots, promotion modal, flip board, captured pieces, and algebraic move log.
 */
export function ChessGameArena({
  room,
  playerId,
  onMove,
  onOfferDraw,
  onRespondDraw,
  onResign,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: ChessGameArenaProps) {
  const ch = room.chess;
  const me = room.players.find((p) => p.playerId === playerId);
  const isHost = Boolean(me?.isHost);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectionState, setSelectionState] = useState<{
    fen: string;
    sq: Square | null;
  }>({ fen: "", sq: null });
  const [promoState, setPromoState] = useState<{
    fen: string;
    from: Square;
    to: Square;
  } | null>(null);
  const [resignState, setResignState] = useState<{
    fen: string;
    active: boolean;
  }>({ fen: "", active: false });

  const myColor: ChessPieceColor | null = ch
    ? ch.blackPlayerId === playerId
      ? "b"
      : ch.whitePlayerId === playerId
        ? "w"
        : null
    : null;

  const [flipOverride, setFlipOverride] = useState<{
    baseColor: ChessPieceColor | null;
    flipped: boolean;
  } | null>(null);
  const flipped =
    flipOverride && flipOverride.baseColor === myColor
      ? flipOverride.flipped
      : myColor === "b";

  const [clockSample, setClockSample] = useState<{
    fen: string;
    lastTickAt: number;
    w: number;
    b: number;
  } | null>(null);

  const fen = ch?.fen ?? "";
  const inCheck = Boolean(ch?.inCheck);
  const activeTurn = ch?.turn ?? "w";

  const selectedSq = selectionState.fen === fen ? selectionState.sq : null;
  const pendingPromo =
    promoState && promoState.fen === fen
      ? { from: promoState.from, to: promoState.to }
      : null;
  const confirmResign = resignState.fen === fen && resignState.active;

  // Live smooth 100ms clock ticker synced to server clock snapshot
  useEffect(() => {
    if (
      !ch ||
      room.status !== "chess_playing" ||
      ch.timeControl === "untimed" ||
      !ch.lastTickAt
    ) {
      return;
    }

    const tickFen = ch.fen;
    const tickAt = ch.lastTickAt;
    const offset = ch.serverNow - Date.now();
    let lastBeepWhole = -1;

    const update = () => {
      const approxNow = Date.now() + offset;
      const elapsed = Math.max(0, approxNow - tickAt);
      const w = ch.turn === "w" ? Math.max(0, ch.whiteMs - elapsed) : ch.whiteMs;
      const b = ch.turn === "b" ? Math.max(0, ch.blackMs - elapsed) : ch.blackMs;
      setClockSample({ fen: tickFen, lastTickAt: tickAt, w, b });

      const activeRem = ch.turn === "w" ? w : b;
      const whole = Math.ceil(activeRem / 1000);
      if (
        whole !== lastBeepWhole &&
        whole > 0 &&
        whole <= 15 &&
        ch.turn === myColor
      ) {
        lastBeepWhole = whole;
        playSound("bombTick");
      }
    };

    const initTimer = window.setTimeout(update, 0);
    const id = window.setInterval(update, 100);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(id);
    };
  }, [ch, myColor, room.status]);

  const liveClocks =
    ch &&
    room.status === "chess_playing" &&
    ch.timeControl !== "untimed" &&
    ch.lastTickAt &&
    clockSample?.fen === ch.fen &&
    clockSample.lastTickAt === ch.lastTickAt
      ? { w: clockSample.w, b: clockSample.b }
      : { w: ch?.whiteMs ?? 0, b: ch?.blackMs ?? 0 };

  useEffect(() => {
    if (room.status === "chess_finished") {
      playSound("victoryChord");
    }
  }, [room.status]);

  const chess = useMemo(() => {
    const c = new Chess();
    if (fen) {
      try {
        c.load(fen);
      } catch {
        // Fallback to initial position if malformed
      }
    }
    return c;
  }, [fen]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSq || room.status !== "chess_playing") return [];
    if (activeTurn !== myColor) return [];
    return chess.moves({ square: selectedSq, verbose: true });
  }, [chess, selectedSq, activeTurn, myColor, room.status]);

  const legalTargetsMap = useMemo(() => {
    const map = new Map<
      Square,
      { isCapture: boolean; hasPromotion: boolean }
    >();
    for (const m of legalMovesForSelected) {
      const prev = map.get(m.to);
      map.set(m.to, {
        isCapture: Boolean(m.captured) || Boolean(prev?.isCapture),
        hasPromotion: Boolean(m.promotion) || Boolean(prev?.hasPromotion),
      });
    }
    return map;
  }, [legalMovesForSelected]);

  const checkedKingSquare = useMemo<Square | null>(() => {
    if (!inCheck) return null;
    const board = chess.board();
    for (let r = 0; r < 8; r += 1) {
      for (let f = 0; f < 8; f += 1) {
        const piece = board[r]?.[f];
        if (piece && piece.type === "k" && piece.color === activeTurn) {
          return `${FILES[f]}${8 - r}` as Square;
        }
      }
    }
    return null;
  }, [inCheck, activeTurn, chess]);

  const movePairs = useMemo(() => {
    if (!ch) return [];
    const pairs: Array<{
      num: number;
      white?: ChessMoveRecord;
      black?: ChessMoveRecord;
    }> = [];
    for (let i = 0; i < ch.moves.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: ch.moves[i],
        black: ch.moves[i + 1],
      });
    }
    return pairs;
  }, [ch]);

  if (!ch) return null;

  const isFinished = room.status === "chess_finished";
  const isMyTurn = !isFinished && myColor === ch.turn;
  const whitePlayer = room.players.find((p) => p.playerId === ch.whitePlayerId);
  const blackPlayer = room.players.find((p) => p.playerId === ch.blackPlayerId);

  const displayRanks = flipped ? [...RANKS].reverse() : [...RANKS];
  const displayFiles = flipped ? [...FILES].reverse() : [...FILES];

  const handleSquareClick = (sq: Square) => {
    if (!isMyTurn) return;

    const targetMeta = legalTargetsMap.get(sq);
    if (selectedSq && targetMeta) {
      if (targetMeta.hasPromotion) {
        playSound("penClick");
        setPromoState({ fen, from: selectedSq, to: sq });
        return;
      }
      playSound(targetMeta.isCapture ? "hit" : "penClick");
      onMove(selectedSq, sq);
      setSelectionState({ fen, sq: null });
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === myColor) {
      playSound("penHover");
      setSelectionState((prev) => ({
        fen,
        sq: prev.fen === fen && prev.sq === sq ? null : sq,
      }));
      return;
    }

    setSelectionState({ fen, sq: null });
  };

  const renderPlayerClockCard = (color: ChessPieceColor) => {
    const p = color === "w" ? whitePlayer : blackPlayer;
    const ms = color === "w" ? liveClocks.w : liveClocks.b;
    const isActiveTurn = !isFinished && ch.turn === color;
    const isLowTime =
      ch.timeControl !== "untimed" && isActiveTurn && ms <= 15_000;
    const capturedPieces =
      color === "w" ? ch.captured.byWhite : ch.captured.byBlack;
    const adv =
      color === "w"
        ? ch.captured.whiteAdvantage > 0
          ? ch.captured.whiteAdvantage
          : 0
        : ch.captured.whiteAdvantage < 0
          ? Math.abs(ch.captured.whiteAdvantage)
          : 0;

    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#1E1E24] px-3.5 py-2.5 shadow-[3px_3px_0px_#1E1E24] ${
          isActiveTurn
            ? "bg-[#FFD166] text-[#1E1E24]"
            : "bg-white text-[#1E1E24] dark:bg-[#1E2230] dark:text-[#F8F9FA]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {p?.isBot && room.bot ? (
            <BotFaceIcon
              difficulty={room.bot.difficulty}
              className="h-8 w-8 shrink-0"
            />
          ) : (
            <PlayerAvatarBadge
              seed={p?.playerId ?? color}
              avatarId={p?.avatarId}
              avatarColor={p?.avatarColor}
              className="h-8 w-8 shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold">
              {p?.displayName ?? (color === "w" ? "White" : "Black")}
              {p?.playerId === playerId ? " (You)" : ""}
            </p>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-extrabold uppercase opacity-80">
                {color === "w" ? "White" : "Black"}
              </span>
              {capturedPieces.length > 0 && (
                <span className="inline-flex items-center">
                  {capturedPieces.map((pt, i) => (
                    <ChessPieceSvg
                      key={`${pt}-${i}`}
                      type={pt}
                      color={color === "w" ? "b" : "w"}
                      className="-ml-0.5 h-4 w-4 first:ml-0"
                    />
                  ))}
                </span>
              )}
              {adv > 0 && (
                <span className="rounded bg-[#06D6A0] px-1 text-[10px] font-extrabold text-[#1E1E24]">
                  +{adv}
                </span>
              )}
            </div>
          </div>
        </div>

        <div
          className={`font-display rounded-xl border-2 border-[#1E1E24] px-3 py-1 text-base font-extrabold tabular-nums ${
            isLowTime
              ? "animate-pulse bg-[#FF6B6B] text-[#1E1E24]"
              : isActiveTurn
                ? "bg-white text-[#1E1E24]"
                : "bg-[#FAF8F5] text-[#1E1E24] dark:bg-[#14161F] dark:text-[#F8F9FA]"
          }`}
        >
          {ch.timeControl === "untimed" ? "No Clock" : formatClockMs(ms)}
        </div>
      </div>
    );
  };

  const topColor: ChessPieceColor = flipped ? "w" : "b";
  const bottomColor: ChessPieceColor = flipped ? "b" : "w";

  const winnerPlayer =
    ch.winnerIds.length === 1
      ? room.players.find((p) => p.playerId === ch.winnerIds[0])
      : null;

  return (
    <div className="space-y-4">
      <header className="nb-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#06D6A0] p-1.5 shadow-[2px_2px_0px_#1E1E24]">
              <ChessBoardIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#1E1E24] sm:text-2xl dark:text-[#F8F9FA]">
                  Chess
                </h2>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
                  {TIME_CONTROL_LABELS[ch.timeControl]}
                </span>
                {ch.inCheck && !isFinished && (
                  <span className="animate-pulse rounded-lg border-2 border-[#1E1E24] bg-[#FF6B6B] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
                    CHECK!
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                {isFinished
                  ? (ch.endReason ?? "Match complete")
                  : isMyTurn
                    ? "Your turn! Tap a piece to inspect legal moves."
                    : `${ch.turn === "w" ? "White" : "Black"} is thinking...`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                setFlipOverride({ baseColor: myColor, flipped: !flipped });
              }}
              className="nb-btn-sm rounded-xl bg-[#FFD166] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Flip Board
            </button>
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onBackToLobby();
                }}
                className="nb-btn-sm inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                <BackArrowIcon className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onLeaveRoom();
              }}
              className="nb-btn-sm rounded-xl bg-[#FAF8F5] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#14161F] dark:text-[#F8F9FA]"
            >
              Leave
            </button>
          </div>
        </div>

        <SessionLeaderboardStrip room={room} playerId={playerId} />
      </header>

      <GameRulesDrawer
        gameId="chess"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Incoming Draw Offer Banner */}
      {!isFinished && ch.drawOfferedBy && ch.drawOfferedBy !== playerId && myColor && (
        <div className="nb-panel animate-kagaz-in flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFD166] px-4 py-3 text-[#1E1E24]">
          <span className="font-display text-sm font-bold">
            Opponent offered a Draw!
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                playSound("ding");
                onRespondDraw(true);
              }}
              className="nb-btn-sm rounded-xl bg-[#06D6A0] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Accept Draw
            </button>
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onRespondDraw(false);
              }}
              className="nb-btn-sm rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {/* Main Chess Table Layout */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Board + Clocks */}
        <div className="space-y-3 lg:col-span-7 xl:col-span-8">
          {renderPlayerClockCard(topColor)}

          <div className="nb-card mx-auto w-full max-w-[540px] rounded-3xl bg-white p-2.5 sm:p-4 dark:bg-[#1E2230]">
            <div
              role="grid"
              aria-label="8 by 8 Chess Board"
              className="grid aspect-square grid-cols-8 overflow-hidden rounded-2xl border-[3px] border-[#1E1E24] shadow-[4px_4px_0px_#1E1E24]"
            >
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const sq = `${file}${rank}` as Square;
                  const fileIdx = FILES.indexOf(file);
                  const rankIdx = 8 - Number(rank);
                  const isLightSq = (fileIdx + rankIdx) % 2 === 0;
                  const piece = chess.get(sq);
                  const isSelected = selectedSq === sq;
                  const isLastFrom = ch.lastMove?.from === sq;
                  const isLastTo = ch.lastMove?.to === sq;
                  const isCheckedKing = checkedKingSquare === sq;
                  const legalTarget = legalTargetsMap.get(sq);

                  let bgClass = isLightSq
                    ? "bg-[#FAF8F5] dark:bg-[#E7E0D3]"
                    : "bg-[#6CA6C1] dark:bg-[#3B6B85]";
                  if (isLastFrom || isLastTo) {
                    bgClass = isLightSq ? "bg-[#FFF1A8]" : "bg-[#F3D15B]";
                  }
                  if (isSelected) {
                    bgClass = "bg-[#06D6A0]";
                  }

                  return (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => handleSquareClick(sq)}
                      aria-label={`Square ${sq}${
                        piece ? ` ${piece.color} ${piece.type}` : ""
                      }`}
                      className={`relative flex items-center justify-center select-none transition-colors duration-150 ${bgClass} ${
                        isCheckedKing
                          ? "ring-4 ring-inset ring-[#FF3B30] shadow-[inset_0_0_14px_rgba(255,59,48,0.8)]"
                          : ""
                      }`}
                    >
                      {/* Coordinate labels along bottom-right / top-left notebook edges */}
                      {fIdx === 0 && (
                        <span className="pointer-events-none absolute top-0.5 left-1 text-[9px] leading-none font-extrabold text-[#1E1E24]/70 sm:text-[10px]">
                          {rank}
                        </span>
                      )}
                      {rIdx === 7 && (
                        <span className="pointer-events-none absolute right-1 bottom-0.5 text-[9px] leading-none font-extrabold text-[#1E1E24]/70 sm:text-[10px]">
                          {file}
                        </span>
                      )}

                      {piece && (
                        <ChessPieceSvg
                          type={piece.type as ChessPieceType}
                          color={piece.color as ChessPieceColor}
                          className={`relative z-10 h-[82%] w-[82%] transition-transform duration-150 ${
                            isSelected ? "scale-110 -translate-y-0.5" : ""
                          }`}
                        />
                      )}

                      {/* Legal destination target dots / capture rings */}
                      {legalTarget && !piece && (
                        <span className="pointer-events-none z-20 h-3.5 w-3.5 rounded-full border-2 border-[#1E1E24]/40 bg-[#1E1E24]/30 sm:h-4 sm:w-4" />
                      )}
                      {legalTarget && piece && (
                        <span className="pointer-events-none absolute inset-1 z-20 rounded-full border-[3.5px] border-[#FF6B6B]/90" />
                      )}
                    </button>
                  );
                }),
              )}
            </div>
          </div>

          {renderPlayerClockCard(bottomColor)}
        </div>

        {/* Right: Move List + Controls */}
        <aside className="flex flex-col gap-3 lg:col-span-5 xl:col-span-4">
          {!isFinished && myColor && (
            <section className="nb-panel rounded-3xl p-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(ch.drawOfferedBy)}
                  onClick={() => {
                    playSound("penClick");
                    onOfferDraw();
                  }}
                  className="nb-btn-sm flex-1 rounded-xl bg-[#FFD166] px-3 py-2 text-xs font-extrabold text-[#1E1E24] disabled:opacity-50"
                >
                  {ch.drawOfferedBy === playerId
                    ? "Draw Offered..."
                    : "Offer Draw"}
                </button>
                {!confirmResign ? (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("penClick");
                      setResignState({ fen, active: true });
                    }}
                    className="nb-btn-sm flex-1 rounded-xl bg-[#FF6B6B] px-3 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Resign
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("miss");
                      onResign();
                      setResignState({ fen, active: false });
                    }}
                    className="nb-btn-sm flex-1 animate-pulse rounded-xl bg-[#FF3B30] px-3 py-2 text-xs font-extrabold text-white"
                  >
                    Confirm Resign
                  </button>
                )}
              </div>
            </section>
          )}

          <section className="nb-panel flex-1 rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold tracking-wide text-[#1E1E24] uppercase dark:text-[#F8F9FA]">
                Notation ({ch.moves.length})
              </h3>
              <span className="text-[11px] font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                Algebraic SAN
              </span>
            </div>

            <div className="mt-3 max-h-72 overflow-y-auto rounded-2xl border-2 border-[#1E1E24] bg-white p-2 dark:bg-[#14161F]">
              {movePairs.length === 0 ? (
                <p className="py-6 text-center text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  No moves played yet. White moves first!
                </p>
              ) : (
                <table className="w-full text-left text-xs font-bold">
                  <tbody>
                    {movePairs.map((pair) => (
                      <tr
                        key={pair.num}
                        className="border-b border-[#1E1E24]/10 last:border-b-0 dark:border-[#F8F9FA]/10"
                      >
                        <td className="w-9 px-2 py-1 text-[#4A4A55] dark:text-[#B8C0D4]">
                          {pair.num}.
                        </td>
                        <td className="px-2 py-1 font-display text-[#1E1E24] dark:text-[#F8F9FA]">
                          {pair.white?.san ?? ""}
                        </td>
                        <td className="px-2 py-1 font-display text-[#1E1E24] dark:text-[#F8F9FA]">
                          {pair.black?.san ?? ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {isFinished && (
            <section className="nb-card animate-kagaz-in rounded-3xl bg-[#FFD166] p-5 text-center text-[#1E1E24]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#1E1E24] bg-white shadow-[2px_2px_0px_#1E1E24]">
                <TrophyDoodleIcon className="h-7 w-7" />
              </div>
              <h3 className="font-display mt-2 text-xl font-bold">
                {winnerPlayer ? `${winnerPlayer.displayName} Wins!` : "Draw Game!"}
              </h3>
              <p className="mt-1 text-xs font-extrabold">
                {ch.endReason ?? "Match concluded."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("penClick");
                      onPlayAgain();
                    }}
                    className="nb-btn-sm rounded-xl bg-[#06D6A0] px-4 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Play Again
                  </button>
                )}
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("penClick");
                      onBackToLobby();
                    }}
                    className="nb-btn-sm rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Back to Lobby
                  </button>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Pawn Promotion Picker Modal */}
      {pendingPromo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Pawn Promotion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="nb-card animate-kagaz-in w-full max-w-sm rounded-3xl bg-[#FAF8F5] p-6 text-center dark:bg-[#1E2230]">
            <h3 className="font-display text-xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Promote Pawn To:
            </h3>
            <div className="mt-4 grid grid-cols-4 gap-2.5">
              {(
                [
                  { code: "q", label: "Queen" },
                  { code: "r", label: "Rook" },
                  { code: "b", label: "Bishop" },
                  { code: "n", label: "Knight" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    playSound("stamp");
                    onMove(pendingPromo.from, pendingPromo.to, opt.code);
                    setPromoState(null);
                    setSelectionState({ fen, sq: null });
                  }}
                  className="nb-btn flex flex-col items-center gap-1 rounded-2xl bg-[#FFD166] p-2.5 text-[#1E1E24]"
                >
                  <ChessPieceSvg
                    type={opt.code}
                    color={myColor ?? "w"}
                    className="h-10 w-10"
                  />
                  <span className="text-[10px] font-extrabold uppercase">
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPromoState(null)}
              className="mt-4 text-xs font-extrabold text-[#4A4A55] underline dark:text-[#B8C0D4]"
            >
              Cancel Move
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
