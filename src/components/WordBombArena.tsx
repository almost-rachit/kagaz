"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
  HeartDoodleIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
  WordBombIllustration,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface WordBombArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSubmitWord: (word: string) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

/**
 * Interactive Word Bomb Arena supporting Light & Dark notebook themes.
 */
export function WordBombArena({
  room,
  playerId,
  onSubmitWord,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: WordBombArenaProps) {
  const wb = room.wordbomb;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isFinished = room.status === "wordbomb_finished";
  const isMyTurn =
    room.status === "wordbomb_playing" && wb?.currentTurnPlayerId === playerId;
  const turnPlayer =
    room.players.find((p) => p.playerId === wb?.currentTurnPlayerId) ?? null;

  const [wordInput, setWordInput] = useState("");
  const [rulesOpen, setRulesOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [secondsLeft, setSecondsLeft] = useState(12);
  useEffect(() => {
    if (room.status !== "wordbomb_playing" || !wb?.turnEndsAt) return;
    const skewMs = wb.serverNow - Date.now();
    const tick = () => {
      const approxNow = Date.now() + skewMs;
      const ms = Math.max(0, (wb.turnEndsAt ?? approxNow) - approxNow);
      setSecondsLeft(Math.ceil(ms / 1000));
    };
    tick();
    const interval = window.setInterval(tick, 150);
    return () => window.clearInterval(interval);
  }, [room.status, wb?.turnEndsAt, wb?.serverNow]);

  useEffect(() => {
    if (isMyTurn) {
      queueMicrotask(() => {
        setWordInput("");
        inputRef.current?.focus();
      });
    }
  }, [isMyTurn, wb?.prompt]);

  const lastEventIdRef = useRef<string | null>(null);
  useEffect(() => {
    const evt = wb?.lastEvent;
    if (!evt || evt.id === lastEventIdRef.current) return;
    lastEventIdRef.current = evt.id;
    playSound(evt.exploded ? "bombExplode" : "bombDefuse");
  }, [wb?.lastEvent]);

  const prevTickRef = useRef<number | null>(null);
  useEffect(() => {
    if (room.status !== "wordbomb_playing") {
      prevTickRef.current = null;
      return;
    }
    if (secondsLeft <= 6 && secondsLeft > 0 && prevTickRef.current !== secondsLeft) {
      prevTickRef.current = secondsLeft;
      playSound("bombTick");
    }
  }, [room.status, secondsLeft]);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  if (!wb) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isMyTurn) return;
    const clean = wordInput.trim();
    if (!clean) return;
    playSound("penClick");
    onSubmitWord(clean);
    setWordInput("");
  };

  const winners = room.players.filter((p) =>
    wb.winnerIds.includes(p.playerId),
  );
  const didIWin = wb.winnerIds.includes(playerId);

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="wordbomb"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      turnPlayerId={wb.currentTurnPlayerId}
      stage={
        <div className="arena-scroll safe-bottom [&>section:first-of-type]:hidden flex h-full w-full flex-col items-stretch justify-start overflow-y-auto">
      {/* Top Status Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FB923C]/25 p-1">
              <WordBombIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Word Bomb
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  {wb.usedWords.length} Words Played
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
        gameId="wordbomb"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Hearts & Turn Order Strip */}
      <section
        aria-label="Player hearts"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {room.players.map((player) => {
          const lives = player.wordBombLives ?? 0;
          const isTurn =
            room.status === "wordbomb_playing" &&
            wb.currentTurnPlayerId === player.playerId;

          return (
            <div
              key={player.playerId}
              className={`nb-panel flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 ${
                lives === 0
                  ? "opacity-55"
                  : isTurn
                    ? "bg-[#FFD166] dark:bg-[#3A2E14]"
                    : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                {player.isBot && room.bot ? (
                  <BotFaceIcon
                    difficulty={room.bot.difficulty}
                    className="h-7 w-7 shrink-0"
                  />
                ) : (
                  <PlayerAvatarBadge
                    seed={player.playerId}
                    avatarId={player.avatarId}
                    avatarColor={player.avatarColor}
                    className="h-7 w-7 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                    {player.displayName}
                    {player.playerId === playerId ? " (You)" : ""}
                  </p>
                  <p className="text-[10px] font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                    {lives === 0
                      ? "Eliminated"
                      : isTurn
                        ? "Active Fuse!"
                        : "Waiting"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-0.5">
                {[0, 1, 2].map((idx) => (
                  <HeartDoodleIcon
                    key={idx}
                    alive={idx < lives}
                    className="h-4 w-4"
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Bomb Stage + Feed */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Active bomb prompt"
          className="nb-card-lg animate-kagaz-in flex flex-col items-center rounded-3xl p-6 text-center sm:p-8 lg:col-span-7"
        >
          <div className="flex items-center gap-3">
            <span
              className={`rounded-xl border-2 border-[#1E1E24] px-3.5 py-1 text-xs font-extrabold uppercase ${
                isMyTurn ? "bg-[#06D6A0] text-[#1E1E24]" : "bg-[#FFD166] text-[#1E1E24]"
              }`}
            >
              {isMyTurn
                ? "Your Turn: Type a matching word!"
                : `${turnPlayer?.displayName ?? "Opponent"}'s Turn`}
            </span>
            <span
              aria-label="Fuse timer"
              className={`font-display rounded-xl border-2 border-[#1E1E24] px-3.5 py-1 text-base font-bold tabular-nums ${
                secondsLeft <= 4
                  ? "animate-pulse bg-[#FF6B6B] text-[#1E1E24]"
                  : "bg-[#118AB2] text-white"
              }`}
            >
              {secondsLeft}s
            </span>
          </div>

          {/* Ticking Cartoon Bomb Display */}
          <div className="relative my-7 flex flex-col items-center">
            <div className="mb-[-10px] h-5 w-14 rounded-t-xl border-[2.5px] border-[#1E1E24] bg-[#FFD166]" />
            <div
              className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border-[3.5px] border-[#1E1E24] bg-[#222533] shadow-[6px_6px_0px_#090A0F] transition-transform ${
                secondsLeft <= 4 ? "scale-105" : ""
              }`}
            >
              <span className="text-[11px] font-extrabold tracking-widest text-[#FFD166] uppercase">
                Contains
              </span>
              <span className="font-display mt-1 rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#FF6B6B] px-5 py-1.5 text-4xl font-bold tracking-widest text-[#1E1E24] shadow-[3px_3px_0px_#090A0F]">
                {wb.prompt}
              </span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-md items-center gap-2.5"
          >
            <input
              ref={inputRef}
              id="wordbomb-input"
              type="text"
              maxLength={28}
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              disabled={!isMyTurn}
              placeholder={
                isMyTurn
                  ? `Type an English word with "${wb.prompt}"...`
                  : `Wait for ${turnPlayer?.displayName ?? "player"}...`
              }
              autoComplete="off"
              className="nb-input min-w-0 flex-1 rounded-xl px-4 py-3 text-base font-extrabold uppercase placeholder:normal-case placeholder:text-[#7A7A86] disabled:opacity-55"
            />
            <button
              type="submit"
              disabled={!isMyTurn}
              className="nb-btn shrink-0 rounded-xl bg-[#06D6A0] px-5 py-3 text-sm font-extrabold text-[#1E1E24]"
            >
              Defuse!
            </button>
          </form>
        </section>

        {/* Recent Turns & Explosions Feed */}
        <aside className="nb-card rounded-3xl p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
            Fuse Log
          </h2>
          {wb.history.length === 0 ? (
            <p className="mt-3 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              Type any valid English word containing the syllable prompt before
              the fuse pops!
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {wb.history.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3 py-2 text-xs font-extrabold ${
                    item.exploded
                      ? "bg-[#FF6B6B] text-[#1E1E24]"
                      : "bg-[#06D6A0] text-[#1E1E24]"
                  }`}
                >
                  <span>
                    {item.displayName}:{" "}
                    {item.exploded
                      ? `BOOM! Missed "${item.prompt}"`
                      : item.word}
                  </span>
                  <span className="rounded border border-[#1E1E24] bg-white px-1.5 py-0.5 text-[10px] text-[#1E1E24]">
                    {item.prompt}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Word Bomb Final Winner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]/60 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>
            <p className="mt-4 inline-block rounded-lg border-2 border-[#1E1E24] bg-[#FB923C] px-3 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
              Last Survivor Standing
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {didIWin
                ? "You Survived Word Bomb!"
                : `${winners[0]?.displayName ?? "Winner"} Wins!`}
            </h2>
            <p className="mt-1.5 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              {wb.usedWords.length} total words defused during the match.
            </p>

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
      }
    />
  );
}
