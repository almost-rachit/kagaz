"use client";

import { useEffect, useRef, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BotFaceIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
  UltimateTttIllustration,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface UltimateTttArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onPlayMove: (boardIdx: number, cellIdx: number) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

/**
 * Interactive 9x9 Ultimate Tic-Tac-Toe Arena in Neo-Brutalist style.
 */
export function UltimateTttArena({
  room,
  playerId,
  onPlayMove,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: UltimateTttArenaProps) {
  const uttt = room.uttt;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isFinished = room.status === "uttt_finished";
  const [rulesOpen, setRulesOpen] = useState(false);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);
  const isMyTurn =
    room.status === "uttt_playing" && uttt?.currentTurnPlayerId === playerId;
  const turnPlayer =
    room.players.find((p) => p.playerId === uttt?.currentTurnPlayerId) ?? null;

  if (!uttt) return null;

  const winners = room.players.filter((p) =>
    uttt.winnerIds.includes(p.playerId),
  );
  const isDraw = uttt.globalWinner === "D";
  const didIWin = !isDraw && uttt.winnerIds.includes(playerId);

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#C084FC]/25 p-1">
              <UltimateTttIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Ultimate Tic-Tac-Toe
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            {me?.isHost && (
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                <BackArrowIcon className="h-3.5 w-3.5" />
                <span>Back to Lobby</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Leave
            </button>
          </div>
        </div>

        <SessionLeaderboardStrip room={room} playerId={playerId} />
      </section>

      <GameRulesDrawer
        gameId="uttt"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: 3x3 Macro Grid of 3x3 Mini-Boards */}
        <section
          aria-label="Ultimate Tic-Tac-Toe 9-board grid"
          className="nb-card-lg animate-kagaz-in flex flex-col items-center rounded-3xl p-4 sm:p-6 lg:col-span-8"
        >
          <div
            className={`mb-4 w-full rounded-xl border-2 border-[#1E1E24] px-4 py-2 text-center text-xs font-extrabold ${
              isFinished
                ? "bg-[#06D6A0] text-[#1E1E24]"
                : isMyTurn
                  ? "bg-[#FFD166] text-[#1E1E24]"
                  : "nb-panel"
            }`}
          >
            {isFinished
              ? isDraw
                ? "Match tied across all 9 boards!"
                : `${winners[0]?.displayName ?? "Winner"} claimed the macro grid!`
              : isMyTurn
                ? uttt.activeBoard === null
                  ? "Your Turn (Free Choice): play inside any open mini-board!"
                  : `Your Turn: play inside the highlighted mini-board (#${uttt.activeBoard + 1}).`
                : `Waiting for ${turnPlayer?.displayName ?? "opponent"}...`}
          </div>

          <div className="grid w-full max-w-[490px] grid-cols-3 gap-2.5 rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] p-2.5 dark:bg-[#090A0F]">
            {uttt.boards.map((cells, boardIdx) => {
              const miniWinner = uttt.miniWinners[boardIdx];
              const isAllowedBoard =
                isMyTurn &&
                miniWinner === null &&
                (uttt.activeBoard === null || uttt.activeBoard === boardIdx);

              return (
                <div
                  key={boardIdx}
                  className={`relative grid grid-cols-3 gap-1 rounded-xl border-2 p-1.5 transition ${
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
                        onClick={() => {
                          if (!canPlayCell) return;
                          playSound("penClick");
                          onPlayMove(boardIdx, cellIdx);
                        }}
                        aria-label={`Board ${boardIdx + 1} cell ${cellIdx + 1}${mark ? `, ${mark}` : ""}`}
                        className={`font-display flex aspect-square items-center justify-center rounded-md border text-sm font-bold transition sm:text-base ${
                          isLast
                            ? "border-[#1E1E24] bg-[#FFD166] text-[#1E1E24]"
                            : mark === "X"
                              ? "border-[#1E1E24]/25 bg-[#FF6B6B] text-[#1E1E24]"
                              : mark === "O"
                                ? "border-[#1E1E24]/25 bg-[#06D6A0] text-[#1E1E24]"
                                : canPlayCell
                                  ? "border-[#1E1E24]/25 bg-[#FAF8F5] hover:bg-[#FFD166]/60 dark:border-[#F8F9FA]/20 dark:bg-[#14161F]"
                                  : "border-[#1E1E24]/15 bg-[#FAF8F5]/60 dark:border-[#F8F9FA]/10 dark:bg-[#14161F]/70"
                        }`}
                      >
                        {mark ?? ""}
                      </button>
                    );
                  })}

                  {/* Overlay Banner When Mini-Board Is Captured */}
                  {miniWinner && (
                    <div
                      aria-hidden="true"
                      className={`font-display pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl text-4xl font-bold shadow-inner ${
                        miniWinner === "X"
                          ? "bg-[#FF6B6B]/85 text-[#1E1E24]"
                          : miniWinner === "O"
                            ? "bg-[#06D6A0]/85 text-[#1E1E24]"
                            : "bg-[#CBD5E1]/85 text-xl text-[#1E1E24]"
                      }`}
                    >
                      {miniWinner === "D" ? "TIE" : miniWinner}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Players & Rules */}
        <aside className="space-y-5 lg:col-span-4">
          <section className="nb-card rounded-3xl p-5">
            <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Players
            </h2>
            <ul className="mt-3 space-y-2.5">
              {room.players.map((p) => {
                const isTurn =
                  room.status === "uttt_playing" &&
                  uttt.currentTurnPlayerId === p.playerId;
                const wonBoards = uttt.miniWinners.filter(
                  (w) => w === p.utttMark,
                ).length;

                return (
                  <li
                    key={p.playerId}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 ${
                      isTurn
                        ? "bg-[#FFD166] text-[#1E1E24]"
                        : "nb-panel"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {p.isBot && room.bot ? (
                        <BotFaceIcon
                          difficulty={room.bot.difficulty}
                          className="h-7 w-7 shrink-0"
                        />
                      ) : (
                        <PlayerAvatarBadge
                          seed={p.playerId}
                          avatarId={p.avatarId}
                          avatarColor={p.avatarColor}
                          className="h-7 w-7 shrink-0"
                        />
                      )}
                      <span className="truncate text-sm font-extrabold">
                        {p.displayName}
                        {p.playerId === playerId ? " (You)" : ""}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#1E1E24] text-sm font-bold text-[#1E1E24] ${
                          p.utttMark === "X" ? "bg-[#FF6B6B]" : "bg-[#06D6A0]"
                        }`}
                      >
                        {p.utttMark}
                      </span>
                      <span className="text-xs font-extrabold">
                        {wonBoards} won
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="nb-panel rounded-2xl p-4 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            <p className="font-display text-sm font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              How Routing Works
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>
                Whichever square you pick inside a mini-board sends your opponent
                to the matching mini-board next.
              </li>
              <li>
                If sent to a finished mini-board, your opponent gets a Free
                Choice anywhere!
              </li>
              <li>Win 3 mini-boards in a row to claim the match.</li>
            </ul>
          </section>
        </aside>
      </div>

      {/* Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ultimate Tic-Tac-Toe Winner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]/60 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>
            <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {isDraw
                ? "It's a Macro Tie!"
                : didIWin
                  ? "You Won Ultimate TTT!"
                  : `${winners[0]?.displayName ?? "Winner"} Wins!`}
            </h2>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={onPlayAgain}
                className="nb-btn flex-1 rounded-xl bg-[#FFD166] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn flex-1 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
