"use client";

import { useEffect } from "react";
import {
  BotFaceIcon,
  PaperCrownIcon,
  PlayerAvatarBadge,
  QuestionMarkDoodleIcon,
} from "@/components/KagazIllustrations";
import { getGameById } from "@/lib/games";
import { playSound } from "@/lib/soundEngine";
import type { GameId, RoomSnapshot } from "@/types/kagaz";

interface HowToPlayButtonProps {
  open: boolean;
  onToggle: () => void;
}

/**
 * Compact question-mark trigger button for every game arena header.
 */
export function HowToPlayButton({ open, onToggle }: HowToPlayButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        playSound("penClick");
        onToggle();
      }}
      aria-expanded={open}
      aria-label="How to Play"
      className={`nb-btn-sm inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] ${
        open
          ? "bg-[#FFD166]"
          : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
      }`}
    >
      <QuestionMarkDoodleIcon className="h-4 w-4" />
      <span>How to Play</span>
    </button>
  );
}

interface GameRulesDrawerProps {
  gameId: GameId;
  open: boolean;
  onClose: () => void;
}

/**
 * Smoothly sliding 3-bullet rule drawer rendered inline without leaving the active match.
 */
export function GameRulesDrawer({
  gameId,
  open,
  onClose,
}: GameRulesDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;
  const spec = getGameById(gameId);

  return (
    <section
      aria-label={`${spec.title} rules`}
      className="nb-panel animate-kagaz-drawer rounded-2xl border-l-[6px] border-l-[#FFD166] p-4 sm:px-5 sm:py-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-md border-2 border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#1E1E24] uppercase">
            Quick Rules · {spec.title}
          </span>
          <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed font-bold text-[#1E1E24] sm:text-[13px] dark:text-[#F8F9FA]">
            {spec.rules.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-display mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.5px] border-[#1E1E24] bg-[#06D6A0] text-[11px] font-bold text-[#1E1E24]">
                  {idx + 1}
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ol>
        </div>

        <button
          type="button"
          onClick={() => {
            playSound("penClick");
            onClose();
          }}
          className="nb-btn-sm shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
        >
          Close
        </button>
      </div>
    </section>
  );
}

/**
 * Compact Session Score & Paper Crown pill rendered in room headers and waiting lobbies.
 */
export function SessionLeaderboardStrip({
  room,
  playerId,
}: {
  room: RoomSnapshot;
  playerId: string;
}) {
  const ranked = [...room.players].sort((a, b) => {
    const winDiff = (b.sessionWins ?? 0) - (a.sessionWins ?? 0);
    if (winDiff !== 0) return winDiff;
    return (b.sessionPoints ?? 0) - (a.sessionPoints ?? 0);
  });

  const hasAnyScore = ranked.some(
    (p) => (p.sessionWins ?? 0) > 0 || (p.sessionPoints ?? 0) > 0,
  );

  return (
    <div
      aria-label="Room session leaderboard"
      className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#1E1E24]/25 pt-3 dark:border-[#F8F9FA]/20"
    >
      <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24]">
        <PaperCrownIcon className="h-3.5 w-3.5" />
        <span>Session Score</span>
      </span>

      {ranked.map((p) => {
        const isLeader = Boolean(room.sessionLeaderId === p.playerId && hasAnyScore);
        const isMe = p.playerId === playerId;
        return (
          <div
            key={p.playerId}
            className={`relative inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1E24] px-2.5 py-1 text-xs font-extrabold text-[#1E1E24] ${
              isLeader
                ? "bg-[#FFF3C4] shadow-[2px_2px_0px_#1E1E24]"
                : "bg-[#FAF8F5] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            }`}
          >
            {isLeader && (
              <span
                title={`${p.displayName} holds the Paper Crown`}
                className="animate-kagaz-crown -ml-0.5 inline-flex items-center"
              >
                <PaperCrownIcon className="h-4 w-4" />
              </span>
            )}
            {p.isBot && room.bot ? (
              <BotFaceIcon
                difficulty={room.bot.difficulty}
                className="h-4 w-4 shrink-0"
              />
            ) : (
              <PlayerAvatarBadge
                seed={p.playerId}
                avatarId={p.avatarId}
                avatarColor={p.avatarColor}
                className="h-4 w-4 shrink-0"
              />
            )}
            <span>
              {p.displayName}
              {isMe ? " (You)" : ""}
            </span>
            <span className="rounded-md border border-[#1E1E24] bg-[#06D6A0] px-1.5 py-0.5 font-display text-[10px] font-bold text-[#1E1E24]">
              {p.sessionWins ?? 0}W · {p.sessionPoints ?? 0}pts
            </span>
          </div>
        );
      })}
    </div>
  );
}
