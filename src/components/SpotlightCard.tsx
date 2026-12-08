"use client";

import type { ReactNode } from "react";

export type SpotlightAccent = "yellow" | "coral" | "teal" | "blue";

interface SpotlightCardProps {
  title: string;
  subtitle: string;
  meta: string;
  accent: SpotlightAccent;
  mascot: ReactNode;
  selected?: boolean;
  onClick?: () => void;
}

const ACCENT_MAP: Record<
  SpotlightAccent,
  {
    tagBg: string;
    selectedBg: string;
    artBg: string;
  }
> = {
  coral: {
    tagBg: "bg-[#FF6B6B] text-[#1E1E24]",
    selectedBg: "bg-[#FFF3F3]",
    artBg: "bg-[#FF6B6B]/20",
  },
  yellow: {
    tagBg: "bg-[#FFD166] text-[#1E1E24]",
    selectedBg: "bg-[#FFFBEB]",
    artBg: "bg-[#FFD166]/30",
  },
  teal: {
    tagBg: "bg-[#06D6A0] text-[#1E1E24]",
    selectedBg: "bg-[#F0FDF9]",
    artBg: "bg-[#06D6A0]/20",
  },
  blue: {
    tagBg: "bg-[#118AB2] text-white",
    selectedBg: "bg-[#F0F9FF]",
    artBg: "bg-[#118AB2]/20",
  },
};

/**
 * Playful Neo-Brutalist Game Card with thick ink border, chunky hard shadow,
 * tactile press transition, and hand-drawn SVG illustration.
 */
export function SpotlightCard({
  title,
  subtitle,
  meta,
  accent,
  mascot,
  selected = false,
  onClick,
}: SpotlightCardProps) {
  const palette = ACCENT_MAP[accent];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`nb-btn group relative flex min-h-[176px] w-full items-stretch justify-between gap-3 overflow-hidden rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#118AB2] ${
        selected ? palette.selectedBg : "bg-white hover:bg-[#FFFDF7]"
      }`}
    >
      {/* Left Copy & Metadata */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${palette.tagBg}`}
            >
              {subtitle}
            </span>
            {selected && (
              <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24] uppercase">
                Picked
              </span>
            )}
          </div>

          <h2 className="font-display mt-2.5 text-xl font-bold tracking-tight text-[#1E1E24] sm:text-[22px]">
            {title}
          </h2>
        </div>

        <p className="text-xs font-bold text-[#4A4A55]">{meta}</p>
      </div>

      {/* Right Hand-Crafted Stationery SVG Artwork */}
      <div
        className={`flex shrink-0 items-center justify-center self-center rounded-2xl border-2 border-[#1E1E24] p-2.5 transition-transform duration-150 group-hover:-rotate-2 ${palette.artBg}`}
      >
        {mascot}
      </div>
    </button>
  );
}
