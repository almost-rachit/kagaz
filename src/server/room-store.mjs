import { z } from "zod";
import {
  countPlacedNumbers,
  createEmptyBingoBoard,
  getCompletedBingoLines,
  isValidCompleteBingoBoard,
  isValidPartialBingoBoard,
} from "./bingo-engine.mjs";
import {
  getBotDelayMs,
  getBotProfile,
  getBotReaction,
  generateNpatBotPlan,
  pickBingoBotNumber,
  pickDotsBotEdge,
  pickScribbleBotGuess,
  pickScribbleBotWordAndStrokes,
} from "./bot-engine.mjs";
import {
  createEmptyBoxOwners,
  DOTS_GRID_SIZE,
  evaluateDotsMove,
  isValidDotsEdge,
} from "./dots-engine.mjs";
import {
  buildInitialApprovals,
  computeNpatRoundScores,
  createEmptyNpatAnswers,
  getRemainingLetters,
  NPAT_GRACE_SECONDS,
  NPAT_MAX_ROUNDS,
  NPAT_WRITING_SECONDS,
} from "./npat-engine.mjs";
import {
  computeScribbleGuesserPoints,
  maskWordAsUnderscores,
  normalizeGuess,
  pickThreeRandomWords,
  pickThreeRandomWordsForBot,
  SCRIBBLE_DRAW_SECONDS,
  SCRIBBLE_DRAWER_BONUS_PER_GUESS,
  SCRIBBLE_ROUNDS,
  SCRIBBLE_TURN_END_SECONDS,
} from "./scribble-engine.mjs";

const GAME_IDS = ["bingo", "npat", "scribble", "dots"];
const BOT_DIFFICULTIES = ["beginner", "medium", "pro"];
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1, "Enter a display name.").max(24),
    gameId: z.enum(GAME_IDS),
  }),
  z.object({
    type: z.literal("join_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1, "Enter a display name.").max(24),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}$/, "Room code must be 4 letters."),
  }),
  z.object({
    type: z.literal("toggle_ready"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("select_game"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    gameId: z.enum(GAME_IDS),
  }),
  z.object({
    type: z.literal("start_match"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("set_bot_opponent"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    enabled: z.boolean(),
    difficulty: z.enum(BOT_DIFFICULTIES).optional(),
  }),
  z.object({
    type: z.literal("enter_bingo_setup"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("set_bingo_board"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    board: z.array(z.number().int().min(1).max(25).nullable()).length(25),
  }),
  z.object({
    type: z.literal("call_bingo_number"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    number: z.number().int().min(1).max(25),
  }),
  z.object({
    type: z.literal("bingo_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("enter_npat"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("npat_stop_letter"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    letter: z.string().trim().toUpperCase().length(1).optional(),
  }),
  z.object({
    type: z.literal("npat_update_answers"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    answers: z.object({
      name: z.string().max(40),
      place: z.string().max(40),
      animal: z.string().max(40),
      thing: z.string().max(40),
    }),
  }),
  z.object({
    type: z.literal("npat_finish_early"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("npat_toggle_approval"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    targetPlayerId: z.string().min(4).max(64),
    category: z.enum(["name", "place", "animal", "thing"]),
  }),
  z.object({
    type: z.literal("npat_next_round"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("npat_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("scribble_pick_word"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    word: z.string().trim().min(1).max(32),
  }),
  z.object({
    type: z.literal("scribble_draw"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    stroke: z.object({
      x0: z.number().min(0).max(720),
      y0: z.number().min(0).max(450),
      x1: z.number().min(0).max(720),
      y1: z.number().min(0).max(450),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      size: z.number().min(1).max(40),
      isEraser: z.boolean(),
    }),
  }),
  z.object({
    type: z.literal("scribble_clear"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("scribble_chat"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    text: z.string().trim().min(1).max(120),
  }),
  z.object({
    type: z.literal("scribble_next_turn"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("scribble_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("dots_draw_edge"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    edgeId: z.string().regex(/^[hv]:[0-4]:[0-4]$/),
  }),
  z.object({
    type: z.literal("dots_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("return_to_lobby"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("leave_room"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("ping"),
  }),
]);

const MAX_PLAYERS_BY_GAME = {
  bingo: 8,
  npat: 8,
  scribble: 8,
  dots: 4,
};

function generateRandomBingoBoardServer() {
  const nums = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

/**
 * In-memory multiplayer & single-player Bot room manager backed by WebSockets.
 * Handles 4-letter rooms, Play vs Bot toggling across 3 difficulty tiers,
 * 5x5 Bingo, Name Place Animal Thing, Scribble, and Dots & Boxes.
 */
export function createRoomStore() {
  const rooms = new Map();
  const socketIndex = new Map();

  function generateCode() {
    for (let attempt = 0; attempt < 100; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!rooms.has(code)) return code;
    }
    throw new Error("Unable to allocate a unique room code.");
  }

  function clearNpatTimer(room) {
    if (room?.npatTimer) {
      clearTimeout(room.npatTimer);
      room.npatTimer = null;
    }
  }

  function clearScribbleTimers(room) {
    if (room?.scribbleTimer) {
      clearTimeout(room.scribbleTimer);
      room.scribbleTimer = null;
    }
    if (room?.scribbleHintTimers) {
      for (const h of room.scribbleHintTimers) clearTimeout(h);
      room.scribbleHintTimers = [];
    }
  }

  function clearBotTimers(room) {
    if (room?.botTimers) {
      for (const handle of room.botTimers) {
        clearTimeout(handle);
        clearInterval(handle);
      }
      room.botTimers.clear();
    }
    if (room?.botConfig) {
      room.botConfig.isThinking = false;
    }
  }

  function clearAllRoomTimers(room) {
    clearNpatTimer(room);
    clearScribbleTimers(room);
    clearBotTimers(room);
  }

  function registerBotTimeout(room, delayMs, fn) {
    const handle = setTimeout(() => {
      room.botTimers?.delete(handle);
      if (!rooms.has(room.code)) return;
      fn();
    }, delayMs);
    room.botTimers.add(handle);
    return handle;
  }

  function setBotReaction(room, event) {
    if (!room?.botConfig?.enabled) return;
    room.botConfig.reaction = getBotReaction(event);
    room.botConfig.reactionId = (room.botConfig.reactionId ?? 0) + 1;
  }

  function clearBotPlayerMembers(room) {
    room.players = room.players.filter((p) => !p.isBot);
    room.botConfig = null;
  }

  function resetPlayerMatchFields(member) {
    member.isReady = Boolean(member.isBot);
    member.bingoBoard = createEmptyBingoBoard();
    member.npatScore = 0;
    member.npatAnswers = createEmptyNpatAnswers();
    member.npatDone = false;
    member.scribbleScore = 0;
    member.dotsScore = 0;
  }

  function appendScribbleMessage(room, message) {
    if (!room?.scribble) return;
    room.scribble.messages.push(message);
    if (room.scribble.messages.length > 100) {
      room.scribble.messages = room.scribble.messages.slice(-100);
    }
  }

  function transitionNpatToScoring(room) {
    if (!room || room.status !== "npat_writing" || !room.npat) return;
    clearNpatTimer(room);
    clearBotTimers(room);
    room.status = "npat_scoring";
    room.npat.writingEndsAt = null;
    room.npat.approvals = buildInitialApprovals(
      room.players,
      room.npat.currentLetter,
    );

    if (room.botConfig?.enabled) {
      const { roundTotals } = computeNpatRoundScores(
        room.players,
        room.npat.approvals,
      );
      const botTotal = roundTotals[room.botConfig.botPlayerId] ?? 0;
      const maxHuman = Math.max(
        0,
        ...room.players
          .filter((p) => !p.isBot)
          .map((p) => roundTotals[p.playerId] ?? 0),
      );
      if (botTotal > maxHuman) setBotReaction(room, "scored");
      else if (maxHuman > botTotal) setBotReaction(room, "lost_round");
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function scheduleNpatWritingEnd(room, delayMs) {
    clearNpatTimer(room);
    room.npatTimer = setTimeout(() => {
      transitionNpatToScoring(room);
    }, delayMs);
  }

  function transitionScribbleToTurnEnd(room, summaryPrefix) {
    if (!room || room.status !== "scribble_drawing" || !room.scribble) return;
    clearScribbleTimers(room);
    clearBotTimers(room);
    const word = room.scribble.word ?? "";
    room.status = "scribble_turn_end";
    room.scribble.drawingEndsAt = null;
    appendScribbleMessage(room, {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "system",
      playerId: null,
      displayName: "Kagaz",
      text: `${summaryPrefix} The word was ${word}.`,
      timestamp: new Date().toISOString(),
    });
    const turnEndMs = SCRIBBLE_TURN_END_SECONDS * 1000;
    room.scribble.turnEndEndsAt = Date.now() + turnEndMs;
    room.scribbleTimer = setTimeout(() => {
      advanceScribbleTurn(room);
    }, turnEndMs);
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function advanceScribbleTurn(room) {
    if (!room || room.status !== "scribble_turn_end" || !room.scribble) return;
    clearScribbleTimers(room);
    clearBotTimers(room);
    const scribble = room.scribble;

    if (scribble.turnIndex + 1 < room.players.length) {
      scribble.turnIndex += 1;
    } else if (scribble.round < scribble.maxRounds) {
      scribble.round += 1;
      scribble.turnIndex = 0;
    } else {
      let topScore = -1;
      for (const member of room.players) {
        if ((member.scribbleScore ?? 0) > topScore) {
          topScore = member.scribbleScore ?? 0;
        }
      }
      scribble.winnerIds = room.players
        .filter((member) => (member.scribbleScore ?? 0) === topScore)
        .map((member) => member.playerId);
      scribble.turnEndEndsAt = null;
      room.status = "scribble_finished";
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          scribble.winnerIds.includes(room.botConfig.botPlayerId)
            ? "won_round"
            : "lost_round",
        );
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    scribble.turnNumber += 1;
    scribble.drawerIndex = scribble.turnIndex;
    const nextDrawer =
      room.players[scribble.drawerIndex % room.players.length] ?? room.players[0];
    scribble.word = null;
    scribble.wordChoices = nextDrawer?.isBot
      ? pickThreeRandomWordsForBot(scribble.usedWords)
      : pickThreeRandomWords(scribble.usedWords);
    scribble.revealedIndices = [];
    scribble.drawingEndsAt = null;
    scribble.turnEndEndsAt = null;
    scribble.guessedPlayerIds = [];
    scribble.turnPointsByPlayer = {};
    scribble.strokes = [];
    room.status = "scribble_choosing";

    appendScribbleMessage(room, {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "system",
      playerId: null,
      displayName: "Kagaz",
      text: `Turn ${scribble.turnNumber}: ${nextDrawer?.displayName ?? "Next player"} is picking a word.`,
      timestamp: new Date().toISOString(),
    });
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
  }

  function resetRoomToBingoSetup(room) {
    clearAllRoomTimers(room);
    room.status = "bingo_setup";
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.bingo = {
      calledNumbers: [],
      lastCalled: null,
      currentTurnIndex: 0,
      winnerIds: [],
    };
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false; // Bot marks ready after realistic setup delay
    }
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function resetRoomToNpat(room) {
    clearAllRoomTimers(room);
    room.status = "npat_letter";
    room.bingo = null;
    room.scribble = null;
    room.dots = null;
    room.npat = {
      round: 1,
      maxRounds: NPAT_MAX_ROUNDS,
      stopperIndex: 0,
      currentLetter: null,
      usedLetters: [],
      writingEndsAt: null,
      graceTriggeredBy: null,
      approvals: {},
      winnerIds: [],
    };
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
    }
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function resetRoomToScribble(room) {
    clearAllRoomTimers(room);
    room.status = "scribble_choosing";
    room.bingo = null;
    room.npat = null;
    room.dots = null;
    const firstDrawer = room.players[0];
    room.scribble = {
      round: 1,
      maxRounds: SCRIBBLE_ROUNDS,
      turnIndex: 0,
      turnNumber: 1,
      drawerIndex: 0,
      wordChoices: firstDrawer?.isBot
        ? pickThreeRandomWordsForBot([])
        : pickThreeRandomWords([]),
      usedWords: [],
      word: null,
      revealedIndices: [],
      drawingEndsAt: null,
      turnEndEndsAt: null,
      guessedPlayerIds: [],
      turnPointsByPlayer: {},
      strokes: [],
      messages: [
        {
          id: `sys_${Date.now()}_start`,
          kind: "system",
          playerId: null,
          displayName: "Kagaz",
          text: `${firstDrawer?.displayName ?? "Drawer"} is picking 1 of 3 words to draw!`,
          timestamp: new Date().toISOString(),
        },
      ],
      winnerIds: [],
    };
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
    }
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function resetRoomToDots(room) {
    clearAllRoomTimers(room);
    room.status = "dots_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = {
      gridSize: DOTS_GRID_SIZE,
      drawnEdges: [],
      lastEdge: null,
      boxOwners: createEmptyBoxOwners(),
      currentTurnIndex: 0,
      winnerIds: [],
    };
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
    }
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  /**
   * Shared action executors usable by both WebSocket human messages and Bot AI turns.
   */
  function executeBingoCall(room, caller, num) {
    if (room.status !== "bingo_playing" || !room.bingo) return false;
    if (room.bingo.calledNumbers.includes(num)) return false;

    const botMember = room.botConfig?.enabled
      ? room.players.find((p) => p.isBot)
      : null;
    const prevHumanBestLines = !caller.isBot && botMember
      ? getCompletedBingoLines(caller.bingoBoard, room.bingo.calledNumbers).length
      : 0;

    room.bingo.calledNumbers.push(num);
    room.bingo.lastCalled = {
      number: num,
      byPlayerId: caller.playerId,
      byDisplayName: caller.displayName,
    };

    if (room.botConfig?.enabled && botMember) {
      if (caller.isBot) {
        const linesAfter = getCompletedBingoLines(
          botMember.bingoBoard,
          room.bingo.calledNumbers,
        ).length;
        if (linesAfter > 0 && Math.random() < 0.65) {
          setBotReaction(room, "scored");
        }
      } else {
        const humanLinesAfter = getCompletedBingoLines(
          caller.bingoBoard,
          room.bingo.calledNumbers,
        ).length;
        if (humanLinesAfter > prevHumanBestLines) {
          setBotReaction(room, "blocked");
        }
      }
    }

    const winners = [];
    for (const member of room.players) {
      const lines = getCompletedBingoLines(
        member.bingoBoard,
        room.bingo.calledNumbers,
      ).length;
      if (lines >= 5) {
        winners.push(member.playerId);
      }
    }

    if (winners.length > 0) {
      const callerFirst = winners.includes(caller.playerId)
        ? [caller.playerId, ...winners.filter((id) => id !== caller.playerId)]
        : winners;
      room.bingo.winnerIds = callerFirst;
      room.status = "bingo_finished";
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          callerFirst.includes(room.botConfig.botPlayerId)
            ? "won_round"
            : "lost_round",
        );
      }
    } else {
      room.bingo.currentTurnIndex =
        (room.bingo.currentTurnIndex + 1) % room.players.length;
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeNpatStopLetter(room, requestedLetter) {
    if (room.status !== "npat_letter" || !room.npat) return false;
    const available = getRemainingLetters(room.npat.usedLetters);
    if (available.length === 0) return false;

    const requested = requestedLetter?.toUpperCase();
    const chosen =
      requested && available.includes(requested)
        ? requested
        : available[Math.floor(Math.random() * available.length)];

    room.npat.currentLetter = chosen;
    room.npat.usedLetters.push(chosen);
    room.npat.graceTriggeredBy = null;
    room.npat.approvals = {};
    for (const member of room.players) {
      member.npatAnswers = createEmptyNpatAnswers();
      member.npatDone = false;
    }

    const writingMs = NPAT_WRITING_SECONDS * 1000;
    room.status = "npat_writing";
    room.npat.writingEndsAt = Date.now() + writingMs;
    scheduleNpatWritingEnd(room, writingMs);
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeNpatFinishEarly(room, finisher) {
    if (room.status !== "npat_writing" || !room.npat) return;
    finisher.npatDone = true;

    if (room.players.every((p) => p.npatDone)) {
      transitionNpatToScoring(room);
      return;
    }

    const now = Date.now();
    const graceMs = NPAT_GRACE_SECONDS * 1000;
    if (!room.npat.graceTriggeredBy) {
      room.npat.graceTriggeredBy = finisher.displayName;
      const remaining = (room.npat.writingEndsAt ?? now) - now;
      if (remaining > graceMs) {
        room.npat.writingEndsAt = now + graceMs;
        scheduleNpatWritingEnd(room, graceMs);
      }
    }
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function executeScribblePickWord(room, drawer, chosenWord) {
    if (room.status !== "scribble_choosing" || !room.scribble) return;
    clearScribbleTimers(room);
    room.scribble.word = chosenWord;
    room.scribble.wordChoices = [];
    room.scribble.revealedIndices = [];
    room.scribble.usedWords.push(chosenWord);
    room.scribble.guessedPlayerIds = [];
    room.scribble.turnPointsByPlayer = {};
    room.scribble.strokes = [];
    const drawMs = SCRIBBLE_DRAW_SECONDS * 1000;
    room.scribble.drawingEndsAt = Date.now() + drawMs;
    room.status = "scribble_drawing";

    appendScribbleMessage(room, {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "system",
      playerId: null,
      displayName: "Kagaz",
      text: `${drawer.displayName} started drawing (${chosenWord.length} letters). Guess in chat!`,
      timestamp: new Date().toISOString(),
    });

    // Progressive letter reveals at 18s, 33s, and 46s elapsed
    const maxReveals = Math.min(3, Math.max(1, Math.floor((chosenWord.length - 1) / 2)));
    const revealTimesMs = [18000, 33000, 46000].slice(0, maxReveals);
    room.scribbleHintTimers = revealTimesMs.map((delayMs) =>
      setTimeout(() => {
        if (
          !rooms.has(room.code) ||
          room.status !== "scribble_drawing" ||
          !room.scribble
        ) {
          return;
        }
        const indices = Array.from(
          { length: chosenWord.length },
          (_, idx) => idx,
        ).filter((idx) => !room.scribble.revealedIndices.includes(idx));
        if (indices.length === 0) return;
        const pick = indices[Math.floor(Math.random() * indices.length)];
        room.scribble.revealedIndices.push(pick);
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
      }, delayMs),
    );

    room.scribbleTimer = setTimeout(() => {
      transitionScribbleToTurnEnd(room, "Time's up!");
    }, drawMs);

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
  }

  function executeScribbleChatOrGuess(room, sender, cleanText, socket = null) {
    if (!room.scribble) return;
    const drawer =
      room.players[room.scribble.drawerIndex % room.players.length] ??
      room.players[0];
    const isDrawer = drawer?.playerId === sender.playerId;

    if (room.status === "scribble_drawing" && room.scribble.word) {
      const normalizedText = normalizeGuess(cleanText);
      const normalizedSecret = normalizeGuess(room.scribble.word);
      const alreadyGuessed = room.scribble.guessedPlayerIds.includes(
        sender.playerId,
      );

      if (isDrawer || alreadyGuessed) {
        if (
          normalizedSecret &&
          (normalizedText === normalizedSecret ||
            normalizedText.includes(normalizedSecret))
        ) {
          if (socket) {
            sendJson(socket, {
              type: "error",
              code: "SPOILER_BLOCKED",
              message: "No spoilers! Keep the secret word hidden from guessers.",
            });
          }
          return;
        }
      } else if (normalizedText === normalizedSecret) {
        const remainingMs = Math.max(
          0,
          (room.scribble.drawingEndsAt ?? Date.now()) - Date.now(),
        );
        const guesserPoints = computeScribbleGuesserPoints(remainingMs);
        room.scribble.guessedPlayerIds.push(sender.playerId);
        sender.scribbleScore = (sender.scribbleScore ?? 0) + guesserPoints;
        room.scribble.turnPointsByPlayer[sender.playerId] =
          (room.scribble.turnPointsByPlayer[sender.playerId] ?? 0) + guesserPoints;

        if (drawer) {
          drawer.scribbleScore =
            (drawer.scribbleScore ?? 0) + SCRIBBLE_DRAWER_BONUS_PER_GUESS;
          room.scribble.turnPointsByPlayer[drawer.playerId] =
            (room.scribble.turnPointsByPlayer[drawer.playerId] ?? 0) +
            SCRIBBLE_DRAWER_BONUS_PER_GUESS;
        }

        if (sender.isBot) {
          setBotReaction(room, "scored");
        }

        appendScribbleMessage(room, {
          id: `guess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          kind: "correct_guess",
          playerId: sender.playerId,
          displayName: sender.displayName,
          text: `${sender.displayName} guessed the word!`,
          pointsAwarded: guesserPoints,
          timestamp: new Date().toISOString(),
        });

        const guessedSet = new Set(room.scribble.guessedPlayerIds);
        const remainingGuessers = room.players.filter(
          (m) => m.playerId !== drawer?.playerId,
        );
        if (
          remainingGuessers.length > 0 &&
          remainingGuessers.every((m) => guessedSet.has(m.playerId))
        ) {
          transitionScribbleToTurnEnd(room, "Everyone guessed the word!");
          return;
        }

        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        return;
      }
    }

    appendScribbleMessage(room, {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "chat",
      playerId: sender.playerId,
      displayName: sender.displayName,
      text: cleanText,
      timestamp: new Date().toISOString(),
    });
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function executeDotsMove(room, mover, edgeId) {
    if (room.status !== "dots_playing" || !room.dots) return false;
    if (room.dots.drawnEdges.includes(edgeId)) return false;

    const result = evaluateDotsMove(
      room.dots.drawnEdges,
      room.dots.boxOwners,
      edgeId,
      mover.playerId,
    );
    room.dots.drawnEdges = result.nextEdges;
    room.dots.lastEdge = edgeId;
    room.dots.boxOwners = result.nextOwners;

    for (const member of room.players) {
      member.dotsScore = result.nextOwners.filter(
        (owner) => owner === member.playerId,
      ).length;
    }

    if (room.botConfig?.enabled) {
      if (mover.isBot && result.completedBoxes.length > 0) {
        setBotReaction(room, "scored");
      } else if (!mover.isBot && result.completedBoxes.length >= 2) {
        setBotReaction(room, "blocked");
      }
    }

    if (result.isFinished) {
      let topScore = -1;
      for (const member of room.players) {
        if ((member.dotsScore ?? 0) > topScore) {
          topScore = member.dotsScore ?? 0;
        }
      }
      room.dots.winnerIds = room.players
        .filter((member) => (member.dotsScore ?? 0) === topScore)
        .map((member) => member.playerId);
      room.status = "dots_finished";
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          room.dots.winnerIds.includes(room.botConfig.botPlayerId)
            ? "won_round"
            : "lost_round",
        );
      }
    } else if (!result.bonusTurn) {
      room.dots.currentTurnIndex =
        (room.dots.currentTurnIndex + 1) % room.players.length;
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  /**
   * Central Bot AI scheduler invoked after any state transition.
   */
  function scheduleBotTurnIfNeeded(room) {
    if (!room?.botConfig?.enabled) return;
    const bot = room.players.find((p) => p.isBot);
    if (!bot) return;
    const difficulty = room.botConfig.difficulty;

    // 1. 5x5 Bingo Bot Setup & Calling
    if (room.status === "bingo_setup" && room.bingo && !bot.isReady) {
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "bingo_setup") return;
        room.botConfig.isThinking = false;
        bot.bingoBoard = generateRandomBingoBoardServer();
        bot.isReady = true;
        const everyoneReady =
          room.players.length >= 2 &&
          room.players.every(
            (p) => p.isReady && isValidCompleteBingoBoard(p.bingoBoard),
          );
        if (everyoneReady) {
          room.status = "bingo_playing";
          room.bingo = {
            calledNumbers: [],
            lastCalled: null,
            currentTurnIndex: 0,
            winnerIds: [],
          };
        }
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
      });
      return;
    }

    if (room.status === "bingo_playing" && room.bingo) {
      const turnPlayer =
        room.players[room.bingo.currentTurnIndex % room.players.length];
      if (!turnPlayer?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "bingo_playing" || !room.bingo) return;
        room.botConfig.isThinking = false;
        const chosen = pickBingoBotNumber(
          bot.bingoBoard,
          room.bingo.calledNumbers,
          difficulty,
        );
        if (chosen !== null) {
          executeBingoCall(room, bot, chosen);
        }
      });
      return;
    }

    // 2. NPAT Bot Stopper & Progressive Writing
    if (room.status === "npat_letter" && room.npat) {
      const stopper =
        room.players[room.npat.stopperIndex % room.players.length];
      if (!stopper?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "npat_letter" || !room.npat) return;
        room.botConfig.isThinking = false;
        executeNpatStopLetter(room, null);
      });
      return;
    }

    if (room.status === "npat_writing" && room.npat && !bot.npatDone) {
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      const plan = generateNpatBotPlan(room.npat.currentLetter, difficulty);
      const cats = ["name", "place", "animal", "thing"];
      let elapsedDelay = 0;

      cats.forEach((cat, idx) => {
        elapsedDelay += plan.stepDelaysMs[idx] ?? 2000;
        registerBotTimeout(room, elapsedDelay, () => {
          if (room.status !== "npat_writing" || !room.npat) return;
          bot.npatAnswers = {
            ...bot.npatAnswers,
            [cat]: plan.answers[cat] ?? "",
          };
          if (idx === cats.length - 1) {
            room.botConfig.isThinking = false;
            if (plan.finishEarly) {
              executeNpatFinishEarly(room, bot);
            } else {
              broadcastRoom(room);
            }
          }
        });
      });
      return;
    }

    // 3. Scribble Bot Choosing, Vector Stroke Drawing & Progressive Guessing
    if (room.status === "scribble_choosing" && room.scribble) {
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      if (!drawer?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "scribble_choosing" || !room.scribble) return;
        room.botConfig.isThinking = false;
        const { word } = pickScribbleBotWordAndStrokes(room.scribble.wordChoices);
        executeScribblePickWord(room, bot, word);
      });
      return;
    }

    if (room.status === "scribble_drawing" && room.scribble && room.scribble.word) {
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      clearBotTimers(room);

      if (drawer?.isBot) {
        // Stream pre-built multi-stroke SVG sequence smoothly in real time
        const { strokes } = pickScribbleBotWordAndStrokes([room.scribble.word]);
        let strokeIdx = 0;
        room.botConfig.isThinking = true;
        broadcastRoom(room);

        registerBotTimeout(room, 1250, () => {
          if (room.status !== "scribble_drawing" || !room.scribble) return;
          room.botConfig.isThinking = false;
          broadcastRoom(room);

          const streamHandle = setInterval(() => {
            if (
              !rooms.has(room.code) ||
              room.status !== "scribble_drawing" ||
              !room.scribble ||
              strokeIdx >= strokes.length
            ) {
              clearInterval(streamHandle);
              room.botTimers.delete(streamHandle);
              return;
            }
            const seg = strokes[strokeIdx++];
            if (room.scribble.strokes.length < 5000) {
              room.scribble.strokes.push(seg);
            }
            for (const member of room.players) {
              if (!member.isBot) {
                sendJson(member.socket, { type: "scribble_stroke", stroke: seg });
              }
            }
          }, 135);
          room.botTimers.add(streamHandle);
        });
      } else if (!room.scribble.guessedPlayerIds.includes(bot.playerId)) {
        // Bot is guessing: run progressive hint-matching loop
        const guessHistory = [];
        const startedAt = Date.now();

        const scheduleNextGuess = () => {
          if (
            !rooms.has(room.code) ||
            room.status !== "scribble_drawing" ||
            !room.scribble ||
            room.scribble.guessedPlayerIds.includes(bot.playerId)
          ) {
            return;
          }
          room.botConfig.isThinking = true;
          broadcastRoom(room);

          const delay =
            difficulty === "beginner"
              ? 3200
              : difficulty === "medium"
                ? 2500
                : 1850;
          registerBotTimeout(room, delay, () => {
            if (
              !rooms.has(room.code) ||
              room.status !== "scribble_drawing" ||
              !room.scribble ||
              room.scribble.guessedPlayerIds.includes(bot.playerId)
            ) {
              return;
            }
            room.botConfig.isThinking = false;
            const word = room.scribble.word;
            const guess = pickScribbleBotGuess({
              secretWord: word,
              revealedIndices: room.scribble.revealedIndices,
              guessHistory,
              elapsedMs: Date.now() - startedAt,
              difficulty,
            });
            if (guess) {
              guessHistory.push(guess);
              executeScribbleChatOrGuess(room, bot, guess.toLowerCase());
            } else {
              broadcastRoom(room);
            }
            if (
              room.status === "scribble_drawing" &&
              room.scribble &&
              !room.scribble.guessedPlayerIds.includes(bot.playerId)
            ) {
              registerBotTimeout(room, 1400, scheduleNextGuess);
            }
          });
        };

        registerBotTimeout(room, 1800, scheduleNextGuess);
      }
      return;
    }

    // 4. Dots & Boxes Bot Turn
    if (room.status === "dots_playing" && room.dots) {
      const turnPlayer =
        room.players[room.dots.currentTurnIndex % room.players.length];
      if (!turnPlayer?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "dots_playing" || !room.dots) return;
        room.botConfig.isThinking = false;
        const edge = pickDotsBotEdge(room.dots.drawnEdges, difficulty);
        if (edge) {
          executeDotsMove(room, bot, edge);
        }
      });
    }
  }

  function snapshotForPlayer(room, recipientPlayerId) {
    const isBingoState =
      room.status === "bingo_setup" ||
      room.status === "bingo_playing" ||
      room.status === "bingo_finished";
    const isNpatState =
      room.status === "npat_letter" ||
      room.status === "npat_writing" ||
      room.status === "npat_scoring" ||
      room.status === "npat_finished";
    const isScribbleState =
      room.status === "scribble_choosing" ||
      room.status === "scribble_drawing" ||
      room.status === "scribble_turn_end" ||
      room.status === "scribble_finished";
    const isDotsState =
      room.status === "dots_playing" || room.status === "dots_finished";

    const winnerSet = new Set(room.bingo?.winnerIds ?? []);
    const recipient = room.players.find(
      (p) => p.playerId === recipientPlayerId,
    );

    const calledNumbers = room.bingo?.calledNumbers ?? [];
    const currentBingoPlayer =
      room.status === "bingo_playing" && room.bingo
        ? (room.players[room.bingo.currentTurnIndex % room.players.length] ??
          null)
        : null;

    let npatSnapshot = null;
    if (isNpatState && room.npat) {
      const stopper =
        room.players[room.npat.stopperIndex % room.players.length] ??
        room.players[0];
      let scoringEntries = [];
      if (room.status === "npat_scoring") {
        const { cellPoints, roundTotals } = computeNpatRoundScores(
          room.players,
          room.npat.approvals,
        );
        scoringEntries = room.players.map((p) => ({
          playerId: p.playerId,
          displayName: p.displayName,
          answers: p.npatAnswers ?? createEmptyNpatAnswers(),
          approvals: room.npat.approvals?.[p.playerId] ?? {
            name: false,
            place: false,
            animal: false,
            thing: false,
          },
          points: cellPoints[p.playerId],
          roundTotal: roundTotals[p.playerId] ?? 0,
        }));
      }
      npatSnapshot = {
        round: room.npat.round,
        maxRounds: room.npat.maxRounds,
        stopperPlayerId: stopper?.playerId ?? "",
        currentLetter: room.npat.currentLetter,
        usedLetters: room.npat.usedLetters,
        writingEndsAt: room.npat.writingEndsAt,
        graceTriggeredBy: room.npat.graceTriggeredBy,
        serverNow: Date.now(),
        myAnswers: recipient?.npatAnswers ?? createEmptyNpatAnswers(),
        myDone: Boolean(recipient?.npatDone),
        scoringEntries,
        winnerIds: room.npat.winnerIds,
      };
    }

    let scribbleSnapshot = null;
    if (isScribbleState && room.scribble) {
      const scribble = room.scribble;
      const drawer =
        room.players[scribble.drawerIndex % room.players.length] ??
        room.players[0];
      const isDrawer = drawer?.playerId === recipientPlayerId;
      const canSeeSecret =
        (room.status === "scribble_drawing" && isDrawer) ||
        room.status === "scribble_turn_end";
      scribbleSnapshot = {
        round: scribble.round,
        maxRounds: scribble.maxRounds,
        turnNumber: scribble.turnNumber,
        totalTurns: room.players.length * scribble.maxRounds,
        drawerPlayerId: drawer?.playerId ?? "",
        wordChoices:
          room.status === "scribble_choosing" && isDrawer
            ? scribble.wordChoices
            : null,
        secretWord: canSeeSecret ? scribble.word : null,
        maskedWord: scribble.word
          ? maskWordAsUnderscores(scribble.word, scribble.revealedIndices)
          : null,
        wordLength: scribble.word ? scribble.word.length : 0,
        drawingEndsAt: scribble.drawingEndsAt,
        turnEndEndsAt: scribble.turnEndEndsAt,
        serverNow: Date.now(),
        guessedPlayerIds: scribble.guessedPlayerIds,
        strokes: scribble.strokes,
        messages: scribble.messages,
        turnPointsByPlayer: scribble.turnPointsByPlayer,
        winnerIds: scribble.winnerIds,
      };
    }

    const currentDotsPlayer =
      room.status === "dots_playing" && room.dots
        ? (room.players[room.dots.currentTurnIndex % room.players.length] ??
          null)
        : null;

    const guessedSet = new Set(room.scribble?.guessedPlayerIds ?? []);

    return {
      code: room.code,
      gameId: room.gameId,
      status: room.status,
      players: room.players.map((p) => {
        const board = p.bingoBoard ?? createEmptyBingoBoard();
        const linesCount =
          room.status === "bingo_playing" || room.status === "bingo_finished"
            ? getCompletedBingoLines(board, calledNumbers).length
            : 0;
        return {
          playerId: p.playerId,
          displayName: p.displayName,
          isHost: p.isHost,
          isBot: Boolean(p.isBot),
          isReady: p.isReady,
          joinedAt: p.joinedAt,
          bingoPlacedCount: isBingoState ? countPlacedNumbers(board) : undefined,
          bingoLinesCount: isBingoState ? linesCount : undefined,
          isBingoWinner: winnerSet.has(p.playerId),
          npatScore: isNpatState ? (p.npatScore ?? 0) : undefined,
          npatDone: isNpatState ? Boolean(p.npatDone) : undefined,
          scribbleScore: isScribbleState ? (p.scribbleScore ?? 0) : undefined,
          scribbleHasGuessed: isScribbleState
            ? guessedSet.has(p.playerId)
            : undefined,
          dotsScore: isDotsState ? (p.dotsScore ?? 0) : undefined,
        };
      }),
      bot: room.botConfig
        ? {
            enabled: room.botConfig.enabled,
            difficulty: room.botConfig.difficulty,
            botPlayerId: room.botConfig.botPlayerId,
            name: room.botConfig.name,
            isThinking: room.botConfig.isThinking,
            reaction: room.botConfig.reaction,
            reactionId: room.botConfig.reactionId,
          }
        : null,
      bingo: isBingoState
        ? {
            myBoard: recipient?.bingoBoard ?? createEmptyBingoBoard(),
            calledNumbers,
            lastCalled: room.bingo?.lastCalled ?? null,
            currentTurnPlayerId: currentBingoPlayer?.playerId ?? null,
            winnerIds: room.bingo?.winnerIds ?? [],
          }
        : null,
      npat: npatSnapshot,
      scribble: scribbleSnapshot,
      dots: isDotsState && room.dots
        ? {
            gridSize: room.dots.gridSize,
            drawnEdges: room.dots.drawnEdges,
            lastEdge: room.dots.lastEdge,
            boxOwners: room.dots.boxOwners,
            currentTurnPlayerId: currentDotsPlayer?.playerId ?? null,
            winnerIds: room.dots.winnerIds,
          }
        : null,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
    };
  }

  function sendJson(socket, payload) {
    if (socket && socket.readyState === 1) {
      socket.send(JSON.stringify(payload));
    }
  }

  function broadcastRoom(room) {
    for (const player of room.players) {
      if (player.isBot || !player.socket) continue;
      sendJson(player.socket, {
        type: "room_state",
        room: snapshotForPlayer(room, player.playerId),
      });
    }
  }

  function detachSocket(socket) {
    const ref = socketIndex.get(socket);
    if (!ref) return;
    socketIndex.delete(socket);

    const room = rooms.get(ref.code);
    if (!room) return;

    const idx = room.players.findIndex((p) => p.playerId === ref.playerId);
    if (idx === -1) return;

    const [removed] = room.players.splice(idx, 1);
    const humanCount = room.players.filter((p) => !p.isBot).length;
    if (room.players.length === 0 || humanCount === 0) {
      clearAllRoomTimers(room);
      rooms.delete(ref.code);
      return;
    }

    if (removed?.isHost) {
      const nextHuman = room.players.find((p) => !p.isBot) ?? room.players[0];
      nextHuman.isHost = true;
    }

    if (room.players.length < 2 && room.status !== "lobby") {
      clearAllRoomTimers(room);
      room.status = "lobby";
      room.bingo = null;
      room.npat = null;
      room.scribble = null;
      room.dots = null;
      for (const member of room.players) {
        resetPlayerMatchFields(member);
      }
    } else if (room.status === "bingo_playing" && room.bingo) {
      if (idx < room.bingo.currentTurnIndex) {
        room.bingo.currentTurnIndex = Math.max(0, room.bingo.currentTurnIndex - 1);
      } else if (room.bingo.currentTurnIndex >= room.players.length) {
        room.bingo.currentTurnIndex = 0;
      }
    } else if (room.status === "dots_playing" && room.dots) {
      if (idx < room.dots.currentTurnIndex) {
        room.dots.currentTurnIndex = Math.max(0, room.dots.currentTurnIndex - 1);
      } else if (room.dots.currentTurnIndex >= room.players.length) {
        room.dots.currentTurnIndex = 0;
      }
    } else if (room.npat) {
      if (idx < room.npat.stopperIndex) {
        room.npat.stopperIndex = Math.max(0, room.npat.stopperIndex - 1);
      } else if (room.npat.stopperIndex >= room.players.length) {
        room.npat.stopperIndex = 0;
      }
    } else if (room.scribble && room.status !== "scribble_finished") {
      if (idx === room.scribble.drawerIndex) {
        clearScribbleTimers(room);
        clearBotTimers(room);
        room.scribble.drawerIndex = idx % room.players.length;
        room.scribble.turnIndex = room.scribble.drawerIndex;
        room.scribble.word = null;
        room.scribble.wordChoices = pickThreeRandomWords(room.scribble.usedWords);
        room.scribble.drawingEndsAt = null;
        room.scribble.turnEndEndsAt = null;
        room.scribble.guessedPlayerIds = [];
        room.scribble.turnPointsByPlayer = {};
        room.scribble.strokes = [];
        room.status = "scribble_choosing";
      } else {
        if (idx < room.scribble.drawerIndex) {
          room.scribble.drawerIndex = Math.max(0, room.scribble.drawerIndex - 1);
          room.scribble.turnIndex = room.scribble.drawerIndex;
        }
        if (room.status === "scribble_drawing") {
          const activeDrawer =
            room.players[room.scribble.drawerIndex % room.players.length];
          const guessedSet = new Set(room.scribble.guessedPlayerIds);
          const remainingGuessers = room.players.filter(
            (m) => m.playerId !== activeDrawer?.playerId,
          );
          if (
            remainingGuessers.length > 0 &&
            remainingGuessers.every((m) => guessedSet.has(m.playerId))
          ) {
            transitionScribbleToTurnEnd(room, "Everyone guessed the word!");
            return;
          }
        }
      }
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function handleMessage(socket, rawData) {
    let parsedRaw;
    try {
      parsedRaw = JSON.parse(String(rawData));
    } catch {
      sendJson(socket, {
        type: "error",
        code: "INVALID_JSON",
        message: "Malformed message payload.",
      });
      return;
    }

    const parsed = clientMessageSchema.safeParse(parsedRaw);
    if (!parsed.success) {
      sendJson(socket, {
        type: "error",
        code: "INVALID_PAYLOAD",
        message: parsed.error.issues.map((i) => i.message).join(" "),
      });
      return;
    }

    const msg = parsed.data;

    if (msg.type === "ping") {
      sendJson(socket, { type: "pong" });
      return;
    }

    if (msg.type === "create_room") {
      detachSocket(socket);
      const code = generateCode();
      const now = new Date().toISOString();
      const room = {
        code,
        gameId: msg.gameId,
        status: "lobby",
        botConfig: null,
        botTimers: new Set(),
        bingo: null,
        npat: null,
        npatTimer: null,
        scribble: null,
        scribbleTimer: null,
        scribbleHintTimers: [],
        dots: null,
        players: [
          {
            playerId: msg.playerId,
            displayName: msg.displayName,
            isHost: true,
            isBot: false,
            isReady: false,
            bingoBoard: createEmptyBingoBoard(),
            npatScore: 0,
            npatAnswers: createEmptyNpatAnswers(),
            npatDone: false,
            scribbleScore: 0,
            dotsScore: 0,
            joinedAt: now,
            socket,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      rooms.set(code, room);
      socketIndex.set(socket, { code, playerId: msg.playerId });
      broadcastRoom(room);
      return;
    }

    if (msg.type === "join_room") {
      const target = rooms.get(msg.code);
      if (!target) {
        sendJson(socket, {
          type: "error",
          code: "ROOM_NOT_FOUND",
          message: `Room "${msg.code}" was not found. Double-check the 4-letter code.`,
        });
        return;
      }

      const existing = target.players.find((p) => p.playerId === msg.playerId);
      if (existing) {
        existing.displayName = msg.displayName;
        existing.socket = socket;
        socketIndex.set(socket, { code: target.code, playerId: msg.playerId });
        target.updatedAt = new Date().toISOString();
        broadcastRoom(target);
        return;
      }

      if (target.status !== "lobby" && target.status !== "bingo_setup") {
        sendJson(socket, {
          type: "error",
          code: "MATCH_IN_PROGRESS",
          message: `Room "${msg.code}" already has a match in progress.`,
        });
        return;
      }

      const maxPlayers = MAX_PLAYERS_BY_GAME[target.gameId] ?? 8;
      if (target.players.length >= maxPlayers) {
        sendJson(socket, {
          type: "error",
          code: "ROOM_FULL",
          message: `Room "${msg.code}" is full (${maxPlayers} players max for this game).`,
        });
        return;
      }

      detachSocket(socket);
      const now = new Date().toISOString();
      target.players.push({
        playerId: msg.playerId,
        displayName: msg.displayName,
        isHost: false,
        isBot: false,
        isReady: false,
        bingoBoard: createEmptyBingoBoard(),
        npatScore: 0,
        npatAnswers: createEmptyNpatAnswers(),
        npatDone: false,
        scribbleScore: 0,
        dotsScore: 0,
        joinedAt: now,
        socket,
      });
      target.updatedAt = now;
      socketIndex.set(socket, { code: target.code, playerId: msg.playerId });
      broadcastRoom(target);
      return;
    }

    const room = rooms.get(msg.code);
    if (!room) {
      sendJson(socket, {
        type: "error",
        code: "ROOM_NOT_FOUND",
        message: "This room is no longer active.",
      });
      return;
    }

    const player = room.players.find((p) => p.playerId === msg.playerId);
    if (!player) {
      sendJson(socket, {
        type: "error",
        code: "NOT_IN_ROOM",
        message: "You are not a member of this room.",
      });
      return;
    }

    if (msg.type === "leave_room") {
      detachSocket(socket);
      sendJson(socket, { type: "left_room", code: msg.code });
      return;
    }

    if (msg.type === "set_bot_opponent") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can toggle Play vs Bot.",
        });
        return;
      }
      if (room.status !== "lobby") {
        sendJson(socket, {
          type: "error",
          code: "LOBBY_ONLY",
          message: "Return to the lobby before changing Bot settings.",
        });
        return;
      }

      clearBotTimers(room);
      if (!msg.enabled) {
        clearBotPlayerMembers(room);
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        return;
      }

      const difficulty =
        msg.difficulty ?? room.botConfig?.difficulty ?? "medium";
      const profile = getBotProfile(difficulty);
      const botPlayerId = room.botConfig?.botPlayerId ?? "bot_paper_ai";
      const existingBot = room.players.find((p) => p.isBot);

      if (existingBot) {
        existingBot.displayName = profile.name;
        existingBot.isReady = true;
      } else {
        room.players.push({
          playerId: botPlayerId,
          displayName: profile.name,
          isHost: false,
          isBot: true,
          isReady: true,
          bingoBoard: createEmptyBingoBoard(),
          npatScore: 0,
          npatAnswers: createEmptyNpatAnswers(),
          npatDone: false,
          scribbleScore: 0,
          dotsScore: 0,
          joinedAt: new Date().toISOString(),
          socket: null,
        });
      }

      room.botConfig = {
        enabled: true,
        difficulty: profile.difficulty,
        botPlayerId,
        name: profile.name,
        isThinking: false,
        reaction: null,
        reactionId: room.botConfig?.reactionId ?? 0,
      };
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "toggle_ready") {
      if (room.status === "bingo_setup") {
        if (!player.isReady && !isValidCompleteBingoBoard(player.bingoBoard)) {
          sendJson(socket, {
            type: "error",
            code: "INCOMPLETE_BOARD",
            message:
              "Place all numbers 1 to 25 on your 5x5 grid (or click Randomize Grid) before marking Ready.",
          });
          return;
        }
        player.isReady = !player.isReady;
        room.updatedAt = new Date().toISOString();

        const everyoneReady =
          room.players.length >= 2 &&
          room.players.every(
            (p) => p.isReady && isValidCompleteBingoBoard(p.bingoBoard),
          );

        if (everyoneReady) {
          clearBotTimers(room);
          room.status = "bingo_playing";
          room.bingo = {
            calledNumbers: [],
            lastCalled: null,
            currentTurnIndex: 0,
            winnerIds: [],
          };
          broadcastRoom(room);
          scheduleBotTurnIfNeeded(room);
          return;
        }

        broadcastRoom(room);
        return;
      }

      if (room.status !== "lobby") return;
      player.isReady = !player.isReady;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "select_game") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can switch the selected game.",
        });
        return;
      }
      clearAllRoomTimers(room);
      room.gameId = msg.gameId;
      room.status = "lobby";
      room.bingo = null;
      room.npat = null;
      room.scribble = null;
      room.dots = null;
      for (const member of room.players) {
        resetPlayerMatchFields(member);
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "enter_npat") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can start Name Place Animal Thing.",
        });
        return;
      }
      if (room.gameId !== "npat") {
        sendJson(socket, {
          type: "error",
          code: "WRONG_GAME",
          message: "Switch the selected game to Name Place Animal Thing first.",
        });
        return;
      }
      if (room.players.length < 2) {
        sendJson(socket, {
          type: "error",
          code: "NEED_MORE_PLAYERS",
          message: "At least 2 players or a Bot Opponent are needed to play.",
        });
        return;
      }
      resetRoomToNpat(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "enter_bingo_setup") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can start 5x5 Bingo setup.",
        });
        return;
      }
      if (room.gameId !== "bingo") {
        sendJson(socket, {
          type: "error",
          code: "WRONG_GAME",
          message: "Switch the selected game to 5x5 Bingo first.",
        });
        return;
      }
      if (room.players.length < 2) {
        sendJson(socket, {
          type: "error",
          code: "NEED_MORE_PLAYERS",
          message: "At least 2 players or a Bot Opponent are needed to play 5x5 Bingo.",
        });
        return;
      }
      resetRoomToBingoSetup(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "start_match") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can launch the match.",
        });
        return;
      }

      if (room.gameId === "bingo") {
        if (room.players.length < 2) {
          sendJson(socket, {
            type: "error",
            code: "NEED_MORE_PLAYERS",
            message: "At least 2 players or a Bot Opponent are needed.",
          });
          return;
        }
        resetRoomToBingoSetup(room);
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
        return;
      }

      const isSoloBotRoom =
        Boolean(room.botConfig?.enabled) &&
        room.players.filter((p) => !p.isBot).length === 1;

      if (isSoloBotRoom) {
        player.isReady = true;
      }

      const allReady =
        room.players.length >= 2 && room.players.every((p) => p.isReady);
      if (!allReady) {
        sendJson(socket, {
          type: "error",
          code: "PLAYERS_NOT_READY",
          message: "At least 2 players must be ready before launching.",
        });
        return;
      }

      if (room.gameId === "npat") {
        resetRoomToNpat(room);
      } else if (room.gameId === "scribble") {
        resetRoomToScribble(room);
      } else if (room.gameId === "dots") {
        resetRoomToDots(room);
      } else {
        room.status = "staging";
      }

      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "set_bingo_board") {
      if (room.status !== "bingo_setup") {
        sendJson(socket, {
          type: "error",
          code: "NOT_IN_SETUP",
          message: "Boards can only be edited during the Setup Phase.",
        });
        return;
      }
      if (player.isReady) {
        sendJson(socket, {
          type: "error",
          code: "PLAYER_LOCKED",
          message: "Unready first if you want to edit your 5x5 grid.",
        });
        return;
      }
      if (!isValidPartialBingoBoard(msg.board)) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_BOARD",
          message: "Each number 1 to 25 may appear at most once on your grid.",
        });
        return;
      }
      player.bingoBoard = msg.board;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "call_bingo_number") {
      if (room.status !== "bingo_playing" || !room.bingo) {
        sendJson(socket, {
          type: "error",
          code: "MATCH_NOT_ACTIVE",
          message: "No active 5x5 Bingo match is running.",
        });
        return;
      }

      const turnPlayer =
        room.players[room.bingo.currentTurnIndex % room.players.length];
      if (!turnPlayer || turnPlayer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: `Wait for ${turnPlayer?.displayName ?? "the active player"} to call a number.`,
        });
        return;
      }

      if (room.bingo.calledNumbers.includes(msg.number)) {
        sendJson(socket, {
          type: "error",
          code: "ALREADY_CALLED",
          message: `Number ${msg.number} has already been called.`,
        });
        return;
      }

      executeBingoCall(room, player, msg.number);
      return;
    }

    if (msg.type === "bingo_play_again") {
      if (room.gameId !== "bingo") return;
      resetRoomToBingoSetup(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "npat_stop_letter") {
      if (room.status !== "npat_letter" || !room.npat) return;
      const stopper =
        room.players[room.npat.stopperIndex % room.players.length];
      if (!stopper || stopper.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_STOPPER",
          message: `Only ${stopper?.displayName ?? "the Stopper"} can stop the letter roulette.`,
        });
        return;
      }
      executeNpatStopLetter(room, msg.letter);
      return;
    }

    if (msg.type === "npat_update_answers") {
      if (room.status !== "npat_writing" || !room.npat) return;
      player.npatAnswers = {
        name: msg.answers.name.slice(0, 40),
        place: msg.answers.place.slice(0, 40),
        animal: msg.answers.animal.slice(0, 40),
        thing: msg.answers.thing.slice(0, 40),
      };
      return;
    }

    if (msg.type === "npat_finish_early") {
      executeNpatFinishEarly(room, player);
      return;
    }

    if (msg.type === "npat_toggle_approval") {
      if (room.status !== "npat_scoring" || !room.npat) return;
      if (msg.targetPlayerId === player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "SELF_APPROVAL_BLOCKED",
          message: "Players verify each other's answers rather than their own.",
        });
        return;
      }
      const targetExists = room.players.some(
        (p) => p.playerId === msg.targetPlayerId,
      );
      if (!targetExists) return;

      const currentTarget =
        room.npat.approvals[msg.targetPlayerId] ?? {
          name: false,
          place: false,
          animal: false,
          thing: false,
        };
      currentTarget[msg.category] = !currentTarget[msg.category];
      room.npat.approvals[msg.targetPlayerId] = currentTarget;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "npat_next_round") {
      if (room.status !== "npat_scoring" || !room.npat) return;
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can advance to the next round.",
        });
        return;
      }

      const { roundTotals } = computeNpatRoundScores(
        room.players,
        room.npat.approvals,
      );
      for (const member of room.players) {
        member.npatScore =
          (member.npatScore ?? 0) + (roundTotals[member.playerId] ?? 0);
      }

      if (room.npat.round >= room.npat.maxRounds) {
        let topScore = -1;
        for (const member of room.players) {
          if ((member.npatScore ?? 0) > topScore) {
            topScore = member.npatScore ?? 0;
          }
        }
        room.npat.winnerIds = room.players
          .filter((member) => (member.npatScore ?? 0) === topScore)
          .map((member) => member.playerId);
        room.status = "npat_finished";
        if (room.botConfig?.enabled) {
          setBotReaction(
            room,
            room.npat.winnerIds.includes(room.botConfig.botPlayerId)
              ? "won_round"
              : "lost_round",
          );
        }
      } else {
        room.npat.round += 1;
        room.npat.stopperIndex =
          (room.npat.stopperIndex + 1) % room.players.length;
        room.npat.currentLetter = null;
        room.npat.writingEndsAt = null;
        room.npat.graceTriggeredBy = null;
        room.npat.approvals = {};
        for (const member of room.players) {
          member.npatAnswers = createEmptyNpatAnswers();
          member.npatDone = false;
        }
        room.status = "npat_letter";
      }

      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "npat_play_again") {
      if (room.gameId !== "npat") return;
      resetRoomToNpat(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "scribble_pick_word") {
      if (room.status !== "scribble_choosing" || !room.scribble) return;
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      if (!drawer || drawer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_DRAWER",
          message: `Wait for ${drawer?.displayName ?? "the active drawer"} to pick a word.`,
        });
        return;
      }

      const chosen = room.scribble.wordChoices.find(
        (w) => w.toUpperCase() === msg.word.toUpperCase(),
      );
      if (!chosen) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_WORD_CHOICE",
          message: "Pick one of the 3 offered words.",
        });
        return;
      }

      executeScribblePickWord(room, drawer, chosen);
      return;
    }

    if (msg.type === "scribble_draw") {
      if (room.status !== "scribble_drawing" || !room.scribble) return;
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      if (!drawer || drawer.playerId !== player.playerId) return;

      if (room.scribble.strokes.length < 5000) {
        room.scribble.strokes.push(msg.stroke);
      }
      for (const member of room.players) {
        if (member.playerId !== player.playerId && !member.isBot && member.socket) {
          sendJson(member.socket, {
            type: "scribble_stroke",
            stroke: msg.stroke,
          });
        }
      }
      return;
    }

    if (msg.type === "scribble_clear") {
      if (room.status !== "scribble_drawing" || !room.scribble) return;
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      if (!drawer || drawer.playerId !== player.playerId) return;

      room.scribble.strokes = [];
      for (const member of room.players) {
        if (!member.isBot && member.socket) {
          sendJson(member.socket, { type: "scribble_clear" });
        }
      }
      return;
    }

    if (msg.type === "scribble_chat") {
      const cleanText = msg.text.trim();
      if (!cleanText) return;
      executeScribbleChatOrGuess(room, player, cleanText, socket);
      return;
    }

    if (msg.type === "scribble_next_turn") {
      if (room.status !== "scribble_turn_end" || !room.scribble) return;
      const drawer =
        room.players[room.scribble.drawerIndex % room.players.length];
      if (!player.isHost && drawer?.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "TURN_ADVANCE_FORBIDDEN",
          message: "Only the host or current drawer can advance early.",
        });
        return;
      }
      advanceScribbleTurn(room);
      return;
    }

    if (msg.type === "scribble_play_again") {
      if (room.gameId !== "scribble") return;
      resetRoomToScribble(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "dots_draw_edge") {
      if (room.status !== "dots_playing" || !room.dots) return;
      const turnPlayer =
        room.players[room.dots.currentTurnIndex % room.players.length];
      if (!turnPlayer || turnPlayer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: `Wait for ${turnPlayer?.displayName ?? "the active player"} to draw a line.`,
        });
        return;
      }
      if (!isValidDotsEdge(msg.edgeId) || room.dots.drawnEdges.includes(msg.edgeId)) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_EDGE",
          message: "Pick an undrawn line on the grid.",
        });
        return;
      }
      executeDotsMove(room, player, msg.edgeId);
      return;
    }

    if (msg.type === "dots_play_again") {
      if (room.gameId !== "dots") return;
      resetRoomToDots(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "return_to_lobby") {
      clearAllRoomTimers(room);
      room.status = "lobby";
      room.bingo = null;
      room.npat = null;
      room.scribble = null;
      room.dots = null;
      for (const member of room.players) {
        resetPlayerMatchFields(member);
      }
      if (room.botConfig) {
        room.botConfig.reaction = null;
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
    }
  }

  return {
    handleMessage,
    detachSocket,
    getRoomCount: () => rooms.size,
  };
}
