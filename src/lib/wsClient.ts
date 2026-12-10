"use client";

import type { ClientWsMessage, ServerWsMessage } from "@/types/kagaz";

export type SocketConnectionState =
  | "connecting"
  | "connected"
  | "reconnecting";

export interface WsClientListener {
  onStateChange: (state: SocketConnectionState) => void;
  onMessage: (msg: ServerWsMessage) => void;
  onOpenReconnect?: (ws: WebSocket) => void;
}

interface QueuedPayload {
  raw: string;
  timeoutId: number;
}

const CONNECT_QUEUE_TIMEOUT_MS = 5000;
const HEARTBEAT_INTERVAL_MS = 25000;

let sharedWs: WebSocket | null = null;
let currentState: SocketConnectionState = "connecting";
let reconnectTimer: number | null = null;
let pingTimer: number | null = null;
let reconnectAttempt = 0;
let pendingQueue: QueuedPayload[] = [];
const listeners = new Set<WsClientListener>();

function resolveWsUrl(): string {
  const custom = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (custom) return custom;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

function setState(next: SocketConnectionState) {
  if (currentState === next) return;
  currentState = next;
  for (const listener of listeners) {
    listener.onStateChange(next);
  }
}

function clearTimers() {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (pingTimer !== null) {
    window.clearInterval(pingTimer);
    pingTimer = null;
  }
}

function flushPendingQueue(ws: WebSocket) {
  if (ws.readyState !== WebSocket.OPEN || pendingQueue.length === 0) return;
  const batch = pendingQueue;
  pendingQueue = [];
  for (const item of batch) {
    window.clearTimeout(item.timeoutId);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(item.raw);
    }
  }
}

/**
 * Ensures one singleton WebSocket connection exists across React renders & Strict Mode remounts.
 */
export function ensureWsConnected(): WebSocket | null {
  if (typeof window === "undefined") return null;

  if (
    sharedWs &&
    (sharedWs.readyState === WebSocket.OPEN ||
      sharedWs.readyState === WebSocket.CONNECTING)
  ) {
    return sharedWs;
  }

  clearTimers();
  setState(reconnectAttempt === 0 ? "connecting" : "reconnecting");

  const ws = new WebSocket(resolveWsUrl());
  sharedWs = ws;

  ws.onopen = () => {
    if (sharedWs !== ws) return;
    reconnectAttempt = 0;
    setState("connected");

    for (const listener of listeners) {
      listener.onOpenReconnect?.(ws);
    }

    flushPendingQueue(ws);

    pingTimer = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ping" }));
      }
    }, HEARTBEAT_INTERVAL_MS);
  };

  ws.onmessage = (event) => {
    if (sharedWs !== ws) return;
    try {
      const parsed = JSON.parse(String(event.data)) as ServerWsMessage;
      for (const listener of listeners) {
        listener.onMessage(parsed);
      }
    } catch {
      // Ignore malformed JSON frames cleanly
    }
  };

  ws.onclose = () => {
    if (sharedWs !== ws) return;
    sharedWs = null;
    clearTimers();
    setState("reconnecting");
    reconnectAttempt += 1;
    const delayMs = Math.min(5000, 750 * 1.6 ** Math.min(reconnectAttempt - 1, 4));
    reconnectTimer = window.setTimeout(() => {
      ensureWsConnected();
    }, delayMs);
  };

  ws.onerror = () => {
    // Allow onclose to drive clean reconnect without dropping client state
  };

  return ws;
}

/**
 * Opens the singleton socket on demand. Offline (Bot) mode never calls this,
 * so no WebSocket is created until a real online action needs it.
 */
export function connectWsClient(): WebSocket | null {
  return ensureWsConnected();
}

/**
 * Subscribes a React hook to singleton WebSocket lifecycle events without tearing down the socket on unmount.
 * Pass `connect: false` for Offline (Bot) mode so subscription never opens a socket.
 */
export function subscribeWsClient(
  listener: WsClientListener,
  options?: { connect?: boolean },
): () => void {
  listeners.add(listener);
  const shouldConnect = options?.connect !== false;
  const ws = shouldConnect ? ensureWsConnected() : null;
  if (ws && ws.readyState === WebSocket.OPEN) {
    listener.onStateChange("connected");
  } else {
    listener.onStateChange(currentState);
  }
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Drops queued online payloads so a stale create_room or join_room frame is never
 * delivered after the player already left or switched to Offline (Bot) mode.
 */
export function clearPendingWsQueue(): void {
  for (const item of pendingQueue) {
    window.clearTimeout(item.timeoutId);
  }
  pendingQueue = [];
}

/**
 * Sends a payload immediately if OPEN, or queues it until onopen fires (5s fallback timeout).
 */
export function sendWsPayload(
  payload: ClientWsMessage,
  onTimeoutOrError?: (message: string) => void,
): boolean {
  const ws = ensureWsConnected();
  const raw = JSON.stringify(payload);

  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(raw);
    return true;
  }

  const timeoutId = window.setTimeout(() => {
    pendingQueue = pendingQueue.filter((entry) => entry.timeoutId !== timeoutId);
    onTimeoutOrError?.(
      "Could not reach multiplayer server within 5 seconds. Try Offline (Bot) mode or retry.",
    );
  }, CONNECT_QUEUE_TIMEOUT_MS);

  pendingQueue.push({ raw, timeoutId });
  return true;
}

export function getWsConnectionState(): SocketConnectionState {
  return currentState;
}
