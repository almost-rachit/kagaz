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
  BingoCardIllustration,
  BotFaceIcon,
  CheckDoodleIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import {
  analyzeCompletedLines,
  BINGO_LETTERS,
  generateRandomBingoBoard,
  getBingoLineCoords,
  getRemainingNumbers,
} from "@/lib/bingo";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface BingoGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSetBoard: (board: (number | null)[]) => void;
  onToggleReady: () => void;
  onCallNumber: (num: number) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

/**
 * Interactive 5x5 Multiplayer Bingo Arena with highlighter line overlays,
 * multi-line combo callouts, and procedural marker sound effects.
 */
export function BingoGameArena({
  room,
  playerId,
  onSetBoard,
  onToggleReady,
  onCallNumber,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: BingoGameArenaProps) {
  const bingo = room.bingo;
  const myBoard = useMemo(
    () => bingo?.myBoard ?? Array.from({ length: 25 }, () => null),
    [bingo?.myBoard],
  );
  const calledNumbers = useMemo(
    () => bingo?.calledNumbers ?? [],
    [bingo?.calledNumbers],
  );
  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const lastCalled = bingo?.lastCalled ?? null;

  const [rulesOpen, setRulesOpen] = useState(false);

  const remainingNumbers = useMemo(
    () => getRemainingNumbers(myBoard),
    [myBoard],
  );
  const [manualPick, setManualPick] = useState<number | null>(null);

  const nextPlacementNumber =
    manualPick !== null && remainingNumbers.includes(manualPick)
      ? manualPick
      : (remainingNumbers[0] ?? null);

  const me = room.players.find((p) => p.playerId === playerId) ?? null;
  const isSetup = room.status === "bingo_setup";
  const isPlaying = room.status === "bingo_playing";
  const isFinished = room.status === "bingo_finished";
  const isMyTurn = isPlaying && bingo?.currentTurnPlayerId === playerId;
  const turnPlayer =
    room.players.find((p) => p.playerId === bingo?.currentTurnPlayerId) ??
    null;

  const { completedLineCount, completedLineIndices, completedCellSet } =
    useMemo(
      () => analyzeCompletedLines(myBoard, calledNumbers),
      [myBoard, calledNumbers],
    );

  // Track newly completed lines to play audio & trigger multi-line combo callout
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const prevLinesRef = useRef(0);
  const prevCallsRef = useRef(0);

  useEffect(() => {
    if (isSetup) {
      prevLinesRef.current = 0;
      prevCallsRef.current = 0;
      queueMicrotask(() => setComboBanner(null));
      return;
    }

    if (calledNumbers.length > prevCallsRef.current) {
      prevCallsRef.current = calledNumbers.length;
      playSound("bingoCross");
    }

    const deltaLines = completedLineCount - prevLinesRef.current;
    if (deltaLines > 0) {
      prevLinesRef.current = completedLineCount;
      if (deltaLines >= 2) {
        playSound("bingoDouble");
        queueMicrotask(() =>
          setComboBanner(
            deltaLines === 2
              ? "DOUBLE LINE COMBO! (+2 Lines)"
              : `MEGA ${deltaLines}x LINE COMBO!`,
          ),
        );
      } else {
        playSound("bingoLine");
      }
    }
  }, [isSetup, calledNumbers.length, completedLineCount]);

  useEffect(() => {
    if (!comboBanner) return;
    const timer = window.setTimeout(() => setComboBanner(null), 2800);
    return () => window.clearTimeout(timer);
  }, [comboBanner]);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  const placedCount = 25 - remainingNumbers.length;
  const isBoardComplete = placedCount === 25;
  const readyPlayersCount = room.players.filter((p) => p.isReady).length;

  const winners = room.players.filter((p) =>
    bingo?.winnerIds.includes(p.playerId),
  );
  const primaryWinner = winners[0] ?? null;
  const didIWin = Boolean(bingo?.winnerIds.includes(playerId));

  const handleSetupCellClick = (cellIdx: number) => {
    if (!isSetup || me?.isReady) return;
    playSound("penClick");
    const currentValue = myBoard[cellIdx];
    const nextBoard = [...myBoard];

    if (currentValue !== null) {
      nextBoard[cellIdx] = null;
      setManualPick(currentValue);
      onSetBoard(nextBoard);
      return;
    }

    if (nextPlacementNumber === null) return;
    nextBoard[cellIdx] = nextPlacementNumber;
    setManualPick(null);
    onSetBoard(nextBoard);
  };

  const handleRandomize = () => {
    if (!isSetup || me?.isReady) return;
    playSound("ding");
    setManualPick(null);
    onSetBoard(generateRandomBingoBoard());
  };

  const handleClearBoard = () => {
    if (!isSetup || me?.isReady) return;
    playSound("penClick");
    setManualPick(null);
    onSetBoard(Array.from({ length: 25 }, () => null));
  };

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="bingo"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      turnPlayerId={room.bingo?.currentTurnPlayerId}
      stage={
        <div className="arena-scroll [&>section:first-of-type]:hidden flex h-full w-full items-center justify-center overflow-y-auto">
      {/* Top Room & Status Strip */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FF6B6B]/20 p-1">
              <BingoCardIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  5x5 Bingo
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  {isSetup
                    ? `Setup Phase: ${readyPlayersCount}/${room.players.length} Ready`
                    : isPlaying
                      ? `${calledNumbers.length}/25 Called`
                      : "Match Finished"}
                </span>
              </div>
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
                onBackToLobby();
              }}
              className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            >
              <BackArrowIcon className="h-3.5 w-3.5" />
              <span>Back to Lobby</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onLeaveRoom();
              }}
              className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Leave
            </button>
          </div>
        </div>

        <SessionLeaderboardStrip room={room} playerId={playerId} />
      </section>

      <GameRulesDrawer
        gameId="bingo"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Main 2-Column Arena: Left 5x5 Board + Right Players & Call Log */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: B-I-N-G-O Header + 5x5 Grid + Highlighter Line Overlay */}
        <section
          aria-label="Your 5x5 Bingo board"
          className="nb-card-lg animate-kagaz-in rounded-3xl p-5 sm:p-6 lg:col-span-7"
        >
          {/* Turn / Setup Prompt Banner */}
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] px-4 py-2.5 text-xs font-extrabold ${
              isSetup
                ? me?.isReady
                  ? "bg-[#06D6A0] text-[#1E1E24]"
                  : "bg-[#FFD166] text-[#1E1E24]"
                : isMyTurn
                  ? "bg-[#FF6B6B] text-[#1E1E24]"
                  : "bg-[#FAF8F5] text-[#1E1E24]"
            }`}
          >
            <span>
              {isSetup
                ? me?.isReady
                  ? "Board locked and ready: waiting for other players..."
                  : `Fill 1 to 25 (${placedCount}/25 placed). Click cells or Randomize Grid.`
                : isPlaying
                  ? isMyTurn
                    ? "Your Turn: click any uncalled number to call it out."
                    : `Waiting for ${turnPlayer?.displayName ?? "opponent"} to call a number...`
                  : "BINGO! First player to 5 lines complete."}
            </span>

            {lastCalled && !isSetup && (
              <span className="rounded-lg border-2 border-[#1E1E24] bg-white px-2.5 py-0.5 font-display text-xs font-bold text-[#1E1E24]">
                Last: #{lastCalled.number} ({lastCalled.byDisplayName})
              </span>
            )}
          </div>

          {comboBanner && (
            <div
              role="status"
              data-testid="bingo-combo-banner"
              className="animate-kagaz-modal mb-3 rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-4 py-2 text-center font-display text-sm font-bold tracking-wide text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24]"
            >
              {comboBanner}
            </div>
          )}

          {/* B - I - N - G - O Letter Indicators (Light up 1..5 lines) */}
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div
              aria-label="Completed Bingo lines progress"
              className="grid flex-1 grid-cols-5 gap-2"
            >
              {BINGO_LETTERS.map((letter, idx) => {
                const lit = completedLineCount >= idx + 1;
                const isFifthLit = idx === 4 && lit;
                return (
                  <div
                    key={letter}
                    className={`nb-tile font-display flex h-12 items-center justify-center rounded-xl border-[2.5px] border-[#1E1E24] text-xl font-bold ${
                      isFifthLit
                        ? "animate-bingo-pop bg-[#06D6A0] text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24]"
                        : lit
                          ? "animate-bingo-pop bg-[#FF6B6B] text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24]"
                          : "bg-[#FAF8F5] text-[#8A8A96] dark:bg-[#161925] dark:text-[#64748B]"
                    }`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5x5 Interactive Grid + Completed Highlighter Lines SVG Overlay */}
          <div className="relative">
            <div
              role="grid"
              aria-label="5 by 5 Bingo grid"
              className="mx-auto grid aspect-square w-full max-w-[min(460px,calc(100dvh-22rem))] grid-cols-5 gap-1.5 sm:gap-2"
            >
              {myBoard.map((cellValue, idx) => {
                const isCalled = cellValue !== null && calledSet.has(cellValue);
                const isJustCalled =
                  cellValue !== null && lastCalled?.number === cellValue;
                const isPartOfCompletedLine = completedCellSet.has(idx);

                const canClickSetup = isSetup && !me?.isReady;
                const canClickCall =
                  isPlaying &&
                  isMyTurn &&
                  cellValue !== null &&
                  !isCalled;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (isSetup) {
                        handleSetupCellClick(idx);
                      } else if (canClickCall && cellValue !== null) {
                        onCallNumber(cellValue);
                      }
                    }}
                    disabled={isSetup ? !canClickSetup : !canClickCall}
                    aria-label={
                      cellValue === null
                        ? `Empty cell ${idx + 1}`
                        : `Number ${cellValue}${isCalled ? ", called" : ""}`
                    }
                    className={`nb-tile font-display relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border-[2.5px] border-[#1E1E24] text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#118AB2] sm:text-2xl ${
                      isSetup
                        ? cellValue !== null
                          ? me?.isReady
                            ? "bg-[#06D6A0]/35 text-[#1E1E24]"
                            : "bg-[#FFD166] text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24] hover:bg-[#FF6B6B]/30"
                          : "border-dashed bg-[#FAF8F5] text-[#8A8A96] hover:bg-[#FFD166]/25"
                        : isCalled
                          ? isPartOfCompletedLine
                            ? `${isJustCalled ? "animate-bingo-pop" : ""} bg-[#06D6A0]/50 text-[#1E1E24]`
                            : `${isJustCalled ? "animate-bingo-pop" : ""} bg-[#FF6B6B]/25 text-[#1E1E24] dark:bg-[#FF6B6B]/35 dark:text-[#F8F9FA]`
                          : canClickCall
                            ? "bg-white text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24] hover:bg-[#FFD166]"
                            : "cursor-default bg-[#FAF8F5] text-[#1E1E24]"
                    }`}
                  >
                    <span className={isCalled ? "opacity-60" : ""}>
                      {cellValue ?? (isSetup && !me?.isReady ? "+" : "")}
                    </span>

                    {/* Hand-Drawn Animated Cross-Off Slash */}
                    {isCalled && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 100 100"
                        className="pointer-events-none absolute inset-0 h-full w-full p-2"
                      >
                        <line
                          x1="16"
                          y1="84"
                          x2="84"
                          y2="16"
                          strokeWidth="10"
                          strokeLinecap="round"
                          className={`animate-bingo-strike ${
                            isPartOfCompletedLine
                              ? "stroke-[#1E1E24]"
                              : "stroke-[#FF6B6B]"
                          }`}
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bold Highlighter Marker Strike-Through Lines across completed Rows / Cols / Diagonals */}
            {!isSetup && completedLineIndices.length > 0 && (
              <svg
                aria-hidden="true"
                data-testid="bingo-lines-overlay"
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
              >
                {completedLineIndices.map((lineIdx) => {
                  const coords = getBingoLineCoords(lineIdx);
                  return (
                    <g key={lineIdx}>
                      <line
                        x1={coords.x1}
                        y1={coords.y1}
                        x2={coords.x2}
                        y2={coords.y2}
                        stroke="#FFD166"
                        strokeOpacity="0.68"
                        strokeWidth="5.2"
                        strokeLinecap="round"
                        className="animate-bingo-strike"
                      />
                      <line
                        x1={coords.x1}
                        y1={coords.y1}
                        x2={coords.x2}
                        y2={coords.y2}
                        stroke="#1E1E24"
                        strokeOpacity="0.82"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        className="animate-bingo-strike"
                      />
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Setup Controls OR Live Line Readout */}
          {isSetup ? (
            <div className="mt-5 space-y-4 border-t-[2.5px] border-[#1E1E24] pt-4 dark:border-[#F8F9FA]/25">
              {!me?.isReady && remainingNumbers.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                      Manual Number Picker
                    </span>
                    <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 font-extrabold text-[#1E1E24]">
                      Next click places: #{nextPlacementNumber}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {remainingNumbers.map((num) => {
                      const active = nextPlacementNumber === num;
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            playSound("penClick");
                            setManualPick(num);
                          }}
                          className={`nb-tile font-display h-8 min-w-8 rounded-lg border-2 border-[#1E1E24] px-1.5 text-xs font-bold ${
                            active
                              ? "bg-[#FF6B6B] text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]"
                              : "bg-[#FAF8F5] text-[#1E1E24] hover:bg-[#FFD166]"
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRandomize}
                    disabled={me?.isReady}
                    className="nb-btn-sm rounded-xl bg-[#FFD166] px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Randomize Grid
                  </button>
                  <button
                    type="button"
                    onClick={handleClearBoard}
                    disabled={me?.isReady || placedCount === 0}
                    className="nb-btn-sm rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                  >
                    Clear
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSound("penClick");
                    onToggleReady();
                  }}
                  disabled={!isBoardComplete}
                  className={`nb-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold text-[#1E1E24] ${
                    me?.isReady ? "bg-[#06D6A0]" : "bg-[#FF6B6B]"
                  }`}
                >
                  {me?.isReady && <CheckDoodleIcon className="h-3.5 w-3.5" />}
                  <span>{me?.isReady ? "Ready (Unlock)" : "Ready"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-[2.5px] border-[#1E1E24] pt-3 text-xs font-bold text-[#4A4A55] dark:border-[#F8F9FA]/25 dark:text-[#B8C0D4]">
              <span>
                Your Progress:{" "}
                <strong className="font-display text-sm text-[#1E1E24] dark:text-[#F8F9FA]">
                  {Math.min(5, completedLineCount)} / 5 lines
                </strong>
              </span>
              <span>First player to 5 lines wins</span>
            </div>
          )}
        </section>

        {/* Right: Players Progress & Called Numbers History */}
        <aside className="space-y-5 lg:col-span-5">
          <section className="nb-card animate-kagaz-in rounded-3xl p-5">
            <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Players ({room.players.length})
            </h2>

            <ul className="mt-3.5 space-y-2.5">
              {room.players.map((player) => {
                const isMe = player.playerId === playerId;
                const isTurn =
                  isPlaying && bingo?.currentTurnPlayerId === player.playerId;
                const lines = player.bingoLinesCount ?? 0;

                return (
                  <li
                    key={player.playerId}
                    className={`rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 ${
                      isTurn ? "bg-[#FFD166]" : "bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {player.isBot && room.bot ? (
                          <BotFaceIcon
                            difficulty={room.bot.difficulty}
                            className="h-6 w-6 shrink-0"
                          />
                        ) : (
                          <PlayerAvatarBadge
                            seed={player.playerId}
                            avatarId={player.avatarId}
                            avatarColor={player.avatarColor}
                            className="h-6 w-6 shrink-0"
                          />
                        )}
                        <span className="truncate text-sm font-extrabold text-[#1E1E24]">
                          {player.displayName}
                        </span>
                        {isMe && (
                          <span className="rounded-md border border-[#1E1E24] bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                            You
                          </span>
                        )}
                        {isTurn && (
                          <span className="rounded-md border border-[#1E1E24] bg-[#FF6B6B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                            Turn
                          </span>
                        )}
                      </div>

                      {isSetup ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border border-[#1E1E24] px-2 py-0.5 text-[11px] font-extrabold ${
                            player.isReady
                              ? "bg-[#06D6A0] text-[#1E1E24]"
                              : "bg-white text-[#4A4A55]"
                          }`}
                        >
                          {player.isReady && (
                            <CheckDoodleIcon className="h-3 w-3" />
                          )}
                          <span>
                            {player.isReady
                              ? "Ready"
                              : `${player.bingoPlacedCount ?? 0}/25`}
                          </span>
                        </span>
                      ) : (
                        <div
                          aria-label={`${player.displayName} completed ${lines} lines`}
                          className="flex items-center gap-1"
                        >
                          {BINGO_LETTERS.map((letter, idx) => (
                            <span
                              key={letter}
                              className={`font-display flex h-6 w-6 items-center justify-center rounded-md border border-[#1E1E24] text-[11px] font-bold ${
                                lines >= idx + 1
                                  ? "bg-[#06D6A0] text-[#1E1E24]"
                                  : "bg-white text-[#8A8A96]"
                              }`}
                            >
                              {letter}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Called Numbers History */}
          {!isSetup && (
            <section className="nb-card animate-kagaz-in rounded-3xl p-5">
              <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                Called Numbers ({calledNumbers.length}/25)
              </h2>

              {calledNumbers.length === 0 ? (
                <p className="mt-3 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  No numbers called yet.{" "}
                  {turnPlayer ? `${turnPlayer.displayName} picks first!` : ""}
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {calledNumbers.map((num, idx) => {
                    const isLatest = idx === calledNumbers.length - 1;
                    return (
                      <span
                        key={num}
                        className={`font-display inline-flex h-8 min-w-8 items-center justify-center rounded-lg border-2 border-[#1E1E24] px-2 text-xs font-bold ${
                          isLatest
                            ? "bg-[#FF6B6B] text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]"
                            : "bg-[#FAF8F5] text-[#4A4A55] line-through"
                        }`}
                      >
                        {num}
                      </span>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </aside>
      </div>

      {/* Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="5x5 Bingo Victory"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E24]/45 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal relative z-10 w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>

            <div className="mt-4 flex justify-center gap-1.5">
              {BINGO_LETTERS.map((letter) => (
                <span
                  key={letter}
                  className="font-display flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#1E1E24] bg-[#FF6B6B] text-base font-bold text-[#1E1E24]"
                >
                  {letter}
                </span>
              ))}
            </div>

            <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {didIWin
                ? "You Won 5x5 Bingo!"
                : `${primaryWinner?.displayName ?? "Winner"} Wins!`}
            </h2>
            <p className="mt-1.5 text-sm font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              {winners.length > 1
                ? `${winners.map((w) => w.displayName).join(" & ")} completed 5 lines in ${calledNumbers.length} calls.`
                : `Completed 5 lines in ${calledNumbers.length} number calls.`}
            </p>

            {/* Final Standings */}
            <ul className="mt-5 space-y-2 text-left">
              {room.players.map((player) => (
                <li
                  key={player.playerId}
                  className={`flex items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 text-xs ${
                    player.isBingoWinner ? "bg-[#06D6A0]" : "bg-[#FAF8F5]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-extrabold text-[#1E1E24]">
                    {player.isBingoWinner && (
                      <TrophyDoodleIcon className="h-4 w-4" />
                    )}
                    <span>{player.displayName}</span>
                  </span>
                  <span className="font-display text-sm font-bold text-[#1E1E24]">
                    {player.bingoLinesCount ?? 0} / 5 lines
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onPlayAgain();
                }}
                className="nb-btn flex-1 rounded-xl bg-[#FFD166] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onBackToLobby();
                }}
                className="nb-btn flex-1 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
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
