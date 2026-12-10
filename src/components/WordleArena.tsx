"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import wordleWordsData from "@/data/wordle-words.json";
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
  PlayerAvatarBadge,
  TrophyDoodleIcon,
  WordleGridIllustration,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot, WordleEval } from "@/types/kagaz";

interface WordleArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSubmitGuess: (word: string) => void;
  onUseHint: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const KEYBOARD_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACK"],
] as const;

const VALID_WORDLE_SET = new Set([
  ...wordleWordsData.targets.map((w) => w.toUpperCase()),
  ...wordleWordsData.extras.map((w) => w.toUpperCase()),
]);

const STREAK_KEY = "kagaz:wordle-streak";

function getTileClasses(
  status: WordleEval | null,
  colorblind: boolean,
): string {
  if (status === "correct") {
    return colorblind
      ? "bg-[#0EA5E9] text-white border-[#1E1E24]"
      : "bg-[#06D6A0] text-[#1E1E24] border-[#1E1E24]";
  }
  if (status === "present") {
    return colorblind
      ? "bg-[#F97316] text-white border-[#1E1E24]"
      : "bg-[#FFD166] text-[#1E1E24] border-[#1E1E24]";
  }
  if (status === "absent") {
    return "bg-[#64748B] text-white border-[#1E1E24] dark:bg-[#334155] dark:text-[#F8F9FA]";
  }
  return "bg-white text-[#1E1E24] border-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA] dark:border-[#F8F9FA]/35";
}

function getKeyClasses(
  status: WordleEval | undefined,
  colorblind: boolean,
): string {
  if (status === "correct") {
    return colorblind
      ? "bg-[#0EA5E9] text-white"
      : "bg-[#06D6A0] text-[#1E1E24]";
  }
  if (status === "present") {
    return colorblind
      ? "bg-[#F97316] text-white"
      : "bg-[#FFD166] text-[#1E1E24]";
  }
  if (status === "absent") {
    return "bg-[#64748B] text-white dark:bg-[#334155] dark:text-[#CBD5E1]";
  }
  return "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]";
}

/**
 * Interactive 6-Row Wordle Arena (Solo Offline and Multiplayer Race)
 * with 3D tile-flip reveals, invalid-word row shake, 1-letter Hint,
 * colorblind mode, win streaks, and live spoiler-free opponent silhouettes.
 */
export function WordleArena({
  room,
  playerId,
  onSubmitGuess,
  onUseHint,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: WordleArenaProps) {
  const wd = room.wordle;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;
  const isFinished = room.status === "wordle_finished";

  const [rulesOpen, setRulesOpen] = useState(false);
  const [colorblind, setColorblind] = useState(false);
  const [currentGuess, setCurrentGuess] = useState("");
  const [shakeActive, setShakeActive] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [winStreak, setWinStreak] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    try {
      return Number(window.localStorage.getItem(STREAK_KEY) ?? "0") || 0;
    } catch {
      return 0;
    }
  });

  const streakRecordedRef = useRef(false);
  const prevRowCountRef = useRef(0);

  useEffect(() => {
    if (!wd) return;
    if (wd.myRows.length > prevRowCountRef.current) {
      prevRowCountRef.current = wd.myRows.length;
      queueMicrotask(() => setCurrentGuess(""));
    } else if (wd.myRows.length === 0) {
      prevRowCountRef.current = 0;
      streakRecordedRef.current = false;
      queueMicrotask(() => setCurrentGuess(""));
    }
  }, [wd]);

  useEffect(() => {
    if (!wd) return;
    if (isFinished && !streakRecordedRef.current) {
      streakRecordedRef.current = true;
      if (wd.mySolved) {
        playSound("victoryChord");
        queueMicrotask(() => {
          setWinStreak((prev) => {
            const next = prev + 1;
            try {
              window.localStorage.setItem(STREAK_KEY, String(next));
            } catch {
              // Ignore storage issues
            }
            return next;
          });
        });
      } else {
        playSound("miss");
        queueMicrotask(() => {
          setWinStreak(0);
          try {
            window.localStorage.setItem(STREAK_KEY, "0");
          } catch {
            // Ignore storage issues
          }
        });
      }
    }
  }, [isFinished, wd]);

  const triggerInvalidRow = useCallback((msg: string) => {
    playSound("miss");
    setStatusNotice(msg);
    setShakeActive(false);
    requestAnimationFrame(() => setShakeActive(true));
  }, []);

  useEffect(() => {
    if (!shakeActive) return;
    const t = window.setTimeout(() => setShakeActive(false), 380);
    return () => window.clearTimeout(t);
  }, [shakeActive]);

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 2200);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  const myFinished = Boolean(wd?.myFinished || isFinished);

  const handleKeyPress = useCallback(
    (key: string) => {
      if (myFinished) return;
      if (key === "BACK" || key === "BACKSPACE") {
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }
      if (key === "ENTER") {
        if (currentGuess.length < 5) {
          triggerInvalidRow("Type all 5 letters first.");
          return;
        }
        if (!VALID_WORDLE_SET.has(currentGuess)) {
          triggerInvalidRow(`"${currentGuess}" is not in the everyday dictionary.`);
          return;
        }
        playSound("stamp");
        onSubmitGuess(currentGuess);
        return;
      }
      if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
        playSound("penClick");
        setCurrentGuess((prev) => (prev + key).slice(0, 5));
      }
    },
    [currentGuess, myFinished, onSubmitGuess, triggerInvalidRow],
  );

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        handleKeyPress("ENTER");
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleKeyPress("BACK");
      } else if (/^[a-zA-Z]$/.test(event.key)) {
        handleKeyPress(event.key.toUpperCase());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKeyPress]);

  // Compute keyboard best status per letter
  const keyStatusMap = useMemo(() => {
    const rank: Record<WordleEval, number> = {
      absent: 1,
      present: 2,
      correct: 3,
    };
    const map = new Map<string, WordleEval>();
    for (const row of wd?.myRows ?? []) {
      for (let i = 0; i < 5; i++) {
        const ch = row.word[i];
        const ev = row.eval[i];
        const prev = map.get(ch);
        if (!prev || rank[ev] > rank[prev]) {
          map.set(ch, ev);
        }
      }
    }
    return map;
  }, [wd?.myRows]);

  if (!wd) return null;

  const activeRowIndex = wd.myRows.length;
  const winners = room.players.filter((p) => wd.winnerIds.includes(p.playerId));
  const didIWin = wd.winnerIds.includes(playerId);

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="wordle"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      stage={
        <div className="arena-scroll [&>section:first-of-type]:hidden flex h-full w-full items-center justify-center overflow-y-auto">
      {/* Top Status Header */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0]/25 p-1">
              <WordleGridIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Wordle
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Streak: {winStreak}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                setColorblind((prev) => !prev);
              }}
              aria-pressed={colorblind}
              className={`nb-btn-sm rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] ${
                colorblind
                  ? "bg-[#0EA5E9] text-white"
                  : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
              }`}
            >
              {colorblind ? "Colorblind: ON" : "High Contrast"}
            </button>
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
        gameId="wordle"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Main 6x5 Wordle Board & QWERTY Keyboard */}
        <section
          aria-label="Wordle 6 by 5 board"
          className={`nb-card-lg animate-kagaz-in flex flex-col items-center rounded-3xl p-5 sm:p-6 ${
            wd.opponents.length > 0 ? "lg:col-span-8" : "lg:col-span-12"
          }`}
        >
          {/* Hint & Toast Bar */}
          <div className="mb-4 flex w-full max-w-md flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={wd.hintUsed || myFinished}
              onClick={() => {
                playSound("ding");
                onUseHint();
              }}
              className="nb-btn-sm rounded-xl bg-[#FFD166] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              {wd.hintReveal
                ? `Hint: Slot #${wd.hintReveal.index + 1} = "${wd.hintReveal.letter}"`
                : "1-Letter Hint"}
            </button>

            {statusNotice && (
              <span
                role="alert"
                className="animate-kagaz-modal rounded-lg border-2 border-[#1E1E24] bg-[#FF6B6B] px-3 py-1 text-xs font-extrabold text-[#1E1E24]"
              >
                {statusNotice}
              </span>
            )}
          </div>

          {/* 6x5 Tiles */}
          <div className="space-y-2" role="grid" aria-label="Wordle guesses grid">
            {Array.from({ length: 6 }, (_, rIdx) => {
              const submitted = wd.myRows[rIdx];
              const isCurrent = rIdx === activeRowIndex && !myFinished;
              const rowClass =
                isCurrent && shakeActive ? "animate-wordle-shake" : "";

              return (
                <div key={rIdx} className={`grid grid-cols-5 gap-2 ${rowClass}`}>
                  {Array.from({ length: 5 }, (__, cIdx) => {
                    const ch = submitted
                      ? submitted.word[cIdx]
                      : isCurrent
                        ? (currentGuess[cIdx] ?? "")
                        : "";
                    const evalState = submitted ? submitted.eval[cIdx] : null;
                    const hintGhost =
                      !submitted &&
                      isCurrent &&
                      !ch &&
                      wd.hintReveal?.index === cIdx
                        ? wd.hintReveal.letter
                        : null;

                    return (
                      <div
                        key={cIdx}
                        style={
                          submitted
                            ? { animationDelay: `${cIdx * 85}ms` }
                            : undefined
                        }
                        className={`font-display flex h-[var(--wordle-tile)] w-[var(--wordle-tile)] items-center justify-center rounded-xl border-[2.5px] text-[clamp(1rem,4.2vw,1.5rem)] font-bold shadow-[3px_3px_0px_var(--shadow-color)] ${getTileClasses(
                          evalState,
                          colorblind,
                        )} ${submitted ? "animate-wordle-flip" : ""} ${
                          isCurrent && ch ? "animate-bingo-pop" : ""
                        }`}
                      >
                        {ch || (
                          <span className="text-base opacity-35">
                            {hintGhost ?? ""}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Clickable On-Screen QWERTY Keyboard */}
          <div
            aria-label="On-screen keyboard"
            className="mt-6 w-full max-w-lg space-y-1.5"
          >
            {KEYBOARD_ROWS.map((rowKeys, idx) => (
              <div key={idx} className="flex justify-center gap-1 sm:gap-1.5">
                {rowKeys.map((k) => {
                  const wide = k === "ENTER" || k === "BACK";
                  const status = wide ? undefined : keyStatusMap.get(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKeyPress(k)}
                      disabled={myFinished}
                      aria-label={k === "BACK" ? "Backspace" : k}
                      className={`nb-tile font-display flex h-[var(--wordle-key)] items-center justify-center rounded-lg border-2 border-[#1E1E24] text-xs font-bold shadow-[2px_2px_0px_#1E1E24] sm:text-sm ${
                        wide ? "px-2.5 text-[11px] sm:px-3.5" : "min-w-8 flex-1 text-sm sm:text-base"
                      } ${getKeyClasses(status, colorblind)}`}
                    >
                      {k === "BACK" ? "DEL" : k}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        {/* Opponent Race Mini-Grid Silhouettes (Letters Hidden) */}
        {wd.opponents.length > 0 && (
          <aside className="space-y-4 lg:col-span-4">
            <section
              aria-label="Opponent race progress"
              className="nb-card animate-kagaz-in rounded-3xl p-5"
            >
              <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                Live Race Board
              </h2>
              <p className="mt-0.5 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                Same secret word. Letters hidden until finish.
              </p>

              <div className="mt-4 space-y-4">
                {wd.opponents.map((opp) => (
                  <div
                    key={opp.playerId}
                    className="nb-panel rounded-2xl p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {opp.isBot && room.bot ? (
                          <BotFaceIcon
                            difficulty={room.bot.difficulty}
                            className="h-6 w-6 shrink-0"
                          />
                        ) : (
                          <PlayerAvatarBadge
                            seed={opp.playerId}
                            avatarId={opp.avatarId}
                            avatarColor={opp.avatarColor}
                            className="h-6 w-6 shrink-0"
                          />
                        )}
                        <span className="truncate text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                          {opp.displayName}
                        </span>
                      </div>
                      <span
                        className={`rounded-md border border-[#1E1E24] px-2 py-0.5 text-[10px] font-extrabold text-[#1E1E24] ${
                          opp.solved
                            ? "bg-[#06D6A0]"
                            : opp.finished
                              ? "bg-[#FF6B6B]"
                              : "bg-[#FFD166]"
                        }`}
                      >
                        {opp.solved
                          ? `Solved ${opp.rowEvals.length}/6`
                          : opp.finished
                            ? "Out of Tries"
                            : `${opp.rowEvals.length}/6`}
                      </span>
                    </div>

                    {/* 6x5 Block Silhouette */}
                    <div
                      aria-label={`${opp.displayName} miniature block grid`}
                      className="mx-auto grid w-fit grid-rows-6 gap-1"
                    >
                      {Array.from({ length: 6 }, (_, r) => {
                        const evalRow = opp.rowEvals[r];
                        return (
                          <div key={r} className="grid grid-cols-5 gap-1">
                            {Array.from({ length: 5 }, (__, c) => {
                              const ev = evalRow?.[c] ?? null;
                              return (
                                <span
                                  key={c}
                                  className={`h-4 w-4 rounded border border-[#1E1E24] ${
                                    ev === "correct"
                                      ? colorblind
                                        ? "bg-[#0EA5E9]"
                                        : "bg-[#06D6A0]"
                                      : ev === "present"
                                        ? colorblind
                                          ? "bg-[#F97316]"
                                          : "bg-[#FFD166]"
                                        : ev === "absent"
                                          ? "bg-[#64748B]"
                                          : "bg-[#FAF8F5] dark:bg-[#11131B]"
                                  }`}
                                />
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        )}
      </div>

      {/* Finished Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Wordle Match Result"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]/60 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>

            {wd.revealedSecret && (
              <div className="mt-4 inline-flex gap-1.5">
                {wd.revealedSecret.split("").map((ch, idx) => (
                  <span
                    key={idx}
                    className="font-display flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0] text-lg font-bold text-[#1E1E24]"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            )}

            <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {didIWin
                ? `Cracked in ${wd.myRows.length}/6!`
                : winners.length > 0
                  ? `${winners[0].displayName} Solved It First!`
                  : "Better Luck Next Word!"}
            </h2>
            <p className="mt-1.5 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              Current Wordle Streak: {winStreak}
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onPlayAgain();
                }}
                className="nb-btn flex-1 rounded-xl bg-[#FFD166] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
              >
                New Word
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
