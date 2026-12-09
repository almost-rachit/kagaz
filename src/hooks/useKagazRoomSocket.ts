"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOrCreateTabPlayerId } from "@/hooks/useKagazPreferences";
import type {
  BattleshipShipPlacement,
  BotDifficulty,
  ChessTimeControl,
  ClientWsMessage,
  GameId,
  NpatAnswers,
  NpatCategory,
  NpatTimestamps,
  RoomSnapshot,
  ScribbleStrokeSegment,
  ServerWsMessage,
  TruthDareVibe,
  UnoColor,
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
  const lastAvatarRef = useRef<{ avatarId: number; avatarColor: number }>({
    avatarId: 0,
    avatarColor: 0,
  });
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
              avatarId: lastAvatarRef.current.avatarId,
              avatarColor: lastAvatarRef.current.avatarColor,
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
    (
      displayName: string,
      gameId: GameId,
      avatarId?: number,
      avatarColor?: number,
      options?: {
        autoBot?: boolean;
        botDifficulty?: BotDifficulty;
        autoStart?: boolean;
      },
    ) => {
      const cleanName = displayName.trim();
      if (!cleanName) {
        setError("Enter a display name before creating a room.");
        return;
      }
      lastDisplayNameRef.current = cleanName;
      lastAvatarRef.current = {
        avatarId: avatarId ?? 0,
        avatarColor: avatarColor ?? 0,
      };
      setError(null);
      sendMessage({
        type: "create_room",
        playerId,
        displayName: cleanName,
        avatarId,
        avatarColor,
        gameId,
        autoBot: options?.autoBot,
        botDifficulty: options?.botDifficulty,
        autoStart: options?.autoStart,
      });
    },
    [playerId, sendMessage],
  );

  const joinRoom = useCallback(
    (
      code: string,
      displayName: string,
      avatarId?: number,
      avatarColor?: number,
    ) => {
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
      lastAvatarRef.current = {
        avatarId: avatarId ?? 0,
        avatarColor: avatarColor ?? 0,
      };
      setError(null);
      sendMessage({
        type: "join_room",
        playerId,
        displayName: cleanName,
        avatarId,
        avatarColor,
        code: cleanCode,
      });
    },
    [playerId, sendMessage],
  );

  const updateProfile = useCallback(
    (profile: {
      displayName?: string;
      avatarId?: number;
      avatarColor?: number;
    }) => {
      if (profile.displayName) lastDisplayNameRef.current = profile.displayName;
      if (typeof profile.avatarId === "number") {
        lastAvatarRef.current.avatarId = profile.avatarId;
      }
      if (typeof profile.avatarColor === "number") {
        lastAvatarRef.current.avatarColor = profile.avatarColor;
      }
      if (!roomRef.current) return;
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "update_profile",
          playerId,
          code: roomRef.current.code,
          displayName: profile.displayName?.trim() || undefined,
          avatarId: profile.avatarId,
          avatarColor: profile.avatarColor,
        } satisfies ClientWsMessage),
      );
    },
    [playerId],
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
    (answers: NpatAnswers, timestamps?: NpatTimestamps) => {
      if (!roomRef.current) return;
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "npat_update_answers",
          playerId,
          code: roomRef.current.code,
          answers,
          timestamps,
        } satisfies ClientWsMessage),
      );
    },
    [playerId],
  );

  const npatFinishEarly = useCallback(
    (latestAnswers?: NpatAnswers, latestTimestamps?: NpatTimestamps) => {
      if (!roomRef.current) return;
      if (latestAnswers) {
        npatUpdateAnswers(latestAnswers, latestTimestamps);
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

  const wordbombSubmit = useCallback(
    (word: string) => {
      if (!roomRef.current) return;
      const clean = word.trim();
      if (!clean) return;
      sendMessage({
        type: "wordbomb_submit",
        playerId,
        code: roomRef.current.code,
        word: clean,
      });
    },
    [playerId, sendMessage],
  );

  const wordbombPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "wordbomb_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const utttPlayMove = useCallback(
    (boardIdx: number, cellIdx: number) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "uttt_play_move",
        playerId,
        code: roomRef.current.code,
        boardIdx,
        cellIdx,
      });
    },
    [playerId, sendMessage],
  );

  const utttPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "uttt_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const battleshipSetFleet = useCallback(
    (ships: BattleshipShipPlacement[]) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "battleship_set_fleet",
        playerId,
        code: roomRef.current.code,
        ships,
      });
    },
    [playerId, sendMessage],
  );

  const battleshipFire = useCallback(
    (cellIdx: number) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "battleship_fire",
        playerId,
        code: roomRef.current.code,
        cellIdx,
      });
    },
    [playerId, sendMessage],
  );

  const battleshipPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "battleship_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const justchatSend = useCallback(
    (text: string) => {
      if (!roomRef.current) return;
      const clean = text.trim();
      if (!clean) return;
      sendMessage({
        type: "justchat_send",
        playerId,
        code: roomRef.current.code,
        text: clean,
      });
    },
    [playerId, sendMessage],
  );

  const justchatReact = useCallback(
    (messageId: string, emoji: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "justchat_react",
        playerId,
        code: roomRef.current.code,
        messageId,
        emoji,
      });
    },
    [playerId, sendMessage],
  );

  const justchatTyping = useCallback(
    (isTyping: boolean) => {
      if (!roomRef.current) return;
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "justchat_typing",
          playerId,
          code: roomRef.current.code,
          isTyping,
        } satisfies ClientWsMessage),
      );
    },
    [playerId],
  );

  const wordleGuess = useCallback(
    (word: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "wordle_guess",
        playerId,
        code: roomRef.current.code,
        word: word.trim().toUpperCase(),
      });
    },
    [playerId, sendMessage],
  );

  const wordleHint = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "wordle_hint",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const wordlePlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "wordle_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const truthdareSetVibe = useCallback(
    (vibe: TruthDareVibe) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "truthdare_set_vibe",
        playerId,
        code: roomRef.current.code,
        vibe,
      });
    },
    [playerId, sendMessage],
  );

  const truthdareSetParticipants = useCallback(
    (names: string[]) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "truthdare_set_participants",
        playerId,
        code: roomRef.current.code,
        names,
      });
    },
    [playerId, sendMessage],
  );

  const truthdareSpin = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "truthdare_spin",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const truthdarePickCard = useCallback(
    (kind: "truth" | "dare") => {
      if (!roomRef.current) return;
      sendMessage({
        type: "truthdare_pick_card",
        playerId,
        code: roomRef.current.code,
        kind,
      });
    },
    [playerId, sendMessage],
  );

  const truthdareAddCustom = useCallback(
    (kind: "truth" | "dare", text: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "truthdare_add_custom",
        playerId,
        code: roomRef.current.code,
        kind,
        text: text.trim(),
      });
    },
    [playerId, sendMessage],
  );

  const truthdareNextTurn = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "truthdare_next_turn",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const setUnoBotCount = useCallback(
    (count: 1 | 2 | 3) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "set_uno_bot_count",
        playerId,
        code: roomRef.current.code,
        count,
      });
    },
    [playerId, sendMessage],
  );

  const setChessTimeControl = useCallback(
    (timeControl: ChessTimeControl) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "set_chess_time_control",
        playerId,
        code: roomRef.current.code,
        timeControl,
      });
    },
    [playerId, sendMessage],
  );

  const contactSetWord = useCallback(
    (word?: string, random?: boolean) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "contact_set_word",
        playerId,
        code: roomRef.current.code,
        word,
        random,
      });
    },
    [playerId, sendMessage],
  );

  const contactSubmitClue = useCallback(
    (clueText: string, targetWord: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "contact_submit_clue",
        playerId,
        code: roomRef.current.code,
        clueText,
        targetWord,
      });
    },
    [playerId, sendMessage],
  );

  const contactTrigger = useCallback(
    (guessWord: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "contact_trigger",
        playerId,
        code: roomRef.current.code,
        guessWord,
      });
    },
    [playerId, sendMessage],
  );

  const contactWordmasterGuess = useCallback(
    (guessWord: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "contact_wordmaster_guess",
        playerId,
        code: roomRef.current.code,
        guessWord,
      });
    },
    [playerId, sendMessage],
  );

  const contactCrackSecret = useCallback(
    (guessWord: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "contact_crack_secret",
        playerId,
        code: roomRef.current.code,
        guessWord,
      });
    },
    [playerId, sendMessage],
  );

  const contactSurrender = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "contact_surrender",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const contactPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "contact_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const unoPlayCard = useCallback(
    (cardId: string, chosenColor?: UnoColor) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "uno_play_card",
        playerId,
        code: roomRef.current.code,
        cardId,
        chosenColor,
      });
    },
    [playerId, sendMessage],
  );

  const unoDrawCard = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "uno_draw_card",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const unoCallUno = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "uno_call_uno",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const unoCatch = useCallback(
    (targetPlayerId: string) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "uno_catch",
        playerId,
        code: roomRef.current.code,
        targetPlayerId,
      });
    },
    [playerId, sendMessage],
  );

  const unoPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "uno_play_again",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const chessMove = useCallback(
    (from: string, to: string, promotion?: "q" | "r" | "b" | "n") => {
      if (!roomRef.current) return;
      sendMessage({
        type: "chess_move",
        playerId,
        code: roomRef.current.code,
        from,
        to,
        promotion,
      });
    },
    [playerId, sendMessage],
  );

  const chessOfferDraw = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "chess_offer_draw",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const chessRespondDraw = useCallback(
    (accept: boolean) => {
      if (!roomRef.current) return;
      sendMessage({
        type: "chess_respond_draw",
        playerId,
        code: roomRef.current.code,
        accept,
      });
    },
    [playerId, sendMessage],
  );

  const chessResign = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "chess_resign",
      playerId,
      code: roomRef.current.code,
    });
  }, [playerId, sendMessage]);

  const chessPlayAgain = useCallback(() => {
    if (!roomRef.current) return;
    sendMessage({
      type: "chess_play_again",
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
    updateProfile,
    toggleReady,
    selectGame,
    startMatch,
    setBotOpponent,
    setUnoBotCount,
    setChessTimeControl,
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
    wordbombSubmit,
    wordbombPlayAgain,
    utttPlayMove,
    utttPlayAgain,
    battleshipSetFleet,
    battleshipFire,
    battleshipPlayAgain,
    justchatSend,
    justchatReact,
    justchatTyping,
    wordleGuess,
    wordleHint,
    wordlePlayAgain,
    truthdareSetVibe,
    truthdareSetParticipants,
    truthdareSpin,
    truthdarePickCard,
    truthdareAddCustom,
    truthdareNextTurn,
    contactSetWord,
    contactSubmitClue,
    contactTrigger,
    contactWordmasterGuess,
    contactCrackSecret,
    contactSurrender,
    contactPlayAgain,
    unoPlayCard,
    unoDrawCard,
    unoCallUno,
    unoCatch,
    unoPlayAgain,
    chessMove,
    chessOfferDraw,
    chessRespondDraw,
    chessResign,
    chessPlayAgain,
  };
}
