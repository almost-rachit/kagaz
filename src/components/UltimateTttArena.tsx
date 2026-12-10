"use client";

import { useEffect, useRef } from "react";
import { GameArenaShell, type ArenaLogEntry } from "@/components/GameArenaShell";
import {
  BotFaceIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot, TttVariant, UtttMark } from "@/types/kagaz";

interface UltimateTttArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onPlayMove: (boardIdx: number, cellIdx: number) => void;
  onSetVariant: (variant: TttVariant) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
  onSetBotDifficulty?: (difficulty: "beginner" | "medium" | "pro") => void;
}

function MarkBadge({ mark }: { mark: UtttMark | "D" | null }) {
  if (!mark) return null;
  if (mark === "D") {
    return (
      <span className="font-display text-lg font-extrabold text-[#1E1E24]">
        TIE
      </span>
    );
  }
  return (
    <span
      className={`font-display flex h-10 w-10 items-center justify-center rounded-xl border-[2.5px] border-[#1E1E24] text-xl font-extrabold text-[#1E1E24] shadow-[2px_2px_0_#1E1E24] ${
        mark === "X" ? "bg-[#FF6B6B]" : "bg-[#06D6A0]"
      }`}
    >
      {mark}
    </span>
  );
}

/**
 * Tic-Tac-Toe arena with a Classic 3x3 default and an Ultimate 9-board switch.
 */
export function UltimateTttArena({
  room,
  playerId,
  onPlayMove,
  onSetVariant,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
  onSetBotDifficulty,
}: UltimateTttArenaProps) {
  const uttt = room.uttt;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;
  const isHost = Boolean(me?.isHost);
  const isFinished = room.status === "uttt_finished";
  const wonEffectPlayedRef = useRef(false);

  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  if (!uttt) return null;

  const variant: TttVariant = uttt.variant ?? "ultimate";
  const isClassic = variant === "classic";
  const isMyTurn =
    room.status === "uttt_playing" && uttt.currentTurnPlayerId === playerId;
  const turnPlayer =
    room.players.find((p) => p.playerId === uttt.currentTurnPlayerId) ?? null;
  const winners = room.players.filter((p) => uttt.winnerIds.includes(p.playerId));
  const isDraw = uttt.globalWinner === "D";
  const didIWin = !isDraw && uttt.winnerIds.includes(playerId);

  const myMark: UtttMark | null =
    room.players.findIndex((p) => p.playerId === playerId) === 0 ? "X" : "O";

  const handleCell = (boardIdx: number, cellIdx: number) => {
    if (!isMyTurn) return;
    playSound("penClick");
    onPlayMove(boardIdx, cellIdx);
  };

  const statusText = isFinished
    ? isDraw
      ? "Match tied!"
      : `${winners[0]?.displayName ?? "Winner"} won the grid!`
    : isMyTurn
      ? isClassic
        ? "Your turn. Pick an open square."
        : uttt.activeBoard === null
          ? "Your turn (free choice). Play in any open mini-board."
          : `Your turn. Play in mini-board ${uttt.activeBoard + 1}.`
      : `Waiting for ${turnPlayer?.displayName ?? "opponent"}...`;

  const classicCells = uttt.boards[0] ?? Array.from({ length: 9 }, () => null);

  const log: ArenaLogEntry[] = uttt.lastMove
    ? [
        {
          id: `${uttt.lastMove.boardIdx}-${uttt.lastMove.cellIdx}-${uttt.lastMove.mark}`,
          label: `${uttt.lastMove.mark} played`,
          detail: isClassic
            ? `Square ${uttt.lastMove.cellIdx + 1}`
            : `Board ${uttt.lastMove.boardIdx + 1}, square ${uttt.lastMove.cellIdx + 1}`,
        },
      ]
    : [];

  const stage = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2">
      <div
        className={`w-full max-w-[420px] rounded-lg border-2 border-[#1E1E24] px-2.5 py-1 text-center text-[11px] font-extrabold ${
          isFinished
            ? "bg-[#06D6A0] text-[#1E1E24]"
            : isMyTurn
              ? "bg-[#FFD166] text-[#1E1E24]"
              : "nb-panel"
        }`}
      >
        {statusText}
      </div>

      {isClassic ? (
        <div className="grid aspect-square w-full max-w-[min(430px,46dvh)] grid-cols-3 grid-rows-3 gap-1.5 rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] p-1.5 dark:bg-[#090A0F]">
          {classicCells.map((mark, cellIdx) => {
            const canPlay = isMyTurn && mark === null;
            const isLast = uttt.lastMove?.cellIdx === cellIdx;
            return (
              <button
                key={cellIdx}
                type="button"
                disabled={!canPlay}
                onClick={() => handleCell(0, cellIdx)}
                aria-label={`Square ${cellIdx + 1}${mark ? `, ${mark}` : ""}`}
                className={`font-display flex min-h-0 min-w-0 items-center justify-center rounded-lg border-[2.5px] border-[#1E1E24] text-4xl font-extrabold transition sm:text-5xl ${
                  isLast
                    ? "bg-[#FFD166] text-[#1E1E24]"
                    : mark === "X"
                      ? "bg-[#FF6B6B] text-[#1E1E24]"
                      : mark === "O"
                        ? "bg-[#06D6A0] text-[#1E1E24]"
                        : canPlay
                          ? "cursor-pointer bg-[#FAF8F5] hover:bg-[#FFD166]/70 dark:bg-[#1E2230]"
                          : "bg-[#FAF8F5]/60 dark:bg-[#1E2230]/60"
                }`}
              >
                {mark ?? ""}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid aspect-square w-full max-w-[min(430px,46dvh)] grid-cols-3 grid-rows-3 gap-1.5 rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] p-1.5 dark:bg-[#090A0F]">
          {uttt.boards.map((cells, boardIdx) => {
            const miniWinner = uttt.miniWinners[boardIdx];
            const isAllowedBoard =
              isMyTurn &&
              miniWinner === null &&
              (uttt.activeBoard === null || uttt.activeBoard === boardIdx);

            return (
              <div
                key={boardIdx}
                className={`relative grid min-h-0 min-w-0 grid-cols-3 grid-rows-3 gap-0.5 rounded-lg border-2 p-1 transition ${
                  isAllowedBoard
                    ? "border-[#FFD166] bg-[#FFFBEB] ring-2 ring-[#FFD166] dark:bg-[#2F2B1A]"
                    : miniWinner === "X"
                      ? "border-[#1E1E24] bg-[#FF6B6B]/25"
                      : miniWinner === "O"
                        ? "border-[#1E1E24] bg-[#06D6A0]/25"
                        : "border-[#1E1E24]/30 bg-white dark:bg-[#1E2230]"
                }`}
              >
                {cells.map((mark, cellIdx) => {
                  const canPlayCell = isAllowedBoard && mark === null;
                  const isLast =
                    uttt.lastMove?.boardIdx === boardIdx &&
                    uttt.lastMove?.cellIdx === cellIdx;

                  return (
                    <button
                      key={cellIdx}
                      type="button"
                      disabled={!canPlayCell}
                      onClick={() => handleCell(boardIdx, cellIdx)}
                      aria-label={`Board ${boardIdx + 1} cell ${cellIdx + 1}${mark ? `, ${mark}` : ""}`}
                      className={`font-display flex min-h-0 min-w-0 items-center justify-center rounded border text-[10px] font-extrabold transition sm:text-xs ${
                        isLast
                          ? "border-[#1E1E24] bg-[#FFD166] text-[#1E1E24]"
                          : mark === "X"
                            ? "border-[#1E1E24]/25 bg-[#FF6B6B] text-[#1E1E24]"
                            : mark === "O"
                              ? "border-[#1E1E24]/25 bg-[#06D6A0] text-[#1E1E24]"
                              : canPlayCell
                                ? "cursor-pointer border-[#1E1E24]/25 bg-[#FAF8F5] hover:bg-[#FFD166]/60 dark:border-[#F8F9FA]/20 dark:bg-[#14161F]"
                                : "border-[#1E1E24]/15 bg-[#FAF8F5]/60 dark:border-[#F8F9FA]/10 dark:bg-[#14161F]/70"
                      }`}
                    >
                      {mark ?? ""}
                    </button>
                  );
                })}

                {miniWinner && (
                  <div
                    aria-hidden="true"
                    className={`font-display pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg text-2xl font-extrabold ${
                      miniWinner === "X"
                        ? "bg-[#FF6B6B]/85 text-[#1E1E24]"
                        : miniWinner === "O"
                          ? "bg-[#06D6A0]/85 text-[#1E1E24]"
                          : "bg-[#CBD5E1]/85 text-sm text-[#1E1E24]"
                    }`}
                  >
                    {miniWinner === "D" ? "TIE" : miniWinner}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {isFinished && (
        <div className="nb-card flex w-full max-w-[420px] items-center gap-2 rounded-xl bg-[#FFD166] px-2 py-1 text-[#1E1E24]">
          <TrophyDoodleIcon className="h-5 w-5 shrink-0" />
          <p className="truncate text-[11px] font-extrabold">
            {isDraw ? "It is a tie!" : didIWin ? "You won!" : `${winners[0]?.displayName ?? "Winner"} wins!`}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="uttt"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      onSetBotDifficulty={onSetBotDifficulty}
      turnPlayerId={uttt.currentTurnPlayerId}
      stage={stage}
      log={log}
      logTitle="Move Log"
      scoreRows={room.players.map((p) => ({
        playerId: p.playerId,
        label: `${p.displayName} won boards`,
        value: String(
          uttt.miniWinners.filter((w) => w === (p.playerId === room.players[0]?.playerId ? "X" : "O")).length,
        ),
      }))}
      utilities={
        <>
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
              Mode
            </span>
            <div className="inline-flex rounded-lg border-2 border-[#1E1E24] bg-white p-0.5 dark:bg-[#171A26]">
              {(
                [
                  { id: "classic", label: "Classic" },
                  { id: "ultimate", label: "Ultimate" },
                ] as { id: TttVariant; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={variant === opt.id}
                  disabled={!isHost}
                  onClick={() => {
                    playSound("penClick");
                    onSetVariant(opt.id);
                  }}
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                    variant === opt.id
                      ? "bg-[#FFD166] text-[#1E1E24]"
                      : "text-[#4A4A55] dark:text-[#B8C0D4]"
                  } disabled:cursor-not-allowed`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {room.players.map((p) => (
            <div
              key={p.playerId}
              className="flex items-center justify-between gap-1.5 text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {p.isBot && room.bot ? (
                  <BotFaceIcon difficulty={room.bot.difficulty} className="h-4 w-4 shrink-0" />
                ) : (
                  <PlayerAvatarBadge seed={p.playerId} className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">
                  {p.displayName}
                  {p.playerId === playerId ? " (You)" : ""}
                </span>
              </span>
              <MarkBadge
                mark={
                  p.playerId === room.players[0]?.playerId ? "X" : "O"
                }
              />
            </div>
          ))}

          <p className="text-[10px] leading-snug font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            {isClassic
              ? "Classic plays one 3x3 board. Ultimate routes each move to a mini-board."
              : "Win 3 mini-boards in a row to claim the match."}
          </p>
          {isClassic && (
            <p className="text-[10px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              You are {myMark ?? "spectator"}.
            </p>
          )}
        </>
      }
    />
  );
}
