"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IntroLanding } from "@/components/IntroLanding";
import {
  playPlayfulChime,
  refreshPreferenceStores,
  useSoundPreference,
  useThemePreference,
} from "@/hooks/useKagazPreferences";
import type { GameId } from "@/types/kagaz";

const ONBOARDED_KEY = "kagaz_onboarded";

/**
 * Hydration-safe onboarding gate for `/`.
 * Reads `localStorage` strictly after mount so returning visitors bypass the
 * landing screen and go straight to `/lobby` without React hydration mismatches.
 */
export function KagazRootShell() {
  const router = useRouter();
  const { isDark, toggleTheme } = useThemePreference();
  const { soundEnabled, toggleSound } = useSoundPreference();
  const [showIntro, setShowIntro] = useState<boolean | null>(null);

  useEffect(() => {
    refreshPreferenceStores();

    let isOnboarded = false;
    try {
      isOnboarded = window.localStorage.getItem(ONBOARDED_KEY) === "true";
    } catch {
      isOnboarded = false;
    }

    if (isOnboarded) {
      router.replace("/lobby");
      return;
    }

    queueMicrotask(() => {
      setShowIntro(true);
    });
  }, [router]);

  const handleGetStarted = useCallback(
    (selectedGame?: GameId) => {
      playPlayfulChime("pop");
      try {
        window.localStorage.setItem(ONBOARDED_KEY, "true");
      } catch {
        // Ignore storage access issues
      }
      const target = selectedGame ? `/lobby?game=${selectedGame}` : "/lobby";
      router.push(target);
    },
    [router],
  );

  if (!showIntro) {
    return (
      <div
        aria-hidden="true"
        className="kagaz-notebook-grid min-h-dvh w-full"
      />
    );
  }

  return (
    <IntroLanding
      onGetStarted={handleGetStarted}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      soundEnabled={soundEnabled}
      onToggleSound={toggleSound}
    />
  );
}
