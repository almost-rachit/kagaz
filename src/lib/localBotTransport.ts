"use client";

import { createRoomStore } from "@/server/room-store.mjs";
import type { ClientWsMessage, ServerWsMessage } from "@/types/kagaz";

interface LocalSocketLike {
  readyState: number;
  send: (rawData: string) => void;
}

interface RoomStoreInstance {
  handleMessage: (socket: LocalSocketLike, rawData: string) => void;
  detachSocket: (socket: LocalSocketLike) => void;
  getRoomCount: () => number;
}

type LocalListener = (msg: ServerWsMessage) => void;

const localListeners = new Set<LocalListener>();
let localStore: RoomStoreInstance | null = null;

const localSocket: LocalSocketLike = {
  readyState: 1,
  send(rawData: string) {
    try {
      const parsed = JSON.parse(rawData) as ServerWsMessage;
      for (const listener of localListeners) {
        listener(parsed);
      }
    } catch {
      // Ignore malformed local payload
    }
  },
};

function getLocalStore(): RoomStoreInstance {
  if (!localStore) {
    localStore = (createRoomStore as unknown as () => RoomStoreInstance)();
  }
  return localStore;
}

/**
 * Subscribes to synchronous and timer-driven state updates from the in-memory Offline Bot engine.
 */
export function subscribeLocalBotEvents(listener: LocalListener): () => void {
  localListeners.add(listener);
  return () => {
    localListeners.delete(listener);
  };
}

/**
 * Dispatches any game action directly into the local browser room engine with zero WebSocket dependency.
 */
export function sendLocalBotPayload(payload: ClientWsMessage): void {
  getLocalStore().handleMessage(localSocket, JSON.stringify(payload));
}

/**
 * Immediately tears down any active local Bot room and cancels all timers, clocks, and bot turns.
 */
export function resetLocalBotSession(): void {
  if (!localStore) return;
  localStore.detachSocket(localSocket);
}
