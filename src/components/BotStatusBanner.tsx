"use client";

import { BotFaceIcon, PencilDoodleIcon } from "@/components/KagazIllustrations";
import type { BotStateSnapshot } from "@/types/kagaz";

interface BotStatusBannerProps {
  bot: BotStateSnapshot | null;
}

const TIER_PILL_STYLE = {
  beginner: "bg-[#06D6A0] text-[#1E1E24]",
  medium: "bg-[#FFD166] text-[#1E1E24]",
  pro: "bg-[#FF6B6B] text-[#1E1E24]",
} as const;

/**
 * Compact Neo-Brutalist status strip showing the active Bot opponent,
 * an animated "Bot is thinking..." pencil indicator, and playful speech-bubble reactions.
 */
export function BotStatusBanner({ bot }: BotStatusBannerProps) {
  if (!bot?.enabled) return null;

  return (
    <div
      aria-live="polite"
      className="nb-panel animate-kagaz-in flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] p-1">
          <BotFaceIcon difficulty={bot.difficulty} className="h-8 w-8" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-[#1E1E24]">
              {bot.name}
            </span>
            <span
              className={`rounded-md border border-[#1E1E24] px-2 py-0.5 text-[10px] font-extrabold uppercase ${TIER_PILL_STYLE[bot.difficulty]}`}
            >
              {bot.difficulty} Bot
            </span>
          </div>
          {bot.isThinking ? (
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#118AB2]">
              <PencilDoodleIcon className="animate-kagaz-float h-3.5 w-3.5" />
              <span>Bot is thinking...</span>
            </p>
          ) : (
            <p className="mt-0.5 text-xs font-bold text-[#4A4A55]">
              Ready on the notebook!
            </p>
          )}
        </div>
      </div>

      {bot.reaction && (
        <div
          key={bot.reactionId}
          className="animate-kagaz-in relative rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]"
        >
          &ldquo;{bot.reaction}&rdquo;
        </div>
      )}
    </div>
  );
}
