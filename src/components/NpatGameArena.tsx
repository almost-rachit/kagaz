"use client";

import { useEffect, useMemo, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import {
  BackArrowIcon,
  BotFaceIcon,
  CheckDoodleIcon,
  CrossDoodleIcon,
  NpatQuadrantIllustration,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playPlayfulChime } from "@/hooks/useKagazPreferences";
import type {
  NpatAnswers,
  NpatCategory,
  RoomSnapshot,
} from "@/types/kagaz";

interface NpatGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onStopLetter: (letter?: string) => void;
  onUpdateAnswers: (answers: NpatAnswers) => void;
  onFinishEarly: (latestAnswers?: NpatAnswers) => void;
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

/**
 * Interactive Name, Place, Animal, Thing Arena in Neo-Brutalist tabletop style:
 * 1. Letter Selection Phase (A to Z roulette excluding prior letters + STOP!)
 * 2. Writing Phase (4 fields + 45s countdown + early Done! with 5s grace)
 * 3. Scoring & Verification Phase (side-by-side peer toggles, 10/5/0 scoring)
 * 4. 5-Round Final Standings & Victory Modal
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

  const [draftAnswers, setDraftAnswers] = useState<NpatAnswers>({
    name: "",
    place: "",
    animal: "",
    thing: "",
  });

  useEffect(() => {
    if (isLetterPhase) {
      queueMicrotask(() =>
        setDraftAnswers({ name: "", place: "", animal: "", thing: "" }),
      );
    }
  }, [isLetterPhase, npat?.round]);

  const [secondsLeft, setSecondsLeft] = useState(45);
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
    };
    updateClock();
    const interval = window.setInterval(updateClock, 200);
    return () => window.clearInterval(interval);
  }, [isWritingPhase, npat?.writingEndsAt, npat?.serverNow]);

  const stopperPlayer =
    room.players.find((p) => p.playerId === npat?.stopperPlayerId) ?? null;
  const isStopper = npat?.stopperPlayerId === playerId;
  const chosenLetter = npat?.currentLetter ?? "?";

  const handleFieldChange = (field: NpatCategory, value: string) => {
    const updated = { ...draftAnswers, [field]: value };
    setDraftAnswers(updated);
    onUpdateAnswers(updated);
  };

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
    <div className="space-y-6">
      {/* Top Match Status Header */}
      <section className="nb-card animate-kagaz-in rounded-2xl bg-white p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FFD166]/35 p-1">
              <NpatQuadrantIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24]">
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
            <button
              type="button"
              onClick={onBackToLobby}
              className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              <BackArrowIcon className="h-3.5 w-3.5" />
              <span>Back to Lobby</span>
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Leave
            </button>
          </div>
        </div>
      </section>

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
                isRoundStopper ? "bg-[#FFD166]" : "bg-white"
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
                  className="h-6 w-6 shrink-0"
                />
              )}
              <span className="text-xs font-extrabold text-[#1E1E24]">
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
          className="nb-card-lg animate-kagaz-in mx-auto max-w-2xl rounded-3xl bg-white p-6 text-center sm:p-8"
        >
          <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-3 py-1 text-xs font-extrabold tracking-wide text-white uppercase">
            Letter Selection Phase · Round {npat?.round ?? 1}
          </span>
          <h2 className="font-display mt-3 text-2xl font-bold text-[#1E1E24] sm:text-3xl">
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
                  playPlayfulChime("ding");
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
          <div className="mt-8 border-t-[2.5px] border-[#1E1E24] pt-4">
            <p className="mb-2.5 text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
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

      {/* ================= PHASE 2: WRITING PHASE (45s / 5s GRACE) ================= */}
      {isWritingPhase && (
        <section
          aria-label="Writing phase"
          className="nb-card-lg animate-kagaz-in mx-auto max-w-3xl rounded-3xl bg-white p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-[2.5px] border-[#1E1E24] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="font-display flex h-16 w-16 items-center justify-center rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#FFD166] text-4xl font-bold text-[#1E1E24] shadow-[3px_3px_0px_#1E1E24]">
                {chosenLetter}
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
                  Start Every Word With
                </p>
                <p className="font-display text-2xl font-bold text-[#1E1E24]">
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

          {/* Four Category Inputs */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {CATEGORIES.map((cat) => (
              <div key={cat.key}>
                <label
                  htmlFor={`npat-input-${cat.key}`}
                  className={`inline-block rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-xs font-extrabold uppercase ${cat.badgeColor}`}
                >
                  {cat.label}
                </label>
                <input
                  id={`npat-input-${cat.key}`}
                  type="text"
                  maxLength={40}
                  value={draftAnswers[cat.key]}
                  onChange={(e) => handleFieldChange(cat.key, e.target.value)}
                  disabled={Boolean(me?.npatDone)}
                  placeholder={`${cat.label} starting with ${chosenLetter}...`}
                  className="nb-input mt-2 w-full rounded-xl px-4 py-2.5 text-base font-bold placeholder:text-[#8A8A96] disabled:opacity-60"
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-[2.5px] border-[#1E1E24] pt-4">
            <p className="text-xs font-bold text-[#4A4A55]">
              Clicking <strong>Done!</strong> gives other players a 5-second
              grace countdown.
            </p>
            <button
              type="button"
              onClick={() => {
                playPlayfulChime("ding");
                onFinishEarly(draftAnswers);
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

      {/* ================= PHASE 3: SIDE-BY-SIDE SCORING & VERIFICATION ================= */}
      {isScoringPhase && npat && (
        <section
          aria-label="Scoring and peer verification phase"
          className="nb-card-lg animate-kagaz-in rounded-3xl bg-white p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-[2.5px] border-[#1E1E24] pb-4">
            <div>
              <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
                Scoring & Peer Verification: Letter &ldquo;{chosenLetter}&rdquo;
              </span>
              <h2 className="font-display mt-1.5 text-xl font-bold text-[#1E1E24] sm:text-2xl">
                Review answers side-by-side (10 unique, 5 duplicate, 0 invalid)
              </h2>
            </div>

            {me?.isHost ? (
              <button
                type="button"
                onClick={() => {
                  playPlayfulChime("ding");
                  onNextRound();
                }}
                className="nb-btn rounded-xl bg-[#06D6A0] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                {npat.round >= npat.maxRounds
                  ? "Declare Winner ->"
                  : `Next Round (${npat.round + 1}/${npat.maxRounds}) ->`}
              </button>
            ) : (
              <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-1.5 text-xs font-extrabold text-[#4A4A55]">
                Host will advance after verification...
              </span>
            )}
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-[2.5px] border-[#1E1E24] text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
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
              <tbody className="divide-y-2 divide-[#1E1E24]/15">
                {CATEGORIES.map((cat) => (
                  <tr key={cat.key}>
                    <td className="py-3 pr-3 font-display text-sm font-bold uppercase text-[#1E1E24]">
                      {cat.label}
                    </td>
                    {npat.scoringEntries.map((entry) => {
                      const rawWord = entry.answers[cat.key].trim();
                      const approved = entry.approvals[cat.key];
                      const pts = entry.points[cat.key];
                      const canPeerToggle =
                        entry.playerId !== playerId && rawWord.length > 0;

                      return (
                        <td key={entry.playerId} className="px-3 py-3">
                          <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-2.5">
                            <div className="min-w-0">
                              <p
                                className={`truncate text-sm font-extrabold ${
                                  rawWord
                                    ? approved
                                      ? "text-[#1E1E24]"
                                      : "text-[#8A8A96] line-through"
                                    : "italic text-[#8A8A96]"
                                }`}
                              >
                                {rawWord || "(blank)"}
                              </p>
                              <p className="mt-0.5 text-[11px] font-extrabold">
                                {pts === 10 ? (
                                  <span className="text-[#059669]">
                                    +10 pts (Unique)
                                  </span>
                                ) : pts === 5 ? (
                                  <span className="text-[#D97706]">
                                    +5 pts (Shared)
                                  </span>
                                ) : (
                                  <span className="text-[#6B7280]">0 pts</span>
                                )}
                              </p>
                            </div>

                            {canPeerToggle && (
                              <button
                                type="button"
                                onClick={() => {
                                  playPlayfulChime("pop");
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
          <div className="nb-card-lg animate-kagaz-in relative z-10 w-full max-w-md rounded-3xl bg-white p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>

            <p className="mt-4 inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-3 py-0.5 text-xs font-extrabold text-white uppercase">
              5 Rounds Complete
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#1E1E24]">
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
                onClick={onPlayAgain}
                className="nb-btn flex-1 rounded-xl bg-[#FFD166] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn flex-1 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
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
