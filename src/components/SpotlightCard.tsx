"use client";

import type { CSSProperties, ReactNode } from "react";
import { SelectedStampBadge } from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";

export type SpotlightAccent =
  | "yellow"
  | "coral"
  | "teal"
  | "blue"
  | "pink"
  | "purple"
  | "orange";

interface SpotlightCardProps {
  title: string;
  subtitle: string;
  meta: string;
  accent: SpotlightAccent;
  mascot: ReactNode;
  selected?: boolean;
  dimmed?: boolean;
  underConstruction?: boolean;
  staggerIndex?: number;
  actionHint?: string;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

const ACCENT_MAP: Record<
  SpotlightAccent,
  {
    tagBg: string;
    selectedFloodBg: string;
    selectedTitleColor: string;
    selectedMetaColor: string;
    selectedArtBg: string;
    selectedShadow: string;
    artBg: string;
  }
> = {
  coral: {
    tagBg: "bg-[#FF6B6B] text-[#1E1E24]",
    selectedFloodBg: "bg-[#FF6B6B] dark:bg-[#FF6B6B]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#FFF5F5]",
    selectedShadow: "#B91C1C",
    artBg: "bg-[#FF6B6B]/20 dark:bg-[#FF6B6B]/25",
  },
  yellow: {
    tagBg: "bg-[#FFD166] text-[#1E1E24]",
    selectedFloodBg: "bg-[#FFD166] dark:bg-[#FFD166]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#FFFDF5]",
    selectedShadow: "#B45309",
    artBg: "bg-[#FFD166]/30 dark:bg-[#FFD166]/25",
  },
  teal: {
    tagBg: "bg-[#06D6A0] text-[#1E1E24]",
    selectedFloodBg: "bg-[#06D6A0] dark:bg-[#06D6A0]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#F0FDF9]",
    selectedShadow: "#047857",
    artBg: "bg-[#06D6A0]/20 dark:bg-[#06D6A0]/25",
  },
  blue: {
    tagBg: "bg-[#118AB2] text-white",
    selectedFloodBg: "bg-[#118AB2] dark:bg-[#118AB2]",
    selectedTitleColor: "text-white",
    selectedMetaColor: "text-white/90",
    selectedArtBg: "bg-[#EFF8FF]",
    selectedShadow: "#075985",
    artBg: "bg-[#118AB2]/20 dark:bg-[#118AB2]/30",
  },
  orange: {
    tagBg: "bg-[#FB923C] text-[#1E1E24]",
    selectedFloodBg: "bg-[#FB923C] dark:bg-[#FB923C]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#FFF7ED]",
    selectedShadow: "#C2410C",
    artBg: "bg-[#FB923C]/20 dark:bg-[#FB923C]/25",
  },
  purple: {
    tagBg: "bg-[#C084FC] text-[#1E1E24]",
    selectedFloodBg: "bg-[#C084FC] dark:bg-[#C084FC]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#FAF5FF]",
    selectedShadow: "#7E22CE",
    artBg: "bg-[#C084FC]/20 dark:bg-[#C084FC]/25",
  },
  pink: {
    tagBg: "bg-[#F472B6] text-[#1E1E24]",
    selectedFloodBg: "bg-[#F472B6] dark:bg-[#F472B6]",
    selectedTitleColor: "text-[#1E1E24]",
    selectedMetaColor: "text-[#1E1E24]/85",
    selectedArtBg: "bg-[#FDF2F8]",
    selectedShadow: "#BE185D",
    artBg: "bg-[#F472B6]/20 dark:bg-[#F472B6]/25",
  },
};

/**
 * Playful Neo-Brutalist Game Card supporting Light & Dark notebook themes,
 * full accent flood + SELECTED SVG stamp on active pick, dimmed inactive peers,
 * and diagonal caution tape banner for Under Construction entries.
 */
export function SpotlightCard({
  title,
  subtitle,
  meta,
  accent,
  mascot,
  selected = false,
  dimmed = false,
  underConstruction = false,
  staggerIndex = 0,
  actionHint,
  onClick,
  onDoubleClick,
}: SpotlightCardProps) {
  const palette = ACCENT_MAP[accent];

  return (
    <button
      type="button"
      onClick={() => {
        playSound("penClick");
        onClick?.();
      }}
      onDoubleClick={(e) => {
        e.preventDefault();
        onDoubleClick?.();
      }}
      onMouseEnter={() => playSound("penHover")}
      aria-pressed={selected}
      style={
        {
          "--stagger": staggerIndex,
          "--selected-shadow": palette.selectedShadow,
        } as CSSProperties
      }
      className={`nb-game-card animate-kagaz-stagger group relative flex min-h-[172px] w-full items-stretch justify-between gap-3 overflow-hidden rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#118AB2] ${
        selected
          ? `nb-game-card-selected ${palette.selectedFloodBg}`
          : dimmed
            ? "nb-game-card-dimmed bg-white hover:bg-[#FFFDF7] dark:bg-[#1E2230] dark:hover:bg-[#252A3B]"
            : "bg-white hover:bg-[#FFFDF7] dark:bg-[#1E2230] dark:hover:bg-[#252A3B]"
      }`}
    >
      {/* Top-Right Bouncy SELECTED Checkmark Stamp */}
      {selected && !underConstruction && (
        <span
          aria-hidden="true"
          data-testid="selected-card-stamp"
          className="animate-selected-stamp pointer-events-none absolute top-2.5 right-2.5 z-20"
        >
          <SelectedStampBadge className="h-7 w-24" />
        </span>
      )}

      {/* Diagonal Caution Tape Banner for Under Construction Mode */}
      {underConstruction && (
        <div
          aria-hidden="true"
          className="kagaz-caution-tape pointer-events-none absolute top-5 -right-12 z-20 w-52 rotate-24 border-y-[2.5px] border-[#1E1E24] py-0.5 text-center shadow-[0_3px_0_#1E1E24]"
        >
          <span className="inline-block rounded bg-[#FFD166] px-2 py-0.2 font-display text-[10px] font-bold tracking-wider text-[#1E1E24] uppercase">
            UNDER CONSTRUCTION
          </span>
        </div>
      )}

      {/* Left Copy & Metadata */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${
                selected ? "bg-white text-[#1E1E24]" : palette.tagBg
              }`}
            >
              {subtitle}
            </span>
          </div>

          <h2
            className={`font-display mt-2.5 text-xl font-bold tracking-tight sm:text-[22px] ${
              selected
                ? palette.selectedTitleColor
                : "text-[#1E1E24] dark:text-[#F8F9FA]"
            }`}
          >
            {title}
          </h2>
        </div>

        <div className="space-y-1.5">
          <p
            className={`text-xs font-bold ${
              selected
                ? palette.selectedMetaColor
                : "text-[#4A4A55] dark:text-[#B8C0D4]"
            }`}
          >
            {meta}
          </p>
          {actionHint && (
            <span
              className={`inline-block rounded-lg border-[1.5px] border-[#1E1E24] px-2 py-0.5 text-[10px] font-extrabold tracking-wide transition-opacity duration-150 ${
                selected
                  ? "bg-white/95 text-[#1E1E24] opacity-100 shadow-[1.5px_1.5px_0px_#1E1E24]"
                  : "bg-[#FFD166] text-[#1E1E24] opacity-0 shadow-[1.5px_1.5px_0px_#1E1E24] group-hover:opacity-100"
              }`}
            >
              {actionHint}
            </span>
          )}
        </div>
      </div>

      {/* Right Hand-Crafted Stationery SVG Artwork */}
      <div
        className={`relative z-10 flex shrink-0 items-center justify-center self-center rounded-2xl border-2 border-[#1E1E24] p-2.5 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-3 group-hover:scale-105 ${
          selected
            ? `${palette.selectedArtBg} mt-5`
            : `${palette.artBg} dark:border-[#F8F9FA]/30`
        }`}
      >
        {mascot}
      </div>
    </button>
  );
}
