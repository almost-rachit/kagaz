"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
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
  CheckDoodleIcon,
  CrossDoodleIcon,
  NpatQuadrantIllustration,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type {
  NpatAnswers,
  NpatCategory,
  NpatTimestamps,
  RoomSnapshot,
} from "@/types/kagaz";

interface NpatGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onStopLetter: (letter?: string) => void;
  onUpdateAnswers: (answers: NpatAnswers, timestamps: NpatTimestamps) => void;
  onFinishEarly: (
    latestAnswers?: NpatAnswers,
    latestTimestamps?: NpatTimestamps,
  ) => void;
  onToggleApproval: (targetPlayerId: string, category: NpatCategory) => void;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const CATEGORIES: readonly {
  key: NpatCategory;
  label: string;
  badgeColor: string;
}[] = [
  { key: "name", label: "Name", badgeColor: "bg-[#FFD166]" },
  { key: "place", label: "Place", badgeColor: "bg-[#FF6B6B]" },
  { key: "animal", label: "Animal", badgeColor: "bg-[#06D6A0]" },
  { key: "thing", label: "Thing", badgeColor: "bg-[#118AB2] text-white" },
] as const;

const EMPTY_ANSWERS: NpatAnswers = {
  name: "",
  place: "",
  animal: "",
  thing: "",
};

const EMPTY_TIMESTAMPS: NpatTimestamps = {
  name: null,
  place: null,
  animal: null,
  thing: null,
};

function formatSecBadge(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "--";
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Interactive Name, Place, Animal, Thing Arena with per-word timers,
 * Enter-key input navigation, and first-to-write duplicate tie-breaker.
 */
export function NpatGameArena({
  room,
  playerId,
  onStopLetter,
  onUpdateAnswers,
  onFinishEarly,
  onToggleApproval,
  onNextRound,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: NpatGameArenaProps) {
  const npat = room.npat;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isLetterPhase = room.status === "npat_letter";
  const isWritingPhase = room.status === "npat_writing";
  const isScoringPhase = room.status === "npat_scoring";
  const isFinished = room.status === "npat_finished";

  const [rulesOpen, setRulesOpen] = useState(false);

  const remainingLetters = useMemo(() => {
    const used = new Set(npat?.usedLetters ?? []);
    return ALPHABET.filter((ch) => !used.has(ch));
  }, [npat?.usedLetters]);

  const [spinnerIdx, setSpinnerIdx] = useState(0);
  useEffect(() => {
    if (!isLetterPhase || remainingLetters.length === 0) return;
    const interval = window.setInterval(() => {
      setSpinnerIdx((prev) => (prev + 1) % remainingLetters.length);
    }, 65);
    return () => window.clearInterval(interval);
  }, [isLetterPhase, remainingLetters.length]);

  const activeRouletteLetter =
    remainingLetters[spinnerIdx % Math.max(1, remainingLetters.length)] ?? "A";

  const [draftAnswers, setDraftAnswers] = useState<NpatAnswers>(EMPTY_ANSWERS);
  const [draftTimestamps, setDraftTimestamps] =
    useState<NpatTimestamps>(EMPTY_TIMESTAMPS);
  const [focusedField, setFocusedField] = useState<NpatCategory | null>(null);
  const [liveElapsedMs, setLiveElapsedMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(45);

  const answersRef = useRef<NpatAnswers>(EMPTY_ANSWERS);
  const timestampsRef = useRef<NpatTimestamps>(EMPTY_TIMESTAMPS);
  const pauseTimersRef = useRef<Partial<Record<NpatCategory, number>>>({});
  const inputRefs = useRef<Partial<Record<NpatCategory, HTMLInputElement | null>>>({});
  const doneButtonRef = useRef<HTMLButtonElement | null>(null);

  const clearFieldPauseTimer = useCallback((field: NpatCategory) => {
    const handle = pauseTimersRef.current[field];
    if (handle !== undefined) {
      window.clearTimeout(handle);
      delete pauseTimersRef.current[field];
    }
  }, []);

  useEffect(() => {
    if (isLetterPhase) {
      queueMicrotask(() => {
        answersRef.current = { ...EMPTY_ANSWERS };
        timestampsRef.current = { ...EMPTY_TIMESTAMPS };
        setDraftAnswers({ ...EMPTY_ANSWERS });
        setDraftTimestamps({ ...EMPTY_TIMESTAMPS });
        setFocusedField(null);
        setLiveElapsedMs(0);
      });
    }
  }, [isLetterPhase, npat?.round]);

  useEffect(() => {
    const timers = pauseTimersRef.current;
    return () => {
      for (const key of Object.keys(timers) as NpatCategory[]) {
        const handle = timers[key];
        if (handle !== undefined) window.clearTimeout(handle);
      }
    };
  }, []);

  // Compute server-synchronized elapsed ms since round writing started
  const writingStartedAt = npat?.writingStartedAt ?? null;
  const npatServerNow = npat?.serverNow ?? null;
  const getCurrentElapsedMs = useCallback((): number => {
    if (!writingStartedAt || npatServerNow === null) return 0;
    const skewMs = npatServerNow - Date.now();
    const approxServerNow = Date.now() + skewMs;
    return Math.max(100, Math.round(approxServerNow - writingStartedAt));
  }, [writingStartedAt, npatServerNow]);

  useEffect(() => {
    if (!isWritingPhase || !npat?.writingEndsAt) return;
    const skewMs = npat.serverNow - Date.now();
    const updateClock = () => {
      const approxServerNow = Date.now() + skewMs;
      const msLeft = Math.max(
        0,
        (npat.writingEndsAt ?? approxServerNow) - approxServerNow,
      );
      setSecondsLeft(Math.ceil(msLeft / 1000));
      if (npat.writingStartedAt) {
        setLiveElapsedMs(Math.max(0, approxServerNow - npat.writingStartedAt));
      }
    };
    updateClock();
    const interval = window.setInterval(updateClock, 100);
    return () => window.clearInterval(interval);
  }, [isWritingPhase, npat?.writingEndsAt, npat?.writingStartedAt, npat?.serverNow]);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  const stampFieldIfReady = useCallback(
    (field: NpatCategory, withSound = true) => {
      clearFieldPauseTimer(field);
      const currentVal = answersRef.current[field].trim();
      if (!currentVal) {
        if (timestampsRef.current[field] !== null) {
          const cleared = { ...timestampsRef.current, [field]: null };
          timestampsRef.current = cleared;
          setDraftTimestamps(cleared);
          onUpdateAnswers(answersRef.current, cleared);
        }
        return;
      }
      if (timestampsRef.current[field] !== null) return;
      const stamped = {
        ...timestampsRef.current,
        [field]: getCurrentElapsedMs(),
      };
      timestampsRef.current = stamped;
      setDraftTimestamps(stamped);
      onUpdateAnswers(answersRef.current, stamped);
      if (withSound) {
        playSound("stamp");
      }
    },
    [clearFieldPauseTimer, getCurrentElapsedMs, onUpdateAnswers],
  );

  const handleFieldChange = (field: NpatCategory, value: string) => {
    const nextAnswers = { ...answersRef.current, [field]: value };
    answersRef.current = nextAnswers;
    setDraftAnswers(nextAnswers);

    // Clear existing lock when text is edited so timestamp stamps when finished
    const nextTimestamps = { ...timestampsRef.current, [field]: null };
    timestampsRef.current = nextTimestamps;
    setDraftTimestamps(nextTimestamps);

    onUpdateAnswers(nextAnswers, nextTimestamps);

    clearFieldPauseTimer(field);
    if (value.trim().length > 0) {
      pauseTimersRef.current[field] = window.setTimeout(() => {
        stampFieldIfReady(field, true);
      }, 750);
    }
  };

  const handleInputKeyDown = (
    catIdx: number,
    field: NpatCategory,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    stampFieldIfReady(field, true);

    const nextCat = CATEGORIES[catIdx + 1]?.key;
    if (nextCat) {
      inputRefs.current[nextCat]?.focus();
    } else {
      doneButtonRef.current?.focus();
    }
  };

  const stopperPlayer =
    room.players.find((p) => p.playerId === npat?.stopperPlayerId) ?? null;
  const isStopper = npat?.stopperPlayerId === playerId;
  const chosenLetter = npat?.currentLetter ?? "?";

  const sortedStandings = useMemo(
    () =>
      [...room.players].sort(
        (a, b) => (b.npatScore ?? 0) - (a.npatScore ?? 0),
      ),
    [room.players],
  );

  const winners = room.players.filter((p) =>
    npat?.winnerIds.includes(p.playerId),
  );
  const didIWin = Boolean(npat?.winnerIds.includes(playerId));

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="npat"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      stage={
        <div className="arena-scroll safe-bottom [&>section:first-of-type]:hidden flex h-full w-full flex-col items-stretch justify-start overflow-y-auto">
      {/* Top Match Status Header */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FFD166]/35 p-1">
              <NpatQuadrantIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Name, Place, Animal, Thing
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Round {npat?.round ?? 1} / {npat?.maxRounds ?? 5}
                </span>
                {npat?.currentLetter && !isLetterPhase && (
                  <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FF6B6B] px-2.5 py-0.5 font-display text-xs font-bold text-[#1E1E24]">
                    Letter: {npat.currentLetter}
                  </span>
                )}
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
        gameId="npat"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Scoreboard Strip */}
      <section
        aria-label="Cumulative NPAT scoreboard"
        className="flex flex-wrap items-center gap-2.5"
      >
        {sortedStandings.map((player) => {
          const isMe = player.playerId === playerId;
          const isRoundStopper =
            isLetterPhase && player.playerId === npat?.stopperPlayerId;
          return (
            <div
              key={player.playerId}
              className={`nb-panel flex items-center gap-2.5 rounded-xl px-3.5 py-2 ${
                isRoundStopper ? "bg-[#FFD166] text-[#1E1E24]" : ""
              }`}
            >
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
              <span
                className={`text-xs font-extrabold ${
                  isRoundStopper
                    ? "text-[#1E1E24]"
                    : "text-[#1E1E24] dark:text-[#F8F9FA]"
                }`}
              >
                {player.displayName}
                {isMe ? " (You)" : ""}
              </span>
              {isRoundStopper && (
                <span className="rounded-md border border-[#1E1E24] bg-[#118AB2] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  Stopper
                </span>
              )}
              <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-2 py-0.5 font-display text-xs font-bold text-[#1E1E24]">
                {player.npatScore ?? 0} pts
              </span>
            </div>
          );
        })}
      </section>

      {/* ================= PHASE 1: LETTER SELECTION (ROULETTE) ================= */}
      {isLetterPhase && (
        <section
          aria-label="Letter selection phase"
          className="nb-card-lg animate-kagaz-in mx-auto max-w-2xl rounded-3xl p-6 text-center sm:p-8"
        >
          <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-3 py-1 text-xs font-extrabold tracking-wide text-white uppercase">
            Letter Selection Phase · Round {npat?.round ?? 1}
          </span>
          <h2 className="font-display mt-3 text-2xl font-bold text-[#1E1E24] sm:text-3xl dark:text-[#F8F9FA]">
            {isStopper
              ? "You are the Stopper! Hit STOP! to lock the letter."
              : `${stopperPlayer?.displayName ?? "Stopper"} is spinning the alphabet...`}
          </h2>

          {/* Rapid Cycling A-Z Roulette Display */}
          <div className="mx-auto mt-6 flex h-36 w-36 items-center justify-center rounded-3xl border-[3px] border-[#1E1E24] bg-[#FFD166] shadow-[6px_6px_0px_#1E1E24]">
            <span
              aria-live="off"
              className="font-display text-7xl font-bold text-[#1E1E24]"
            >
              {activeRouletteLetter}
            </span>
          </div>

          <div className="mt-7">
            {isStopper ? (
              <button
                type="button"
                onClick={() => {
                  playSound("ding");
                  onStopLetter(activeRouletteLetter);
                }}
                className="nb-btn font-display inline-flex min-w-48 items-center justify-center rounded-2xl bg-[#FF6B6B] px-9 py-4 text-xl font-bold tracking-wide text-[#1E1E24]"
              >
                STOP!
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24]">
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#FF6B6B]" />
                <span>
                  Waiting for {stopperPlayer?.displayName ?? "Stopper"}...
                </span>
              </div>
            )}
          </div>

          {/* Alphabet Tracker */}
          <div className="mt-8 border-t-[2.5px] border-[#1E1E24] pt-4 dark:border-[#F8F9FA]/25">
            <p className="mb-2.5 text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
              Available Pool ({remainingLetters.length}/26)
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {ALPHABET.map((ch) => {
                const used = npat?.usedLetters.includes(ch);
                return (
                  <span
                    key={ch}
                    className={`font-display inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#1E1E24] text-xs font-bold ${
                      used
                        ? "border-dashed bg-[#FAF8F5] text-[#9A9AA6] line-through"
                        : ch === activeRouletteLetter
                          ? "bg-[#FFD166] text-[#1E1E24]"
                          : "bg-white text-[#1E1E24]"
                    }`}
                  >
                    {ch}
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================= PHASE 2: WRITING PHASE WITH PER-WORD TIMERS ================= */}
      {isWritingPhase && (
        <section
          aria-label="Writing phase"
          className="nb-card-lg animate-kagaz-in mx-auto max-w-3xl rounded-3xl p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-[2.5px] border-[#1E1E24] pb-4 dark:border-[#F8F9FA]/25">
            <div className="flex items-center gap-3.5">
              <div className="font-display flex h-16 w-16 items-center justify-center rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#FFD166] text-4xl font-bold text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24]">
                {chosenLetter}
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                  First-to-Write Wins Duplicates
                </p>
                <p className="font-display text-2xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  Letter &ldquo;{chosenLetter}&rdquo;
                </p>
              </div>
            </div>

            {/* Countdown Timer Pill */}
            <div
              className={`font-display flex items-center gap-2 rounded-2xl border-[2.5px] border-[#1E1E24] px-4 py-2 text-2xl font-bold tabular-nums shadow-[3px_3px_0px_#1E1E24] ${
                secondsLeft <= 5
                  ? "bg-[#FF6B6B] text-[#1E1E24]"
                  : "bg-[#06D6A0] text-[#1E1E24]"
              }`}
            >
              <span>{secondsLeft}s</span>
            </div>
          </div>

          {npat?.graceTriggeredBy && (
            <div
              role="status"
              className="mt-4 rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24]"
            >
              {npat.graceTriggeredBy} clicked Done! 5-second grace period ending
              for everyone...
            </div>
          )}

          {/* Four Category Inputs with Individual Live / Stamped Timers */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {CATEGORIES.map((cat, idx) => {
              const stampedMs = draftTimestamps[cat.key];
              const isFieldFocused = focusedField === cat.key;
              const hasValue = draftAnswers[cat.key].trim().length > 0;
              const isLocked = stampedMs !== null && hasValue;

              return (
                <div key={cat.key}>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`npat-input-${cat.key}`}
                      className={`inline-block rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-xs font-extrabold uppercase ${cat.badgeColor}`}
                    >
                      {cat.label}
                    </label>

                    {/* Live / Stamped Word Mini-Timer Pill */}
                    <span
                      data-testid={`npat-timer-${cat.key}`}
                      className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#1E1E24] px-2 py-0.5 font-display text-[11px] font-bold tabular-nums ${
                        isLocked
                          ? "bg-[#06D6A0] text-[#1E1E24]"
                          : isFieldFocused || hasValue
                            ? "bg-[#FFD166] text-[#1E1E24]"
                            : "bg-[#FAF8F5] text-[#6B7280] dark:bg-[#171A26] dark:text-[#94A3B8]"
                      }`}
                    >
                      {isLocked ? (
                        <>
                          <CheckDoodleIcon className="h-3 w-3" />
                          <span>{formatSecBadge(stampedMs)}</span>
                        </>
                      ) : isFieldFocused || hasValue ? (
                        <span>{(liveElapsedMs / 1000).toFixed(1)}s</span>
                      ) : (
                        <span>0.0s</span>
                      )}
                    </span>
                  </div>

                  <input
                    ref={(el) => {
                      inputRefs.current[cat.key] = el;
                    }}
                    id={`npat-input-${cat.key}`}
                    type="text"
                    maxLength={40}
                    value={draftAnswers[cat.key]}
                    onFocus={() => setFocusedField(cat.key)}
                    onBlur={() => {
                      setFocusedField((prev) =>
                        prev === cat.key ? null : prev,
                      );
                      stampFieldIfReady(cat.key, true);
                    }}
                    onKeyDown={(e) => handleInputKeyDown(idx, cat.key, e)}
                    onChange={(e) => handleFieldChange(cat.key, e.target.value)}
                    disabled={Boolean(me?.npatDone)}
                    placeholder={`${cat.label} starting with ${chosenLetter}...`}
                    className="nb-input mt-2 w-full rounded-xl px-4 py-2.5 text-base font-bold placeholder:text-[#8A8A96] disabled:opacity-60"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-[2.5px] border-[#1E1E24] pt-4 dark:border-[#F8F9FA]/25">
            <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              Press <strong>Enter</strong> to stamp time and jump to the next
              field. Done! starts a 5s grace countdown.
            </p>
            <button
              ref={doneButtonRef}
              type="button"
              onClick={() => {
                // Stamp any still-unmarked filled inputs right at finish time
                const finalTimestamps = { ...timestampsRef.current };
                const fallbackNow = getCurrentElapsedMs();
                for (const c of CATEGORIES) {
                  clearFieldPauseTimer(c.key);
                  if (
                    answersRef.current[c.key].trim().length > 0 &&
                    finalTimestamps[c.key] === null
                  ) {
                    finalTimestamps[c.key] = fallbackNow;
                  }
                }
                timestampsRef.current = finalTimestamps;
                setDraftTimestamps(finalTimestamps);
                playSound("stamp");
                onFinishEarly(answersRef.current, finalTimestamps);
              }}
              disabled={Boolean(me?.npatDone)}
              className={`nb-btn inline-flex items-center gap-1.5 rounded-xl px-6 py-3 text-sm font-extrabold text-[#1E1E24] ${
                me?.npatDone ? "bg-[#06D6A0]" : "bg-[#FF6B6B]"
              }`}
            >
              {me?.npatDone && <CheckDoodleIcon className="h-4 w-4" />}
              <span>{me?.npatDone ? "Done (Grace Active)" : "Done!"}</span>
            </button>
          </div>
        </section>
      )}

      {/* ================= PHASE 3: SIDE-BY-SIDE TIE-BREAKER REVEAL ================= */}
      {isScoringPhase && npat && (
        <section
          aria-label="Scoring and peer verification phase"
          className="nb-card-lg animate-kagaz-in rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[2.5px] border-[#1E1E24] pb-4 dark:border-[#F8F9FA]/25">
            <div>
              <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
                First-to-Write Reveal: Letter &ldquo;{chosenLetter}&rdquo;
              </span>
              <h2 className="font-display mt-1.5 text-xl font-bold text-[#1E1E24] sm:text-2xl dark:text-[#F8F9FA]">
                +10 unique or faster duplicate · 0 slow or invalid
              </h2>
            </div>

            {me?.isHost ? (
              <button
                type="button"
                onClick={() => {
                  playSound("ding");
                  onNextRound();
                }}
                className="nb-btn rounded-xl bg-[#06D6A0] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                {npat.round >= npat.maxRounds
                  ? "Declare Winner ->"
                  : `Next Round (${npat.round + 1}/${npat.maxRounds}) ->`}
              </button>
            ) : (
              <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-1.5 text-xs font-extrabold text-[#4A4A55] dark:bg-[#171A26] dark:text-[#B8C0D4]">
                Host will advance after verification...
              </span>
            )}
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[2.5px] border-[#1E1E24] text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:border-[#F8F9FA]/25 dark:text-[#B8C0D4]">
                  <th className="py-2.5 pr-3">Category</th>
                  {npat.scoringEntries.map((entry) => (
                    <th key={entry.playerId} className="px-3 py-2.5">
                      {entry.displayName}
                      {entry.playerId === playerId ? " (You)" : ""} ·{" "}
                      <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-1.5 py-0.5 text-[#1E1E24]">
                        +{entry.roundTotal}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#1E1E24]/15 dark:divide-[#F8F9FA]/15">
                {CATEGORIES.map((cat) => (
                  <tr key={cat.key}>
                    <td className="py-3 pr-3 font-display text-sm font-bold text-[#1E1E24] uppercase dark:text-[#F8F9FA]">
                      {cat.label}
                    </td>
                    {npat.scoringEntries.map((entry) => {
                      const rawWord = entry.answers[cat.key].trim();
                      const tsMs = entry.timestamps?.[cat.key];
                      const timeStr = formatSecBadge(tsMs);
                      const approved = entry.approvals[cat.key];
                      const pts = entry.points[cat.key];
                      const status = entry.clashStatus?.[cat.key] ?? "invalid";
                      const canPeerToggle =
                        entry.playerId !== playerId && rawWord.length > 0;

                      const cardTone =
                        status === "faster"
                          ? "bg-[#D1FAE5] dark:bg-[#17332C]"
                          : status === "too_slow"
                            ? "bg-[#FFE4E6] dark:bg-[#3A2229]"
                            : "bg-[#FAF8F5] dark:bg-[#161925]";

                      return (
                        <td key={entry.playerId} className="px-3 py-3">
                          <div
                            className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] px-3 py-2.5 dark:border-[#F8F9FA]/25 ${cardTone}`}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p
                                  className={`truncate text-sm font-extrabold ${
                                    rawWord
                                      ? approved
                                        ? "text-[#1E1E24] dark:text-[#F8F9FA]"
                                        : "text-[#8A8A96] line-through"
                                      : "italic text-[#8A8A96]"
                                  }`}
                                >
                                  {rawWord || "(blank)"}
                                </p>
                                {rawWord && (
                                  <span className="rounded-md border border-[#1E1E24] bg-white px-1.5 py-0.5 font-display text-[10px] font-bold text-[#1E1E24]">
                                    {timeStr}
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                                {status === "faster" ? (
                                  <span className="rounded-md border border-[#1E1E24] bg-[#06D6A0] px-1.5 py-0.5 text-[#1E1E24]">
                                    FASTER! +10
                                  </span>
                                ) : status === "too_slow" ? (
                                  <span className="rounded-md border border-[#1E1E24] bg-[#FF6B6B] px-1.5 py-0.5 text-[#1E1E24]">
                                    TOO SLOW ({timeStr})
                                  </span>
                                ) : pts === 10 ? (
                                  <span className="text-[#059669] dark:text-[#34D399]">
                                    +10 pts (Unique)
                                  </span>
                                ) : (
                                  <span className="text-[#6B7280] dark:text-[#94A3B8]">
                                    0 pts
                                  </span>
                                )}
                              </div>
                            </div>

                            {canPeerToggle && (
                              <button
                                type="button"
                                onClick={() => {
                                  playSound("penClick");
                                  onToggleApproval(entry.playerId, cat.key);
                                }}
                                aria-pressed={approved}
                                className={`nb-btn-sm inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24] ${
                                  approved ? "bg-[#06D6A0]" : "bg-[#FF6B6B]"
                                }`}
                              >
                                {approved ? (
                                  <>
                                    <CheckDoodleIcon className="h-3 w-3" />
                                    <span>Valid</span>
                                  </>
                                ) : (
                                  <>
                                    <CrossDoodleIcon className="h-3 w-3" />
                                    <span>Rejected</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================= FINAL 5-ROUND WINNER MODAL ================= */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Name Place Animal Thing Final Winner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E24]/45 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal relative z-10 w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>

            <p className="mt-4 inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-3 py-0.5 text-xs font-extrabold text-white uppercase">
              5 Rounds Complete
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {winners.length > 1
                ? `Tie: ${winners.map((w) => w.displayName).join(" & ")}!`
                : didIWin
                  ? "You Won!"
                  : `${winners[0]?.displayName ?? "Winner"} Wins!`}
            </h2>

            <ul className="mt-5 space-y-2 text-left">
              {sortedStandings.map((player, idx) => {
                const isWinner = npat?.winnerIds.includes(player.playerId);
                return (
                  <li
                    key={player.playerId}
                    className={`flex items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 text-xs ${
                      isWinner ? "bg-[#06D6A0]" : "bg-[#FAF8F5]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-extrabold text-[#1E1E24]">
                      {isWinner && <TrophyDoodleIcon className="h-4 w-4" />}
                      <span>
                        #{idx + 1} · {player.displayName}
                      </span>
                    </span>
                    <span className="font-display text-sm font-bold text-[#1E1E24]">
                      {player.npatScore ?? 0} pts
                    </span>
                  </li>
                );
              })}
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
