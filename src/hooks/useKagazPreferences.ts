"use client";

import { useCallback, useSyncExternalStore } from "react";
import { playSound, SOUND_STORAGE_KEY } from "@/lib/soundEngine";
import type { BotDifficulty } from "@/types/kagaz";

const SOUND_CHANGE_EVENT = "kagaz-sound-change";
const THEME_STORAGE_KEY = "kagaz:theme";
const THEME_CHANGE_EVENT = "kagaz-theme-change";
const NAME_STORAGE_KEY = "kagaz:display-name";
const NAME_CHANGE_EVENT = "kagaz-name-change";
const AVATAR_STORAGE_KEY = "kagaz:avatar";
const AVATAR_CHANGE_EVENT = "kagaz-avatar-change";
const PLAY_MODE_STORAGE_KEY = "kagaz:play-mode";
const PLAY_MODE_CHANGE_EVENT = "kagaz-play-mode-change";
const BOT_DIFF_STORAGE_KEY = "kagaz:bot-difficulty";
const BOT_DIFF_CHANGE_EVENT = "kagaz-bot-diff-change";
const TAB_PLAYER_ID_KEY = "kagaz:tab-player-id";

export type PlayMode = "online" | "offline";

export interface AvatarSelection {
  avatarId: number;
  avatarColor: number;
}

const DEFAULT_AVATAR_JSON = '{"avatarId":0,"avatarColor":0}';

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

/**
 * Re-reads every persisted preference after hydration. The server cannot read
 * localStorage, so the first client render uses the server defaults. This nudge
 * makes the UI show the saved theme, mode and name without a page reload.
 */
export function refreshPreferenceStores() {
  if (typeof window === "undefined") return;
  const events = [
    SOUND_CHANGE_EVENT,
    THEME_CHANGE_EVENT,
    NAME_CHANGE_EVENT,
    AVATAR_CHANGE_EVENT,
    PLAY_MODE_CHANGE_EVENT,
    BOT_DIFF_CHANGE_EVENT,
  ];
  for (const eventName of events) {
    window.dispatchEvent(new Event(eventName));
  }
}

function getThemeSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getThemeServerSnapshot(): boolean {
  return false;
}

/**
 * Synchronizes Light / Dark theme class and localStorage preference across tabs.
 */
export function useThemePreference() {
  const isDark = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(THEME_CHANGE_EVENT, cb), []),
    getThemeSnapshot,
    getThemeServerSnapshot,
  );

  const toggleTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        THEME_STORAGE_KEY,
        nextDark ? "dark" : "light",
      );
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    playSound("penClick");
  }, []);

  return { isDark, toggleTheme };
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
      playSound("ding", true);
    }
  }, []);

  return { soundEnabled, toggleSound };
}

/**
 * Backward-compatible wrapper routing legacy chimes through procedural soundEngine.
 */
export function playPlayfulChime(
  kind: "pop" | "ding" | "win",
  force = false,
) {
  playSound(kind === "win" ? "victoryChord" : kind === "ding" ? "ding" : "penClick", force);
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
 * Persists the player's last display name cleanly in localStorage.
 */
export function useDisplayNamePreference() {
  const displayName = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(NAME_CHANGE_EVENT, cb), []),
    getDisplayNameSnapshot,
    getDisplayNameServerSnapshot,
  );

  const setDisplayName = useCallback((nextName: string) => {
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, nextName);
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(NAME_CHANGE_EVENT));
  }, []);

  return {
    savedDisplayName: displayName,
    persistDisplayName: setDisplayName,
  };
}

function getAvatarSnapshotRaw(): string {
  try {
    const raw = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR_JSON;
    const parsed = JSON.parse(raw) as Partial<AvatarSelection>;
    const avatarId =
      typeof parsed.avatarId === "number" && parsed.avatarId >= 0 && parsed.avatarId <= 7
        ? Math.floor(parsed.avatarId)
        : 0;
    const avatarColor =
      typeof parsed.avatarColor === "number" &&
      parsed.avatarColor >= 0 &&
      parsed.avatarColor <= 4
        ? Math.floor(parsed.avatarColor)
        : 0;
    return JSON.stringify({ avatarId, avatarColor });
  } catch {
    return DEFAULT_AVATAR_JSON;
  }
}

function getAvatarServerSnapshotRaw(): string {
  return DEFAULT_AVATAR_JSON;
}

/**
 * Persists selected doodle avatar (0..7) and ink border color (0..4) in localStorage.
 */
export function useAvatarPreference() {
  const raw = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(AVATAR_CHANGE_EVENT, cb), []),
    getAvatarSnapshotRaw,
    getAvatarServerSnapshotRaw,
  );
  const parsed = JSON.parse(raw) as AvatarSelection;

  const setAvatar = useCallback((avatarId: number, avatarColor: number) => {
    const clean: AvatarSelection = {
      avatarId: ((avatarId % 8) + 8) % 8,
      avatarColor: ((avatarColor % 5) + 5) % 5,
    };
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(AVATAR_CHANGE_EVENT));
  }, []);

  const cycleAvatar = useCallback(() => {
    const current = JSON.parse(getAvatarSnapshotRaw()) as AvatarSelection;
    setAvatar((current.avatarId + 1) % 8, current.avatarColor);
    playSound("penClick");
  }, [setAvatar]);

  const cycleAvatarColor = useCallback(() => {
    const current = JSON.parse(getAvatarSnapshotRaw()) as AvatarSelection;
    setAvatar(current.avatarId, (current.avatarColor + 1) % 5);
    playSound("penClick");
  }, [setAvatar]);

  return {
    avatarId: parsed.avatarId,
    avatarColor: parsed.avatarColor,
    setAvatar,
    cycleAvatar,
    cycleAvatarColor,
  };
}

/**
 * Returns a stable per-tab player ID in sessionStorage so two tabs in the same
 * browser behave as two separate multiplayer players when testing locally.
 */
export function getOrCreateTabPlayerId(): string {
  if (typeof window === "undefined") return "player_ssr";
  try {
    const existing = window.sessionStorage.getItem(TAB_PLAYER_ID_KEY);
    if (existing) return existing;
    const created = `p_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
    window.sessionStorage.setItem(TAB_PLAYER_ID_KEY, created);
    return created;
  } catch {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getPlayModeSnapshot(): PlayMode {
  try {
    return window.localStorage.getItem(PLAY_MODE_STORAGE_KEY) === "offline"
      ? "offline"
      : "online";
  } catch {
    return "online";
  }
}

function getPlayModeServerSnapshot(): PlayMode {
  return "online";
}

/**
 * Persists global Online (Friends) vs Offline (Bot) mode in localStorage.
 */
export function usePlayModePreference() {
  const playMode = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(PLAY_MODE_CHANGE_EVENT, cb), []),
    getPlayModeSnapshot,
    getPlayModeServerSnapshot,
  );

  const setPlayMode = useCallback((next: PlayMode) => {
    try {
      window.localStorage.setItem(PLAY_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(PLAY_MODE_CHANGE_EVENT));
  }, []);

  const togglePlayMode = useCallback(() => {
    const next: PlayMode =
      getPlayModeSnapshot() === "online" ? "offline" : "online";
    setPlayMode(next);
    playSound("penClick");
    return next;
  }, [setPlayMode]);

  return { playMode, setPlayMode, togglePlayMode };
}

function getBotDifficultySnapshot(): BotDifficulty {
  try {
    const raw = window.localStorage.getItem(BOT_DIFF_STORAGE_KEY);
    if (raw === "beginner" || raw === "medium" || raw === "pro") return raw;
    return "medium";
  } catch {
    return "medium";
  }
}

function getBotDifficultyServerSnapshot(): BotDifficulty {
  return "medium";
}

/**
 * Persists global Bot difficulty tier (defaulting to Medium) in localStorage.
 */
export function useBotDifficultyPreference() {
  const botDifficulty = useSyncExternalStore(
    useCallback((cb) => subscribeWindowEvents(BOT_DIFF_CHANGE_EVENT, cb), []),
    getBotDifficultySnapshot,
    getBotDifficultyServerSnapshot,
  );

  const setBotDifficulty = useCallback((next: BotDifficulty) => {
    try {
      window.localStorage.setItem(BOT_DIFF_STORAGE_KEY, next);
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(BOT_DIFF_CHANGE_EVENT));
  }, []);

  return { botDifficulty, setBotDifficulty };
}
