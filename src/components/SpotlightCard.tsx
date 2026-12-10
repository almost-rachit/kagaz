"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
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
  alwaysShowHint?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

const ACCENT_MAP: Record<
  SpotlightAccent,
  {
    tagBg: string;
    selectedPastelBg: string;
    selectedTitleColor: string;
    selectedMetaColor: string;
    selectedArtBg: string;
    selectedAccent: string;
    artBg: string;
  }
> = {
  coral: {
    tagBg: "bg-[#FF6B6B] text-[#1E1E24]",
    selectedPastelBg: "bg-[#FFF3F3] dark:bg-[#2B1F26]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#FF6B6B",
    artBg: "bg-[#FF6B6B]/20 dark:bg-[#FF6B6B]/25",
  },
  yellow: {
    tagBg: "bg-[#FFD166] text-[#1E1E24]",
    selectedPastelBg: "bg-[#FFFBEB] dark:bg-[#2B261B]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#F59E0B",
    artBg: "bg-[#FFD166]/30 dark:bg-[#FFD166]/25",
  },
  teal: {
    tagBg: "bg-[#06D6A0] text-[#1E1E24]",
    selectedPastelBg: "bg-[#ECFDF8] dark:bg-[#192C29]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#059669",
    artBg: "bg-[#06D6A0]/20 dark:bg-[#06D6A0]/25",
  },
  blue: {
    tagBg: "bg-[#118AB2] text-white",
    selectedPastelBg: "bg-[#EFF8FF] dark:bg-[#1B2638]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#118AB2",
    artBg: "bg-[#118AB2]/20 dark:bg-[#118AB2]/30",
  },
  orange: {
    tagBg: "bg-[#FB923C] text-[#1E1E24]",
    selectedPastelBg: "bg-[#FFF7ED] dark:bg-[#2C211B]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#EA580C",
    artBg: "bg-[#FB923C]/20 dark:bg-[#FB923C]/25",
  },
  purple: {
    tagBg: "bg-[#C084FC] text-[#1E1E24]",
    selectedPastelBg: "bg-[#FAF5FF] dark:bg-[#261E34]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#9333EA",
    artBg: "bg-[#C084FC]/20 dark:bg-[#C084FC]/25",
  },
  pink: {
    tagBg: "bg-[#F472B6] text-[#1E1E24]",
    selectedPastelBg: "bg-[#FDF2F8] dark:bg-[#2B1D29]",
    selectedTitleColor: "text-[#1E1E24] dark:text-[#F8F9FA]",
    selectedMetaColor: "text-[#4A4A55] dark:text-[#CBD5E1]",
    selectedArtBg: "bg-white dark:bg-[#1E2230]",
    selectedAccent: "#DB2777",
    artBg: "bg-[#F472B6]/20 dark:bg-[#F472B6]/25",
  },
};

/**
 * Playful Neo-Brutalist Game Card supporting Light & Dark notebook themes,
 * crisp light pastel highlight + 3px colored outline + SELECTED badge on active pick,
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
  alwaysShowHint = false,
  onClick,
  onDoubleClick,
}: SpotlightCardProps) {
  const palette = ACCENT_MAP[accent];
  const lastClickAtRef = useRef(0);

  // Detect a double click from click timings so a re-render between clicks
  // can never swallow the launch in Online (Friends) mode.
  const handleClick = () => {
    const now = Date.now();
    if (now - lastClickAtRef.current <= 340) {
      lastClickAtRef.current = 0;
      onDoubleClick?.();
      return;
    }
    lastClickAtRef.current = now;
    playSound("penClick");
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => playSound("penHover")}
      aria-pressed={selected}
      style={
        {
          "--stagger": staggerIndex,
          "--selected-accent": palette.selectedAccent,
        } as CSSProperties
      }
      className={`nb-game-card animate-kagaz-stagger group relative flex min-h-[172px] w-full cursor-pointer items-stretch justify-between gap-3 overflow-hidden rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#118AB2] ${
        selected
          ? `nb-game-card-selected ${palette.selectedPastelBg}`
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
              className={`inline-block rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${palette.tagBg}`}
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
                selected || alwaysShowHint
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
