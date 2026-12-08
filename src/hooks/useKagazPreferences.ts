"use client";

import { useCallback, useSyncExternalStore } from "react";

const SOUND_STORAGE_KEY = "kagaz:sound";
const SOUND_CHANGE_EVENT = "kagaz-sound-change";
const NAME_STORAGE_KEY = "kagaz:display-name";
const NAME_CHANGE_EVENT = "kagaz-name-change";
const TAB_PLAYER_ID_KEY = "kagaz:tab-player-id";

function subscribeWindowEvents(
  customEventName: string,
  callback: () => void,
): () => void {
  window.addEventListener(customEventName, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(customEventName, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSoundSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function getSoundServerSnapshot(): boolean {
  return true;
}

/**
 * Synchronizes tabletop sound-effects preference in localStorage across tabs.
 */
export function useSoundPreference() {
  const soundEnabled = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(SOUND_CHANGE_EVENT, cb), []),
    getSoundSnapshot,
    getSoundServerSnapshot,
  );

  const toggleSound = useCallback(() => {
    const next = !getSoundSnapshot();
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(SOUND_CHANGE_EVENT));
    if (next) {
      playPlayfulChime("pop", true);
    }
  }, []);

  return { soundEnabled, toggleSound };
}

/**
 * Plays a lightweight Web Audio API chime when sound effects are enabled.
 */
export function playPlayfulChime(
  kind: "pop" | "ding" | "win",
  force = false,
) {
  if (typeof window === "undefined") return;
  if (!force && !getSoundSnapshot()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      kind === "win"
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === "ding"
          ? [659.25, 880]
          : [440, 587.33];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.08, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.15);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore audio context restrictions
  }
}

function getDisplayNameSnapshot(): string {
  try {
    return window.localStorage.getItem(NAME_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getDisplayNameServerSnapshot(): string {
  return "";
}

/**
 * Persists the player's last display name locally in browser localStorage.
 */
export function useDisplayNamePreference() {
  const savedDisplayName = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(NAME_CHANGE_EVENT, cb), []),
    getDisplayNameSnapshot,
    getDisplayNameServerSnapshot,
  );

  const persistDisplayName = useCallback((name: string) => {
    try {
      if (name.trim()) {
        window.localStorage.setItem(NAME_STORAGE_KEY, name);
      } else {
        window.localStorage.removeItem(NAME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(NAME_CHANGE_EVENT));
  }, []);

  return { savedDisplayName, persistDisplayName };
}

/**
 * Generates or retrieves a stable per-tab player ID in sessionStorage so multiple
 * tabs on the same browser can join rooms concurrently as independent players.
 */
export function getOrCreateTabPlayerId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.sessionStorage.getItem(TAB_PLAYER_ID_KEY);
    if (existing && existing.length >= 4) return existing;
    const generated = `ply_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    window.sessionStorage.setItem(TAB_PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return `ply_${Math.random().toString(36).slice(2, 12)}`;
  }
}
