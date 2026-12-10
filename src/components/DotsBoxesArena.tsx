"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import { GameArenaShell } from "@/components/GameArenaShell";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BotFaceIcon,
  DotsBoxesIllustration,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface DotsBoxesArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onDrawEdge: (edgeId: string) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const PLAYER_COLORS = [
  { bg: "#FF6B6B", label: "Coral" },
  { bg: "#06D6A0", label: "Teal" },
  { bg: "#FFD166", label: "Yellow" },
  { bg: "#118AB2", label: "Cobalt" },
] as const;

const DOT_SPACING = 88;
const PADDING = 42;

/**
 * Interactive 4x4 Boxes (5x5 Dot Grid) Dots & Boxes Arena in Neo-Brutalist style.
 */
export function DotsBoxesArena({
  room,
  playerId,
  onDrawEdge,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: DotsBoxesArenaProps) {
  const dots = room.dots;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isFinished = room.status === "dots_finished";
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
    room.status === "dots_playing" && dots?.currentTurnPlayerId === playerId;
  const turnPlayer =
    room.players.find((p) => p.playerId === dots?.currentTurnPlayerId) ??
    null;

  const drawnSet = useMemo(
    () => new Set(dots?.drawnEdges ?? []),
    [dots?.drawnEdges],
  );

  const playerColorById = useMemo(() => {
    const map = new Map<string, string>();
    room.players.forEach((p, idx) => {
      map.set(p.playerId, PLAYER_COLORS[idx % PLAYER_COLORS.length].bg);
    });
    return map;
  }, [room.players]);

  const playerInitialById = useMemo(() => {
    const map = new Map<string, string>();
    room.players.forEach((p) => {
      map.set(p.playerId, (p.displayName[0] ?? "P").toUpperCase());
    });
    return map;
  }, [room.players]);

  const sortedStandings = useMemo(
    () =>
      [...room.players].sort(
        (a, b) => (b.dotsScore ?? 0) - (a.dotsScore ?? 0),
      ),
    [room.players],
  );

  if (!dots) return null;

  const gridSize = dots.gridSize;
  const totalBoxes = gridSize * gridSize;
  const claimedCount = dots.boxOwners.filter((o) => o !== null).length;
  const svgSize = PADDING * 2 + gridSize * DOT_SPACING;

  const winners = room.players.filter((p) =>
    dots.winnerIds.includes(p.playerId),
  );
  const didIWin = dots.winnerIds.includes(playerId);

  const handleEdgeClick = (edgeId: string) => {
    if (!isMyTurn || drawnSet.has(edgeId)) return;
    playSound("penClick");
    onDrawEdge(edgeId);
  };

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="dots"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      turnPlayerId={dots.currentTurnPlayerId}
      stage={
        <div className="arena-scroll [&>section:first-of-type]:hidden flex h-full w-full items-center justify-center overflow-y-auto">
      {/* Top Status Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#118AB2]/20 p-1">
              <DotsBoxesIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Dots & Boxes
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  {claimedCount}/{totalBoxes} Boxes Claimed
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
                className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#171A26] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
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
        gameId="dots"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Interactive 5x5 Dot Grid */}
        <section
          aria-label="Dots and Boxes board"
          className="nb-card-lg animate-kagaz-in flex flex-col items-center rounded-3xl p-5 sm:p-6 lg:col-span-7"
        >
          <div
            className={`mb-4 w-full rounded-xl border-2 border-[#1E1E24] px-4 py-2.5 text-center text-xs font-extrabold ${
              isFinished
                ? "bg-[#06D6A0] text-[#1E1E24]"
                : isMyTurn
                  ? "bg-[#FFD166] text-[#1E1E24]"
                  : "bg-[#FAF8F5] text-[#4A4A55] dark:text-[#B8C0D4]"
            }`}
          >
            {isFinished
              ? "All 16 boxes claimed!"
              : isMyTurn
                ? "Your Turn: click any dashed edge to draw a line. Closing a box gives a bonus turn!"
                : `Waiting for ${turnPlayer?.displayName ?? "opponent"} to draw a line...`}
          </div>

          <div className="mx-auto w-full max-w-[min(440px,calc(100dvh-21rem))] rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#FAF8F5] p-2 shadow-[4px_4px_0px_#1E1E24]">
            <svg
              viewBox={`0 0 ${svgSize} ${svgSize}`}
              className="h-auto w-full select-none"
              role="img"
              aria-label="4 by 4 Dots and Boxes game grid"
            >
              {/* Completed Shaded Boxes */}
              {dots.boxOwners.map((ownerId, idx) => {
                if (!ownerId) return null;
                const r = Math.floor(idx / gridSize);
                const c = idx % gridSize;
                const x = PADDING + c * DOT_SPACING;
                const y = PADDING + r * DOT_SPACING;
                const fillColor = playerColorById.get(ownerId) ?? "#06D6A0";
                const initial = playerInitialById.get(ownerId) ?? "P";
                return (
                  <g key={`box-${idx}`}>
                    <rect
                      x={x + 5}
                      y={y + 5}
                      width={DOT_SPACING - 10}
                      height={DOT_SPACING - 10}
                      rx={10}
                      fill={fillColor}
                      fillOpacity="0.88"
                      stroke="#1E1E24"
                      strokeWidth="2.2"
                    />
                    <text
                      x={x + DOT_SPACING / 2}
                      y={y + DOT_SPACING / 2 + 10}
                      textAnchor="middle"
                      fill="#1E1E24"
                      fontSize="28"
                      fontWeight="800"
                      fontFamily="sans-serif"
                    >
                      {initial}
                    </text>
                  </g>
                );
              })}

              {/* Horizontal Edges */}
              {Array.from({ length: gridSize + 1 }, (_, r) =>
                Array.from({ length: gridSize }, (__, c) => {
                  const edgeId = `h:${r}:${c}`;
                  const isDrawn = drawnSet.has(edgeId);
                  const isLast = dots.lastEdge === edgeId;
                  const x1 = PADDING + c * DOT_SPACING;
                  const x2 = x1 + DOT_SPACING;
                  const y = PADDING + r * DOT_SPACING;

                  return (
                    <g
                      key={edgeId}
                      onClick={() => handleEdgeClick(edgeId)}
                      role="button"
                      tabIndex={isMyTurn && !isDrawn ? 0 : -1}
                      aria-label={`Horizontal edge row ${r} column ${c}${isDrawn ? ", drawn" : ""}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleEdgeClick(edgeId);
                        }
                      }}
                      className={
                        isMyTurn && !isDrawn ? "group cursor-pointer" : ""
                      }
                    >
                      {/* Invisible wider click hit target */}
                      <line
                        x1={x1 + 8}
                        y1={y}
                        x2={x2 - 8}
                        y2={y}
                        stroke="transparent"
                        strokeWidth="26"
                      />
                      {isDrawn ? (
                        <line
                          x1={x1 + 4}
                          y1={y}
                          x2={x2 - 4}
                          y2={y}
                          stroke={isLast ? "#FF6B6B" : "#1E1E24"}
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                      ) : (
                        <line
                          x1={x1 + 10}
                          y1={y}
                          x2={x2 - 10}
                          y2={y}
                          stroke="#CBD5E1"
                          strokeDasharray="6 6"
                          strokeWidth="4"
                          strokeLinecap="round"
                          className={
                            isMyTurn
                              ? "transition-colors group-hover:stroke-[#118AB2]"
                              : ""
                          }
                        />
                      )}
                    </g>
                  );
                }),
              )}

              {/* Vertical Edges */}
              {Array.from({ length: gridSize }, (_, r) =>
                Array.from({ length: gridSize + 1 }, (__, c) => {
                  const edgeId = `v:${r}:${c}`;
                  const isDrawn = drawnSet.has(edgeId);
                  const isLast = dots.lastEdge === edgeId;
                  const x = PADDING + c * DOT_SPACING;
                  const y1 = PADDING + r * DOT_SPACING;
                  const y2 = y1 + DOT_SPACING;

                  return (
                    <g
                      key={edgeId}
                      onClick={() => handleEdgeClick(edgeId)}
                      role="button"
                      tabIndex={isMyTurn && !isDrawn ? 0 : -1}
                      aria-label={`Vertical edge row ${r} column ${c}${isDrawn ? ", drawn" : ""}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleEdgeClick(edgeId);
                        }
                      }}
                      className={
                        isMyTurn && !isDrawn ? "group cursor-pointer" : ""
                      }
                    >
                      <line
                        x1={x}
                        y1={y1 + 8}
                        x2={x}
                        y2={y2 - 8}
                        stroke="transparent"
                        strokeWidth="26"
                      />
                      {isDrawn ? (
                        <line
                          x1={x}
                          y1={y1 + 4}
                          x2={x}
                          y2={y2 - 4}
                          stroke={isLast ? "#FF6B6B" : "#1E1E24"}
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                      ) : (
                        <line
                          x1={x}
                          y1={y1 + 10}
                          x2={x}
                          y2={y2 - 10}
                          stroke="#CBD5E1"
                          strokeDasharray="6 6"
                          strokeWidth="4"
                          strokeLinecap="round"
                          className={
                            isMyTurn
                              ? "transition-colors group-hover:stroke-[#118AB2]"
                              : ""
                          }
                        />
                      )}
                    </g>
                  );
                }),
              )}

              {/* 5x5 Anchor Dots */}
              {Array.from({ length: gridSize + 1 }, (_, r) =>
                Array.from({ length: gridSize + 1 }, (__, c) => (
                  <circle
                    key={`dot-${r}-${c}`}
                    cx={PADDING + c * DOT_SPACING}
                    cy={PADDING + r * DOT_SPACING}
                    r="8"
                    fill="#1E1E24"
                  />
                )),
              )}
            </svg>
          </div>
        </section>

        {/* Right: Player Territory Scoreboard & Rules */}
        <aside className="space-y-5 lg:col-span-5">
          <section className="nb-card animate-kagaz-in rounded-3xl p-5">
            <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Territory Standings
            </h2>
            <ul className="mt-3.5 space-y-2.5">
              {room.players.map((p, idx) => {
                const isTurn =
                  room.status === "dots_playing" &&
                  dots.currentTurnPlayerId === p.playerId;
                const swatch = PLAYER_COLORS[idx % PLAYER_COLORS.length].bg;
                return (
                  <li
                    key={p.playerId}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 ${
                      isTurn ? "bg-[#FFD166]" : "bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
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
                      <span className="truncate text-sm font-extrabold text-[#1E1E24]">
                        {p.displayName}
                        {p.playerId === playerId ? " (You)" : ""}
                      </span>
                      {isTurn && (
                        <span className="rounded-md border border-[#1E1E24] bg-[#FF6B6B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                          Turn
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: swatch }}
                        className="h-4 w-4 rounded border-2 border-[#1E1E24]"
                      />
                      <span className="font-display text-base font-bold text-[#1E1E24]">
                        {p.dotsScore ?? 0}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="nb-panel rounded-2xl bg-[#FFFDF7] p-4 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            <p className="font-display text-sm font-bold text-[#1E1E24]">
              Quick Rules
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>Click any dashed segment between dots to draw an edge.</li>
              <li>Close the 4th side of a box to claim it and earn an extra turn.</li>
              <li>Most boxes claimed when all 16 fill up wins the sheet!</li>
            </ul>
          </section>
        </aside>
      </div>

      {/* Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dots and Boxes Final Winner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E24]/45 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>
            <p className="mt-4 inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-3 py-0.5 text-xs font-extrabold text-white uppercase">
              Grid Complete: 16 / 16 Boxes
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {winners.length > 1
                ? `Tie: ${winners.map((w) => w.displayName).join(" & ")}!`
                : didIWin
                  ? "You Won Dots & Boxes!"
                  : `${winners[0]?.displayName ?? "Winner"} Wins!`}
            </h2>

            <ul className="mt-5 space-y-2 text-left">
              {sortedStandings.map((member, idx) => {
                const isWinner = dots.winnerIds.includes(member.playerId);
                return (
                  <li
                    key={member.playerId}
                    className={`flex items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 text-xs ${
                      isWinner ? "bg-[#06D6A0]" : "bg-[#FAF8F5]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-extrabold text-[#1E1E24]">
                      {isWinner && <TrophyDoodleIcon className="h-4 w-4" />}
                      <span>
                        #{idx + 1} · {member.displayName}
                      </span>
                    </span>
                    <span className="font-display text-sm font-bold text-[#1E1E24]">
                      {member.dotsScore ?? 0} boxes
                    </span>
                  </li>
                );
              })}
            </ul>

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
                className="nb-btn flex-1 rounded-xl bg-white dark:bg-[#171A26] px-4 py-3 text-sm font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      }
    />
  );
}
