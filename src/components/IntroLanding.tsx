"use client";

import {
  GameArtwork,
  HeroStationeryIllustration,
  KagazBrandMark,
  SoundToggleIcon,
} from "@/components/KagazIllustrations";
import { SpotlightCard } from "@/components/SpotlightCard";
import { GAME_CATALOG } from "@/lib/games";
import type { GameId } from "@/types/kagaz";

interface IntroLandingProps {
  onGetStarted: (selectedGame?: GameId) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const FEATURE_PILLS = [
  { label: "4 Tabletop Classics", color: "bg-[#FFD166]" },
  { label: "4-Letter Room Codes", color: "bg-[#06D6A0]" },
  { label: "Instant Live Sync", color: "bg-[#FF6B6B]" },
  { label: "Zero Sign-Up", color: "bg-[#FFFFFF]" },
] as const;

/**
 * Playful tabletop onboarding screen over the large-scale math-notebook grid.
 */
export function IntroLanding({
  onGetStarted,
  soundEnabled,
  onToggleSound,
}: IntroLandingProps) {
  return (
    <div className="kagaz-notebook-grid flex min-h-dvh flex-col text-[#1E1E24]">
      {/* Header Bar */}
      <header className="flex h-20 w-full items-center justify-between border-b-[2.5px] border-[#1E1E24] bg-[#FFFFFF]/90 px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <KagazBrandMark className="h-10 w-10" />
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-[#1E1E24]">
              Kagaz
            </span>
            <span className="hidden rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase sm:inline-block">
              Paper Party Hub
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
          className="nb-btn-sm inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
        >
          <SoundToggleIcon enabled={soundEnabled} className="h-4 w-4" />
          <span>{soundEnabled ? "Sound On" : "Muted"}</span>
        </button>
      </header>

      {/* Main Hero & Showcase */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-10 sm:px-8">
        <section className="nb-card-lg animate-kagaz-in grid items-center gap-8 rounded-3xl bg-white p-6 sm:p-10 lg:grid-cols-12">
          {/* Left Hero Copy + CTA */}
          <div className="text-left lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#1E1E24] bg-[#06D6A0] px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#1E1E24]" />
              <span>Real-Time Tabletop Rooms</span>
            </div>

            <h1 className="font-display mt-5 text-4xl leading-[1.05] font-bold tracking-tight text-[#1E1E24] sm:text-5xl">
              Pass the Notebook.{" "}
              <span className="inline-block rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5">
                Play Live.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed font-medium text-[#3F3F46] sm:text-lg">
              Spin up a 4-letter room in one tap, invite your friends, pick a
              classic pen-and-paper game, and start doodling or guessing right
              away.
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

              <span className="text-xs font-bold text-[#4A4A55]">
                No accounts needed. Ready up in seconds.
              </span>
            </div>
          </div>

          {/* Right Bespoke Stationery Hero Composition */}
          <div className="flex items-center justify-center rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#FAF8F5] p-4 shadow-[4px_4px_0px_#1E1E24] lg:col-span-5">
            <HeroStationeryIllustration className="animate-kagaz-float h-auto w-full max-w-[330px]" />
          </div>
        </section>

        {/* 4 Hand-Crafted Game Cards */}
        <section
          aria-label="Available paper mini-games"
          className="mt-10"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1E1E24]">
              Pick a Game to Jump In
            </h2>
            <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1 text-xs font-extrabold text-[#1E1E24]">
              4 Games Ready
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {GAME_CATALOG.map((game) => (
              <SpotlightCard
                key={game.id}
                title={game.title}
                subtitle={game.subtitle}
                meta={game.meta}
                accent={game.accent}
                mascot={<GameArtwork gameId={game.id} className="h-20 w-20" />}
                onClick={() => onGetStarted(game.id)}
              />
            ))}
          </div>
        </section>

        {/* Feature Pills */}
        <ul
          aria-label="Kagaz party highlights"
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          {FEATURE_PILLS.map((pill) => (
            <li
              key={pill.label}
              className={`rounded-full border-2 border-[#1E1E24] px-4 py-1.5 text-xs font-extrabold text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24] ${pill.color}`}
            >
              {pill.label}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
