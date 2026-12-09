"use client";

import { useState } from "react";
import {
  GameArtwork,
  HeroStationeryIllustration,
  KagazBrandMark,
  SoundToggleIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
} from "@/components/KagazIllustrations";
import { SpotlightCard } from "@/components/SpotlightCard";
import { TeacherPreviewModal } from "@/components/TeacherPreviewModal";
import { GAME_CATALOG } from "@/lib/games";
import type { GameId } from "@/types/kagaz";

interface IntroLandingProps {
  onGetStarted: (selectedGame?: GameId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const FEATURE_PILLS = [
  { label: "10 Playable Modes", color: "bg-[#FFD166]" },
  { label: "4-Letter Room Codes", color: "bg-[#06D6A0]" },
  { label: "3-Tier Bot Opponents", color: "bg-[#FF6B6B]" },
  { label: "Light & Dark Notebook", color: "bg-[#118AB2] text-white" },
] as const;

/**
 * Playful tabletop onboarding screen over the 72px math-notebook grid in Light & Dark modes.
 */
export function IntroLanding({
  onGetStarted,
  isDark,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
}: IntroLandingProps) {
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);

  return (
    <div className="kagaz-notebook-grid flex min-h-dvh flex-col text-[#1E1E24] dark:text-[#F8F9FA]">
      {/* Header Bar */}
      <header className="flex h-20 w-full items-center justify-between border-b-[2.5px] border-[#1E1E24] bg-white/95 px-5 sm:px-8 dark:border-[#F8F9FA]/25 dark:bg-[#1E2230]/95">
        <div className="flex items-center gap-3">
          <KagazBrandMark className="h-10 w-10" />
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              Kagaz
            </span>
            <span className="hidden rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase sm:inline-block">
              Paper Party Hub
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="nb-btn-sm inline-flex items-center gap-2 rounded-xl bg-[#FFD166] px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
          >
            {isDark ? (
              <ThemeSunIcon className="h-4 w-4" />
            ) : (
              <ThemeMoonIcon className="h-4 w-4" />
            )}
            <span>{isDark ? "Light" : "Dark"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              soundEnabled ? "Mute sound effects" : "Enable sound effects"
            }
            className="nb-btn-sm inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
          >
            <SoundToggleIcon enabled={soundEnabled} className="h-4 w-4" />
            <span className="hidden sm:inline">
              {soundEnabled ? "Sound On" : "Muted"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Hero & Showcase */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-10 sm:px-8">
        <section className="nb-card-lg animate-kagaz-in grid items-center gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
          <div className="text-left lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#1E1E24] bg-[#06D6A0] px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#1E1E24]" />
              <span>Multiplayer &amp; Bot Tabletop Rooms</span>
            </div>

            <h1 className="font-display mt-5 text-4xl leading-[1.08] font-bold tracking-tight text-[#1E1E24] sm:text-5xl dark:text-[#F8F9FA]">
              Pass the Notebook.{" "}
              <span className="inline-block rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[#1E1E24]">
                Play Live.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed font-medium text-[#3F3F46] sm:text-lg dark:text-[#B8C0D4]">
              Create a 4-letter room in one tap, challenge a 3-tier Bot solo or
              invite friends live, and play 7 classic pen-and-paper games.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onGetStarted()}
                className="nb-btn inline-flex items-center gap-2.5 rounded-2xl bg-[#FF6B6B] px-7 py-3.5 text-base font-extrabold text-[#1E1E24] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#118AB2]"
              >
                <span>Get Started</span>
                <span aria-hidden="true" className="text-lg">
                  -&gt;
                </span>
              </button>

              <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                No accounts needed. Ready up in seconds.
              </span>
            </div>
          </div>

          {/* Right Bespoke Stationery Hero Composition */}
          <div className="nb-panel flex items-center justify-center rounded-2xl p-4 lg:col-span-5">
            <HeroStationeryIllustration className="animate-kagaz-float h-auto w-full max-w-[330px]" />
          </div>
        </section>

        {/* 7 Hand-Crafted Game Cards */}
        <section aria-label="Available paper mini-games" className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              Pick a Game to Jump In
            </h2>
            <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1 text-xs font-extrabold text-[#1E1E24]">
              11 Modes Listed
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GAME_CATALOG.map((game, idx) => (
              <SpotlightCard
                key={game.id}
                title={game.title}
                subtitle={game.subtitle}
                meta={game.meta}
                accent={game.accent}
                staggerIndex={idx}
                underConstruction={Boolean(game.underConstruction)}
                mascot={<GameArtwork gameId={game.id} className="h-20 w-20" />}
                onClick={() => {
                  if (game.underConstruction) {
                    setTeacherModalOpen(true);
                  } else {
                    onGetStarted(game.id);
                  }
                }}
              />
            ))}
          </div>
        </section>

        <TeacherPreviewModal
          open={teacherModalOpen}
          onClose={() => {
            setTeacherModalOpen(false);
            onGetStarted();
          }}
        />

        {/* Feature Pills */}
        <ul
          aria-label="Kagaz party highlights"
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          {FEATURE_PILLS.map((pill) => (
            <li
              key={pill.label}
              className={`rounded-full border-2 border-[#1E1E24] px-4 py-1.5 text-xs font-extrabold shadow-[2px_2px_0px_#1E1E24] ${
                pill.color.includes("text-white") ? "" : "text-[#1E1E24]"
              } ${pill.color}`}
            >
              {pill.label}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
