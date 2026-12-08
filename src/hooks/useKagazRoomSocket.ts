"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOrCreateTabPlayerId } from "@/hooks/useKagazPreferences";
import type {
  BotDifficulty,
  ClientWsMessage,
  GameId,
  NpatAnswers,
  NpatCategory,
  RoomSnapshot,
  ScribbleStrokeSegment,
  ServerWsMessage,
} from "@/types/kagaz";

export type SocketConnectionState =
  | "connecting"
  | "connected"
  | "reconnecting";

/**
 * Manages a live browser WebSocket connection to `/ws` for real-time multiplayer
 * room creation, joining, ready-state synchronization, and host game switching.
 */
export function useKagazRoomSocket() {
  const [connectionState, setConnectionState] =
    useState<SocketConnectionState>("connecting");
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playerId] = useState<string>(() => getOrCreateTabPlayerId());

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const roomRef = useRef<RoomSnapshot | null>(null);
  const lastDisplayNameRef = useRef<string>("");
  const scribbleStrokeListenersRef = useRef<
    Set<(stroke: ScribbleStrokeSegment) => void>
  >(new Set());
  const scribbleClearListenersRef = useRef<Set<() => void>>(new Set());

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const sendMessage = useCallback((payload: ClientWsMessage): boolean => {
    const ws = socketRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError("WebSocket is reconnecting, please wait a moment and try again.");
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  useEffect(() => {
    let disposed = false;
    let attempt = 0;

    const clearTimers = () => {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }
    };

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        attempt = 0;
        setConnectionState("connected");
        setError(null);

        // If the tab was already inside a room prior to reconnect, re-attach automatically
        if (roomRef.current && lastDisplayNameRef.current) {
          ws.send(
            JSON.stringify({
              type: "join_room",
              code: roomRef.current.code,
              playerId,
              displayName: lastDisplayNameRef.current,
            } satisfies ClientWsMessage),
          );
        }

        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as ServerWsMessage;
          if (msg.type === "room_state") {
            setRoom(msg.room);
            setError(null);
          } else if (msg.type === "scribble_stroke") {
            for (const listener of scribbleStrokeListenersRef.current) {
              listener(msg.stroke);
            }
          } else if (msg.type === "scribble_clear") {
            for (const listener of scribbleClearListenersRef.current) {
              listener();
            }
          } else if (msg.type === "left_room") {
            setRoom(null);
          } else if (msg.type === "error") {
            setError(msg.message);
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onclose = () => {
        clearTimers();
        if (disposed) return;
        attempt += 1;
        setConnectionState("reconnecting");
        const delayMs = Math.min(2500, 350 * Math.pow(1.5, attempt));
        reconnectTimerRef.current = window.setTimeout(connect, delayMs);
      };

      ws.onerror = () => {
        // onclose handles reconnect backoff cleanly
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimers();
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [playerId]);

  const createRoom = useCallback(
    (displayName: string, gameId: GameId) => {
      const cleanName = displayName.trim();
      if (!cleanName) {
        setError("Enter a display name before creating a room.");
        return;
      }
      lastDisplayNameRef.current = cleanName;
      setError(null);
      sendMessage({
        type: "create_room",
        playerId,
        displayName: cleanName,
        gameId,
      });
    },
    [playerId, sendMessage],
  );

  const joinRoom = useCallback(
    (code: string, displayName: string) => {
      const cleanName = displayName.trim();
      const cleanCode = code.trim().toUpperCase();
      if (!cleanName) {
        setError("Enter a display name before joining a room.");
        return;
      }
      if (!/^[A-Z]{4}$/.test(cleanCode)) {
        setError("Enter a valid 4-letter room code (for example, ABCD).");
        return;
      }
      lastDisplayNameRef.current = cleanName;
      setError(null);
      sendMessage({
        type: "join_room",
        playerId,
        displayName: cleanName,
        code: cleanCode,
      });
    },
    [playerId, sendMessage],
  );

  const toggleReady = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "toggle_ready",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const selectGame = useCallback(
    (gameId: GameId) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "select_game",
        playerId,
        code: roomRef.current.code,
        gameId,
      });
    },
    [playerId, sendMessage],
  );

  const startMatch = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "start_match",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const returnToLobby = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "return_to_lobby",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const leaveRoom = useCallback(() => {
    if (!roomRef.current) {
      setRoom(null);
      return;
    }
    sendMessage({
      type: "leave_room",
      playerId,
      code: roomRef.current.code,
    });
    setRoom(null);
  }, [playerId, sendMessage]);

  const enterBingoSetup = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "enter_bingo_setup",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const setBingoBoard = useCallback(
    (board: (number | null)[]) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "set_bingo_board",
        playerId,
        code: roomRef.current.code,
        board,
      });
    },
    [playerId, sendMessage],
  );

  const callBingoNumber = useCallback(
    (number: number) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "call_bingo_number",
        playerId,
        code: roomRef.current.code,
        number,
      });
    },
    [playerId, sendMessage],
  );

  const bingoPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "bingo_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const npatStopLetter = useCallback(
    (letter?: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "npat_stop_letter",
        playerId,
        code: roomRef.current.code,
        letter,
      });
    },
    [playerId, sendMessage],
  );

  const npatUpdateAnswers = useCallback(
    (answers: NpatAnswers) => {
      if (!roomRef.current) return;
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "npat_update_answers",
          playerId,
          code: roomRef.current.code,
          answers,
        } satisfies ClientWsMessage),
      );
    },
    [playerId],
  );

  const npatFinishEarly = useCallback(
    (latestAnswers?: NpatAnswers) => {
      if (!roomRef.current) return;
      if (latestAnswers) {
        npatUpdateAnswers(latestAnswers);
      }
      sendMessage({
        type: "npat_finish_early",
        playerId,
        code: roomRef.current.code,
      });
    },
    [npatUpdateAnswers, playerId, sendMessage],
  );

  const npatToggleApproval = useCallback(
    (targetPlayerId: string, category: NpatCategory) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "npat_toggle_approval",
        playerId,
        code: roomRef.current.code,
        targetPlayerId,
        category,
      });
    },
    [playerId, sendMessage],
  );

  const npatNextRound = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "npat_next_round",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const npatPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "npat_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const subscribeScribbleCanvas = useCallback(
    (
      onStroke: (stroke: ScribbleStrokeSegment) => void,
      onClear: () => void,
    ) => {
      const strokeSet = scribbleStrokeListenersRef.current;
      const clearSet = scribbleClearListenersRef.current;
      strokeSet.add(onStroke);
      clearSet.add(onClear);
      return () => {
        strokeSet.delete(onStroke);
        clearSet.delete(onClear);
      };
    },
    [],
  );

  const scribblePickWord = useCallback(
    (word: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "scribble_pick_word",
        playerId,
        code: roomRef.current.code,
        word,
      });
    },
    [playerId, sendMessage],
  );

  const scribbleSendStroke = useCallback(
    (stroke: ScribbleStrokeSegment) => {
      if (!roomRef.current) return;
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "scribble_draw",
          playerId,
          code: roomRef.current.code,
          stroke,
        } satisfies ClientWsMessage),
      );
    },
    [playerId],
  );

  const scribbleClearCanvas = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "scribble_clear",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const scribbleSendChat = useCallback(
    (text: string) => {
      if (!roomRef.current) return;
      const clean = text.trim();
      if (!clean) return;
      sendMessage({
        type: "scribble_chat",
        playerId,
        code: roomRef.current.code,
        text: clean,
      });
    },
    [playerId, sendMessage],
  );

  const scribbleNextTurn = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "scribble_next_turn",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const scribblePlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "scribble_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const setBotOpponent = useCallback(
    (enabled: boolean, difficulty?: BotDifficulty) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "set_bot_opponent",
        playerId,
        code: roomRef.current.code,
        enabled,
        difficulty,
      });
    },
    [playerId, sendMessage],
  );

  const dotsDrawEdge = useCallback(
    (edgeId: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "dots_draw_edge",
        playerId,
        code: roomRef.current.code,
        edgeId,
      });
    },
    [playerId, sendMessage],
  );

  const dotsPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "dots_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  return {
    playerId,
    connectionState,
    room,
    error,
    clearError: () => setError(null),
    createRoom,
    joinRoom,
    toggleReady,
    selectGame,
    startMatch,
    setBotOpponent,
    returnToLobby,
    leaveRoom,
    enterBingoSetup,
    setBingoBoard,
    callBingoNumber,
    bingoPlayAgain,
    npatStopLetter,
    npatUpdateAnswers,
    npatFinishEarly,
    npatToggleApproval,
    npatNextRound,
    npatPlayAgain,
    subscribeScribbleCanvas,
    scribblePickWord,
    scribbleSendStroke,
    scribbleClearCanvas,
    scribbleSendChat,
    scribbleNextTurn,
    scribblePlayAgain,
    dotsDrawEdge,
    dotsPlayAgain,
  };
}
