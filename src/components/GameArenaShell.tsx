"use client";

import { useState, type ReactNode } from "react";
import {
  BotFaceIcon,
  GameArtwork,
  PaperCrownIcon,
  PlayerAvatarBadge,
  QuestionMarkDoodleIcon,
  RoomCopyIcon,
  BackArrowIcon,
} from "@/components/KagazIllustrations";
import { getGameById } from "@/lib/games";
import { playSound } from "@/lib/soundEngine";
import type { BotDifficulty, GameId, RoomSnapshot } from "@/types/kagaz";

export interface ArenaLogEntry {
  id: string;
  label: string;
  detail?: string;
}

export interface ArenaScoreRow {
  playerId: string;
  label: string;
  value: string;
}

interface GameArenaShellProps {
  room: RoomSnapshot;
  playerId: string;
  gameId: GameId;
  onBackToLobby?: () => void;
  onLeaveRoom?: () => void;
  onPlayAgain?: () => void;
  onSetBotDifficulty?: (difficulty: BotDifficulty) => void;
  utilities?: ReactNode;
  turnPlayerId?: string | null;
  stage: ReactNode;
  scoreRows?: ArenaScoreRow[];
  log?: ArenaLogEntry[];
  logTitle?: string;
}

const BOT_TIERS: readonly {
  id: BotDifficulty;
  label: string;
  bgActive: string;
}[] = [
  { id: "beginner", label: "Beginner", bgActive: "bg-[#06D6A0]" },
  { id: "medium", label: "Medium", bgActive: "bg-[#FFD166]" },
  { id: "pro", label: "Pro", bgActive: "bg-[#FF6B6B]" },
] as const;

/**
 * Zero scroll arena frame: fixed left utility rail, flexible game stage,
 * and a right session rail. On phones both rails become compact drawers.
 */
export function GameArenaShell({
  room,
  playerId,
  gameId,
  onBackToLobby,
  onLeaveRoom,
  onPlayAgain,
  onSetBotDifficulty,
  utilities,
  turnPlayerId,
  stage,
  scoreRows,
  log,
  logTitle = "Game Log",
}: GameArenaShellProps) {
  const spec = getGameById(gameId);
  const me = room.players.find((p) => p.playerId === playerId) ?? null;
  const isHost = Boolean(me?.isHost);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [drawer, setDrawer] = useState<"none" | "left" | "right">("none");
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      playSound("ding");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const leftPanel = (
    <div className="arena-scroll flex flex-col gap-2.5 lg:h-full lg:overflow-y-auto">
      <section className="nb-card rounded-2xl p-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] p-1">
            <GameArtwork gameId={gameId} className="h-9 w-9" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display truncate text-base leading-tight font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              {spec.title}
            </h1>
            <p className="truncate text-[11px] font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
              {spec.subtitle}
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          {room.bot?.enabled ? (
            <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-1 text-[11px] font-extrabold text-[#1E1E24]">
              <BotFaceIcon difficulty={room.bot.difficulty} className="h-3.5 w-3.5" />
              Bot Practice
            </span>
          ) : (
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy room code"
              className="nb-btn-sm inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#FFD166] px-2 py-1 font-display text-xs font-extrabold tracking-wider text-[#1E1E24]"
            >
              <RoomCopyIcon copied={copied} className="h-3.5 w-3.5" />
              {copied ? "Copied" : `Room ${room.code}`}
            </button>
          )}
        </div>

        <div className="mt-1.5 flex gap-1.5">
          {isHost && onBackToLobby && (
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onBackToLobby();
              }}
              className="nb-btn-sm inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            >
              <BackArrowIcon className="h-3 w-3" />
              Lobby
            </button>
          )}
          {onLeaveRoom && (
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onLeaveRoom();
              }}
              className="nb-btn-sm inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#FF6B6B] px-2 py-1 text-[11px] font-extrabold text-[#1E1E24]"
            >
              Leave
            </button>
          )}
        </div>
      </section>

      <section className="nb-panel rounded-2xl p-3">
        <h2 className="font-display text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
          Players
        </h2>
        <ul className="mt-2 space-y-1.5">
          {room.players.map((p) => {
            const active = Boolean(turnPlayerId) && p.playerId === turnPlayerId;
            return (
              <li
                key={p.playerId}
                className={`flex items-center gap-2 rounded-lg border-2 border-[#1E1E24] px-2 py-1.5 ${
                  active
                    ? "bg-[#FFD166] text-[#1E1E24]"
                    : "bg-white text-[#1E1E24] dark:bg-[#1E2230] dark:text-[#F8F9FA]"
                }`}
              >
                {p.isBot && room.bot ? (
                  <BotFaceIcon difficulty={room.bot.difficulty} className="h-5 w-5 shrink-0" />
                ) : (
                  <PlayerAvatarBadge
                    seed={p.playerId}
                    avatarId={p.avatarId}
                    avatarColor={p.avatarColor}
                    className="h-5 w-5 shrink-0"
                  />
                )}
                <span className="min-w-0 flex-1 truncate text-xs font-extrabold">
                  {p.displayName}
                  {p.playerId === playerId ? " (You)" : ""}
                </span>
                {p.isHost && !p.isBot && (
                  <span className="rounded border border-[#1E1E24] bg-[#118AB2] px-1 text-[9px] font-extrabold text-white">
                    HOST
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {room.bot?.enabled && isHost && onSetBotDifficulty && (
        <section className="nb-panel rounded-2xl p-3">
          <h2 className="font-display text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
            Bot Difficulty
          </h2>
          <div className="mt-2 flex gap-1">
            {BOT_TIERS.map((tier) => {
              const active = room.bot?.difficulty === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playSound("penClick");
                    onSetBotDifficulty(tier.id);
                  }}
                  className={`flex-1 cursor-pointer rounded-lg border-2 border-[#1E1E24] px-1 py-1 text-[10px] font-extrabold text-[#1E1E24] ${
                    active ? tier.bgActive : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {utilities && (
        <section className="nb-panel rounded-2xl p-3">
          <h2 className="font-display text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
            {spec.title} Controls
          </h2>
          <div className="mt-2 space-y-1.5">{utilities}</div>
        </section>
      )}

      <section className="nb-panel rounded-2xl p-3">
        <button
          type="button"
          onClick={() => {
            playSound("penClick");
            setRulesOpen((prev) => !prev);
          }}
          aria-expanded={rulesOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="font-display inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
            <QuestionMarkDoodleIcon className="h-3.5 w-3.5" />
            How to Play
          </span>
          <span className="text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            {rulesOpen ? "Hide" : "Show"}
          </span>
        </button>
        {rulesOpen && (
          <ol className="animate-kagaz-drawer mt-2 space-y-1.5">
            {spec.rules.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-1.5 text-[11px] leading-snug font-bold text-[#1E1E24] dark:text-[#F8F9FA]"
              >
                <span className="font-display mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#1E1E24] bg-[#06D6A0] text-[9px] text-[#1E1E24]">
                  {idx + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );

  const rightPanel = (
    <div className="arena-scroll flex flex-col gap-2.5 lg:h-full lg:overflow-y-auto">
      <section className="nb-card rounded-2xl p-3">
        <h2 className="font-display inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
          <PaperCrownIcon className="h-3.5 w-3.5" />
          Session Scoreboard
        </h2>
        <ul className="mt-2 space-y-1.5">
          {[...room.players]
            .sort((a, b) => (b.sessionWins ?? 0) - (a.sessionWins ?? 0))
            .map((p) => {
              const crowned =
                room.sessionLeaderId === p.playerId &&
                (p.sessionWins ?? 0) > 0;
              return (
                <li
                  key={p.playerId}
                  className={`flex items-center justify-between gap-2 rounded-lg border-2 border-[#1E1E24] px-2 py-1 ${
                    crowned
                      ? "bg-[#FFF3C4] text-[#1E1E24]"
                      : "bg-[#FAF8F5] text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {crowned && <PaperCrownIcon className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate text-[11px] font-extrabold">
                      {p.displayName}
                      {p.playerId === playerId ? " (You)" : ""}
                    </span>
                  </span>
                  <span className="font-display shrink-0 text-[10px] font-extrabold">
                    {p.sessionWins ?? 0}W
                  </span>
                </li>
              );
            })}
        </ul>

        {scoreRows && scoreRows.length > 0 && (
          <ul className="mt-2 space-y-1 border-t-2 border-dashed border-[#1E1E24]/25 pt-2 dark:border-[#F8F9FA]/20">
            {scoreRows.map((row) => (
              <li
                key={`${row.playerId}-${row.label}`}
                className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
              >
                <span className="truncate opacity-80">{row.label}</span>
                <span className="shrink-0">{row.value}</span>
              </li>
            ))}
          </ul>
        )}

        {isHost && onPlayAgain && (
          <div className="mt-2.5 flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onPlayAgain();
              }}
              className="nb-btn-sm flex-1 cursor-pointer rounded-lg bg-[#06D6A0] px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24]"
            >
              Rematch
            </button>
            {onBackToLobby && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onBackToLobby();
                }}
                className="nb-btn-sm flex-1 cursor-pointer rounded-lg bg-[#FFD166] px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24]"
              >
                Switch Game
              </button>
            )}
          </div>
        )}
      </section>

      <section className="nb-panel min-h-0 flex-1 rounded-2xl p-3">
        <h2 className="font-display text-[11px] font-bold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
          {logTitle}
        </h2>
        {log && log.length > 0 ? (
          <ol className="mt-2 space-y-1">
            {log.slice(0, 60).map((entry) => (
              <li
                key={entry.id}
                className="rounded-md border border-[#1E1E24]/25 bg-white/70 px-1.5 py-1 text-[10px] leading-snug font-bold text-[#1E1E24] dark:border-[#F8F9FA]/20 dark:bg-[#14161F]/70 dark:text-[#F8F9FA]"
              >
                <span className="font-extrabold">{entry.label}</span>
                {entry.detail ? (
                  <span className="opacity-70"> {entry.detail}</span>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-[10px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            Moves and events show up here.
          </p>
        )}
      </section>
    </div>
  );

  return (
    <div className="arena-shell mx-auto flex w-full max-w-[1600px] flex-col gap-2 overflow-hidden">
      {/* Phone quick bar: rails open as drawers so the board never scrolls away */}
      <div className="flex items-center gap-1.5 lg:hidden">
        <button
          type="button"
          aria-expanded={drawer === "left"}
          onClick={() => {
            playSound("penClick");
            setDrawer((prev) => (prev === "left" ? "none" : "left"));
          }}
          className="nb-btn-sm flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-white px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
        >
          Info &amp; Controls
        </button>
        <button
          type="button"
          aria-expanded={drawer === "right"}
          onClick={() => {
            playSound("penClick");
            setDrawer((prev) => (prev === "right" ? "none" : "right"));
          }}
          className="nb-btn-sm flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#FFD166] px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24]"
        >
          Scoreboard &amp; Log
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 gap-2 lg:grid lg:grid-cols-[var(--arena-rail-left)_minmax(0,1fr)_var(--arena-rail-right)] lg:gap-3">
        {drawer !== "none" && (
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setDrawer("none")}
            className="fixed inset-0 z-30 cursor-pointer bg-[#1E1E24]/45 backdrop-blur-[1px] lg:hidden"
          />
        )}
        <aside
          aria-label="Game info and controls"
          className={`${
            drawer === "left"
              ? "animate-kagaz-drawer block"
              : "hidden"
          } safe-bottom absolute inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-[2.5px] border-[#1E1E24] bg-[#FAF8F5] p-2 pt-2.5 shadow-[0_-6px_0_#1E1E24] lg:static lg:z-auto lg:block lg:max-h-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:animate-none dark:bg-[#14161F] dark:lg:bg-transparent`}
        >
          <div className="mb-2 flex items-center justify-between lg:hidden">
            <span className="font-display text-xs font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Game Info &amp; Controls
            </span>
            <button
              type="button"
              onClick={() => setDrawer("none")}
              className="nb-btn-sm cursor-pointer rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            >
              Close
            </button>
          </div>
          {leftPanel}
        </aside>

        <section
          aria-label={`${spec.title} game stage`}
          className="nb-card-lg relative flex min-h-0 w-full flex-col items-center justify-center overflow-hidden rounded-3xl p-2 sm:p-3"
        >
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            {stage}
          </div>
        </section>

        <aside
          aria-label="Scoreboard and game log"
          className={`${
            drawer === "right"
              ? "animate-kagaz-drawer block"
              : "hidden"
          } safe-bottom absolute inset-x-0 bottom-0 z-40 max-h-[78dvh] overflow-y-auto rounded-t-3xl border-[2.5px] border-[#1E1E24] bg-[#FAF8F5] p-2 pt-2.5 shadow-[0_-6px_0_#1E1E24] lg:static lg:z-auto lg:block lg:max-h-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:animate-none dark:bg-[#14161F] dark:lg:bg-transparent`}
        >
          <div className="mb-2 flex items-center justify-between lg:hidden">
            <span className="font-display text-xs font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Scoreboard &amp; Log
            </span>
            <button
              type="button"
              onClick={() => setDrawer("none")}
              className="nb-btn-sm cursor-pointer rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            >
              Close
            </button>
          </div>
          {rightPanel}
        </aside>
      </div>
    </div>
  );
}
