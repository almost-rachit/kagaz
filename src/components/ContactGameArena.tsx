"use client";

import { FormEvent, useEffect, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import { GameArenaShell } from "@/components/GameArenaShell";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  ContactIllustration,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface ContactGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSetWord: (word?: string, random?: boolean) => void;
  onSubmitClue: (clueText: string, targetWord: string) => void;
  onTriggerContact: (guessWord: string) => void;
  onWordmasterGuess: (guessWord: string) => void;
  onCrackSecret: (guessWord: string) => void;
  onSurrender: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

/**
 * Interactive Contact word-deduction party arena supporting Wordmaster setup,
 * prefix clues, 10-second CONTACT countdowns, Blocking stamps, and solo/2P Bot roles.
 */
export function ContactGameArena({
  room,
  playerId,
  onSetWord,
  onSubmitClue,
  onTriggerContact,
  onWordmasterGuess,
  onCrackSecret,
  onSurrender,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: ContactGameArenaProps) {
  const ct = room.contact;
  const me = room.players.find((p) => p.playerId === playerId);
  const isHost = Boolean(me?.isHost);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [secretInput, setSecretInput] = useState("");
  const [clueTargetInput, setClueTargetInput] = useState("");
  const [clueTextInput, setClueTextInput] = useState("");
  const [contactGuessInput, setContactGuessInput] = useState("");
  const [wmBlockInput, setWmBlockInput] = useState("");
  const [crackInput, setCrackInput] = useState("");
  const [countdownSample, setCountdownSample] = useState<{
    endAt: number;
    sec: number;
  } | null>(null);

  // Sync smooth 10-second CONTACT countdown against server timestamp
  useEffect(() => {
    if (!ct || ct.subPhase !== "countdown" || !ct.countdownEndsAt) {
      return;
    }
    const targetEndAt = ct.countdownEndsAt;
    const offset = ct.serverNow - Date.now();
    let lastWhole = -1;
    const tick = () => {
      const approxServerNow = Date.now() + offset;
      const ms = Math.max(0, targetEndAt - approxServerNow);
      const sec = Math.ceil(ms / 100) / 10;
      setCountdownSample({ endAt: targetEndAt, sec });
      const whole = Math.ceil(ms / 1000);
      if (whole !== lastWhole && whole > 0 && whole <= 5) {
        lastWhole = whole;
        playSound("bombTick");
      }
    };
    const initTimer = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 100);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(id);
    };
  }, [ct]);

  const countdownLeftSec =
    ct?.subPhase === "countdown" && ct.countdownEndsAt
      ? countdownSample?.endAt === ct.countdownEndsAt
        ? countdownSample.sec
        : 10
      : 0;

  // Play outcome sounds when a clue resolves or match finishes
  useEffect(() => {
    if (!ct?.lastOutcome) return;
    if (ct.lastOutcome.kind === "blocked") playSound("miss");
    else if (ct.lastOutcome.kind === "contact") playSound("ding");
    else if (ct.lastOutcome.kind === "crack") playSound("victoryChord");
  }, [ct?.lastOutcome]);

  useEffect(() => {
    if (room.status === "contact_finished") {
      playSound("victoryChord");
    }
  }, [room.status]);

  if (!ct) return null;

  const isFinished = room.status === "contact_finished";
  const isWordmaster = ct.wordmasterPlayerId === playerId;
  const wordmasterName =
    room.players.find((p) => p.playerId === ct.wordmasterPlayerId)
      ?.displayName ??
    (ct.wordmasterPlayerId === "contact_bot_wm" ? "Bot Wordmaster" : "Wordmaster");

  const prefix = ct.revealedPrefix;
  const displayTiles = Array.from({ length: ct.secretLength }, (_, idx) => {
    if (idx < prefix.length) return prefix[idx];
    if (ct.revealedSecret && idx < ct.revealedSecret.length) {
      return ct.revealedSecret[idx];
    }
    return "";
  });

  const handleSetSecret = (e: FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim()) return;
    playSound("penClick");
    onSetWord(secretInput.trim(), false);
    setSecretInput("");
  };

  const handleSubmitClue = (e: FormEvent) => {
    e.preventDefault();
    if (!clueTargetInput.trim() || !clueTextInput.trim()) return;
    playSound("penClick");
    onSubmitClue(clueTextInput.trim(), clueTargetInput.trim());
    setClueTargetInput("");
    setClueTextInput("");
  };

  const handleTriggerContact = (e: FormEvent) => {
    e.preventDefault();
    if (!contactGuessInput.trim()) return;
    playSound("stamp");
    onTriggerContact(contactGuessInput.trim());
    setContactGuessInput("");
  };

  const handleWordmasterBlock = (e: FormEvent) => {
    e.preventDefault();
    if (!wmBlockInput.trim()) return;
    playSound("penClick");
    onWordmasterGuess(wmBlockInput.trim());
    setWmBlockInput("");
  };

  const handleCrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!crackInput.trim()) return;
    playSound("penClick");
    onCrackSecret(crackInput.trim());
    setCrackInput("");
  };

  const canRespondContact =
    !isWordmaster &&
    ct.subPhase === "guessing" &&
    Boolean(ct.activeClue) &&
    ct.activeClue?.creatorPlayerId !== playerId;

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="contact"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      stage={
        <div className="arena-scroll safe-bottom [&>header:first-of-type]:hidden flex h-full w-full flex-col items-stretch justify-start overflow-y-auto">
      <header className="nb-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-1.5 shadow-[2px_2px_0px_#1E1E24]">
              <ContactIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#1E1E24] sm:text-2xl dark:text-[#F8F9FA]">
                  Contact
                </h2>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
                  Rounds {ct.roundsUsed}/{ct.maxRounds}
                </span>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]">
                  Wordmaster: {wordmasterName}
                </span>
              </div>
              <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                {isWordmaster
                  ? "You are the Wordmaster. Guess clues before the 10s Contact timer runs out!"
                  : `Sync clues starting with "${prefix || "?"}" to unlock each hidden letter!`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            {!isFinished && ct.subPhase !== "wordmaster_setup" && !isWordmaster && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onSurrender();
                }}
                className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
              >
                Surrender
              </button>
            )}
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
        gameId="contact"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Word Tiles Strip */}
      <section className="nb-card rounded-3xl bg-white p-5 dark:bg-[#1E2230]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
            Secret Word ({ct.secretLength > 0 ? `${ct.secretLength} Letters` : "Setup"})
          </span>
          {ct.subPhase === "countdown" && (
            <span className="animate-pulse rounded-xl border-2 border-[#1E1E24] bg-[#FF6B6B] px-3.5 py-1 font-display text-base font-bold text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]">
              COUNTDOWN: {countdownLeftSec.toFixed(1)}s
            </span>
          )}
        </div>

        {ct.secretLength > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {displayTiles.map((ch, idx) => {
              const isRevealed = idx < prefix.length;
              const isGhostPeek = !isRevealed && Boolean(ch);
              return (
                <div
                  key={idx}
                  className={`font-display flex h-12 w-11 items-center justify-center rounded-2xl border-[2.5px] border-[#1E1E24] text-2xl font-bold uppercase shadow-[3px_3px_0px_#1E1E24] sm:h-14 sm:w-13 ${
                    isRevealed
                      ? "bg-[#06D6A0] text-[#1E1E24]"
                      : isGhostPeek
                        ? "bg-[#FFF3C4] text-[#1E1E24]/80"
                        : "bg-[#FAF8F5] text-[#1E1E24]/40 dark:bg-[#14161F] dark:text-[#F8F9FA]/35"
                  }`}
                >
                  {ch || "_"}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-center text-sm font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            Waiting for Wordmaster to lock in the secret word...
          </p>
        )}

        {ct.lastOutcome && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1E1E24] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24] ${
              ct.lastOutcome.kind === "blocked"
                ? "bg-[#FF6B6B]"
                : ct.lastOutcome.kind === "contact" || ct.lastOutcome.kind === "crack"
                  ? "bg-[#06D6A0]"
                  : "bg-[#FFD166]"
            }`}
          >
            <span className="font-display text-sm">{ct.lastOutcome.title}</span>
            <span>{ct.lastOutcome.detail}</span>
          </div>
        )}
      </section>

      {/* Main Action Grid */}
      {!isFinished && ct.subPhase === "wordmaster_setup" && (
        <section className="nb-panel rounded-3xl p-5 sm:p-6">
          {isWordmaster ? (
            <form onSubmit={handleSetSecret} className="mx-auto max-w-lg space-y-4">
              <div className="text-center">
                <h3 className="font-display text-xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  Pick the Secret Word
                </h3>
                <p className="mt-1 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  Enter 4 to 14 letters (A to Z). Only the first letter is revealed!
                </p>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  placeholder="Enter secret word (e.g. SHARK)"
                  maxLength={14}
                  className="flex-1 rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-4 py-3 font-display text-base font-bold tracking-wide text-[#1E1E24] uppercase placeholder:normal-case placeholder:tracking-normal focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                />
                <button
                  type="submit"
                  className="nb-btn rounded-2xl bg-[#06D6A0] px-5 py-3 text-sm font-extrabold text-[#1E1E24]"
                >
                  Lock Word
                </button>
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    playSound("penClick");
                    onSetWord(undefined, true);
                  }}
                  className="nb-btn-sm rounded-xl bg-[#FFD166] px-4 py-2 text-xs font-extrabold text-[#1E1E24]"
                >
                  Random Word
                </button>
              </div>
            </form>
          ) : (
            <div className="py-8 text-center">
              <p className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                {wordmasterName} is picking the secret word...
              </p>
              <p className="mt-1 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                Get ready to invent clever prefix clues!
              </p>
            </div>
          )}
        </section>
      )}

      {!isFinished && ct.subPhase !== "wordmaster_setup" && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Active Clue & Interaction Column */}
          <div className="space-y-4 lg:col-span-7">
            {ct.activeClue ? (
              <section className="nb-card rounded-3xl border-[2.5px] border-[#1E1E24] bg-[#FFFDF7] p-5 dark:bg-[#1E2230]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    Active Clue by {ct.activeClue.creatorName}
                  </span>
                  <span className="rounded-lg border border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                    Starts with &ldquo;{prefix}&rdquo;
                  </span>
                </div>

                <blockquote className="font-display mt-3 rounded-2xl border-2 border-dashed border-[#1E1E24]/40 bg-[#FAF8F5] px-4 py-3 text-lg font-bold text-[#1E1E24] dark:border-[#F8F9FA]/30 dark:bg-[#14161F] dark:text-[#F8F9FA]">
                  &ldquo;{ct.activeClue.clueText}&rdquo;
                </blockquote>

                {ct.subPhase === "countdown" && (
                  <div className="mt-3 rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166]/45 p-3 text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                    <span>
                      {ct.activeClue.responderName} called CONTACT! Wordmaster has{" "}
                      {countdownLeftSec.toFixed(1)}s to block the clue word!
                    </span>
                  </div>
                )}

                {canRespondContact && (
                  <form onSubmit={handleTriggerContact} className="mt-4 space-y-2.5">
                    <label className="block text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                      Know what word matches &ldquo;{ct.activeClue.clueText}&rdquo;?
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <input
                        type="text"
                        value={contactGuessInput}
                        onChange={(e) => setContactGuessInput(e.target.value)}
                        placeholder={`Word starting with "${prefix}"...`}
                        className="flex-1 rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#1E1E24] uppercase placeholder:normal-case focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                      />
                      <button
                        type="submit"
                        className="nb-btn animate-pulse rounded-2xl bg-[#FF6B6B] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
                      >
                        CONTACT!
                      </button>
                    </div>
                  </form>
                )}

                {!canRespondContact && !isWordmaster && ct.subPhase === "guessing" && (
                  <p className="mt-4 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                    Waiting for a teammate to shout CONTACT! before the Wordmaster blocks it.
                  </p>
                )}

                {isWordmaster && (
                  <form onSubmit={handleWordmasterBlock} className="mt-4 space-y-2.5">
                    <label className="block text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                      Wordmaster Defend: Guess the clue word to BLOCK!
                    </label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <input
                        type="text"
                        value={wmBlockInput}
                        onChange={(e) => setWmBlockInput(e.target.value)}
                        placeholder={`Block guess starting with "${prefix}"...`}
                        className="flex-1 rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#1E1E24] uppercase placeholder:normal-case focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                      />
                      <button
                        type="submit"
                        className="nb-btn rounded-2xl bg-[#FFD166] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
                      >
                        Try Block
                      </button>
                    </div>
                  </form>
                )}
              </section>
            ) : (
              !isWordmaster && (
                <section className="nb-card rounded-3xl bg-white p-5 dark:bg-[#1E2230]">
                  <h3 className="font-display text-base font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                    Create a Clue Starting With &ldquo;{prefix}&rdquo;
                  </h3>
                  <form onSubmit={handleSubmitClue} className="mt-3 space-y-3">
                    <div>
                      <label className="block text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                        Your Hidden Clue Word (must start with &ldquo;{prefix}&rdquo;)
                      </label>
                      <input
                        type="text"
                        value={clueTargetInput}
                        onChange={(e) => setClueTargetInput(e.target.value)}
                        placeholder={`e.g. ${prefix}HARK`}
                        className="mt-1 w-full rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-3.5 py-2.5 font-display text-sm font-bold text-[#1E1E24] uppercase placeholder:normal-case focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                        Hint for Fellow Guessers
                      </label>
                      <input
                        type="text"
                        value={clueTextInput}
                        onChange={(e) => setClueTextInput(e.target.value)}
                        placeholder="e.g. Ocean predator with fins"
                        className="mt-1 w-full rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-3.5 py-2.5 text-sm font-bold text-[#1E1E24] focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="nb-btn w-full rounded-2xl bg-[#06D6A0] py-2.5 text-sm font-extrabold text-[#1E1E24]"
                    >
                      Post Clue
                    </button>
                  </form>
                </section>
              )
            )}

            {isWordmaster && !ct.activeClue && (
              <section className="nb-card rounded-3xl bg-white p-5 dark:bg-[#1E2230]">
                <h3 className="font-display text-base font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  Defending &ldquo;{ct.revealedSecret}&rdquo;
                </h3>
                <p className="mt-1 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  Wait for Guessers to drop a clue, then type their word quickly to stop Contact!
                </p>
              </section>
            )}

            {!isWordmaster && (
              <section className="nb-panel rounded-3xl p-4 sm:p-5">
                <form
                  onSubmit={handleCrackSubmit}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={crackInput}
                    onChange={(e) => setCrackInput(e.target.value)}
                    placeholder={`Know the full ${ct.secretLength}-letter secret word?`}
                    className="flex-1 rounded-2xl border-[2.5px] border-[#1E1E24] bg-white px-3.5 py-2.5 font-display text-sm font-bold text-[#1E1E24] uppercase placeholder:normal-case focus:outline-none dark:bg-[#11131B] dark:text-[#F8F9FA]"
                  />
                  <button
                    type="submit"
                    className="nb-btn rounded-2xl bg-[#FFD166] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Crack Secret Word
                  </button>
                </form>
              </section>
            )}
          </div>

          {/* Round Log Column */}
          <aside className="nb-panel rounded-3xl p-4 sm:p-5 lg:col-span-5">
            <h3 className="font-display text-sm font-bold tracking-wide text-[#1E1E24] uppercase dark:text-[#F8F9FA]">
              Round Feed
            </h3>
            <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {ct.logs.length === 0 ? (
                <li className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  No Contact clashes yet.
                </li>
              ) : (
                ct.logs.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border-2 border-[#1E1E24] bg-white p-2.5 text-xs dark:bg-[#171A26]"
                  >
                    <p className="font-display font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                      {item.detail}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </aside>
        </div>
      )}

      {/* Finished Modal */}
      {isFinished && (
        <section className="nb-card animate-kagaz-in mx-auto max-w-xl rounded-3xl bg-[#FFD166] p-6 text-center text-[#1E1E24]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1E1E24] bg-white shadow-[3px_3px_0px_#1E1E24]">
            <TrophyDoodleIcon className="h-9 w-9" />
          </div>
          <h3 className="font-display mt-3 text-2xl font-bold">
            {ct.winnerSide === "guessers"
              ? "Guessers Cracked the Word!"
              : "Wordmaster Defended the Secret!"}
          </h3>
          {ct.revealedSecret && (
            <p className="mt-2 inline-block rounded-xl border-2 border-[#1E1E24] bg-white px-4 py-1 font-display text-lg font-bold tracking-widest uppercase">
              {ct.revealedSecret}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onPlayAgain();
                }}
                className="nb-btn rounded-2xl bg-[#06D6A0] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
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
                className="nb-btn rounded-2xl bg-white px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                Back to Lobby
              </button>
            )}
          </div>
        </section>
      )}
        </div>
      }
    />
  );
}
