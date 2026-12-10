import { z } from "zod";
import { GAME_IDS } from "../lib/game-ids.mjs";
import {
  analyzeBattleshipBoard,
  BATTLESHIP_GRID_SIZE,
  formatCoordLabel,
  generateRandomFleet,
  isValidFleetPlacement,
} from "./battleship-engine.mjs";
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
  pickBattleshipBotShot,
  pickBingoBotNumber,
  pickDotsBotEdge,
  pickScribbleBotGuess,
  pickScribbleBotWordAndStrokes,
  pickClassicTttBotMove,
  pickUtttBotMove,
  pickWordBombBotWord,
  pickWordleBotGuess,
  pickUnoBotAction,
  pickChessBotMoveAsync,
  pickContactBotActionWord,
  pickContactBotClue,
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
  createEmptyNpatTimestamps,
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
import {
  applyUtttMove,
  check3x3Outcome,
  createEmptyUtttState,
  getLegalUtttMoves,
} from "./uttt-engine.mjs";
import {
  pickNextWordBombPrompt,
  validateWordBombSubmission,
  WORDBOMB_STARTING_LIVES,
  WORDBOMB_TURN_SECONDS,
} from "./wordbomb-engine.mjs";
import {
  evaluateWordleGuess,
  isValidWordleGuess,
  pickRandomWordleTarget,
  WORDLE_MAX_GUESSES,
} from "./wordle-engine.mjs";
import { pickTruthOrDarePrompt } from "./truthdare-engine.mjs";
import {
  CONTACT_COUNTDOWN_SECONDS,
  CONTACT_MAX_ROUNDS,
  normalizeContactWord,
  pickRandomContactSecret,
} from "./contact-engine.mjs";
import {
  createUnoDeck,
  describeUnoCard,
  drawFromUnoPile,
  isPlayableUnoCard,
  UNO_COLORS,
} from "./uno-engine.mjs";
import {
  CHESS_TIME_CONTROLS,
  createChessInstance,
  evaluateChessEndState,
  getCapturedAndAdvantage,
} from "./chess-engine.mjs";

const BOT_DIFFICULTIES = ["beginner", "medium", "pro"];
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

const clientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1, "Enter a display name.").max(24),
    avatarId: z.number().int().min(0).max(7).optional(),
    avatarColor: z.number().int().min(0).max(4).optional(),
    gameId: z.enum(GAME_IDS),
    autoBot: z.boolean().optional(),
    botDifficulty: z.enum(BOT_DIFFICULTIES).optional(),
    autoStart: z.boolean().optional(),
    tttVariant: z.enum(["classic", "ultimate"]).optional(),
  }),
  z.object({
    type: z.literal("join_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1, "Enter a display name.").max(24),
    avatarId: z.number().int().min(0).max(7).optional(),
    avatarColor: z.number().int().min(0).max(4).optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}$/, "Room code must be 4 letters."),
  }),
  z.object({
    type: z.literal("update_profile"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    displayName: z.string().trim().min(1).max(24).optional(),
    avatarId: z.number().int().min(0).max(7).optional(),
    avatarColor: z.number().int().min(0).max(4).optional(),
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
    timestamps: z
      .object({
        name: z.number().min(0).max(120000).nullable(),
        place: z.number().min(0).max(120000).nullable(),
        animal: z.number().min(0).max(120000).nullable(),
        thing: z.number().min(0).max(120000).nullable(),
      })
      .optional(),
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
    type: z.literal("wordbomb_submit"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    word: z.string().trim().min(1).max(28),
  }),
  z.object({
    type: z.literal("wordbomb_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("uttt_play_move"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    boardIdx: z.number().int().min(0).max(8),
    cellIdx: z.number().int().min(0).max(8),
  }),
  z.object({
    type: z.literal("uttt_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("set_ttt_variant"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    variant: z.enum(["classic", "ultimate"]),
  }),
  z.object({
    type: z.literal("battleship_set_fleet"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    ships: z
      .array(
        z.object({
          id: z.enum(["cruiser", "submarine", "destroyer", "patrol"]),
          name: z.string().min(1).max(32),
          length: z.number().int().min(2).max(4),
          cells: z.array(z.number().int().min(0).max(63)).min(2).max(4),
        }),
      )
      .length(4),
  }),
  z.object({
    type: z.literal("battleship_fire"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    cellIdx: z.number().int().min(0).max(63),
  }),
  z.object({
    type: z.literal("battleship_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("justchat_send"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    text: z.string().trim().min(1).max(400),
  }),
  z.object({
    type: z.literal("justchat_react"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    messageId: z.string().min(1).max(80),
    emoji: z.string().min(1).max(16),
  }),
  z.object({
    type: z.literal("justchat_typing"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    isTyping: z.boolean(),
  }),
  z.object({
    type: z.literal("wordle_guess"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    word: z.string().trim().toUpperCase().length(5),
  }),
  z.object({
    type: z.literal("wordle_hint"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("wordle_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("truthdare_set_vibe"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    vibe: z.enum(["chill", "chaotic"]),
  }),
  z.object({
    type: z.literal("truthdare_set_participants"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    names: z.array(z.string().trim().min(1).max(24)).min(2).max(10),
  }),
  z.object({
    type: z.literal("truthdare_spin"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("truthdare_pick_card"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    kind: z.enum(["truth", "dare"]),
  }),
  z.object({
    type: z.literal("truthdare_add_custom"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    kind: z.enum(["truth", "dare"]),
    text: z.string().trim().min(3).max(220),
  }),
  z.object({
    type: z.literal("truthdare_next_turn"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("set_uno_bot_count"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    count: z.number().int().min(1).max(3),
  }),
  z.object({
    type: z.literal("set_chess_time_control"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    timeControl: z.enum(["bullet", "blitz", "rapid", "untimed"]),
  }),
  z.object({
    type: z.literal("contact_set_word"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    word: z.string().trim().optional(),
    random: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("contact_submit_clue"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    clueText: z.string().trim().min(2).max(120),
    targetWord: z.string().trim().min(2).max(24),
  }),
  z.object({
    type: z.literal("contact_trigger"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    guessWord: z.string().trim().min(2).max(24),
  }),
  z.object({
    type: z.literal("contact_wordmaster_guess"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    guessWord: z.string().trim().min(2).max(24),
  }),
  z.object({
    type: z.literal("contact_crack_secret"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    guessWord: z.string().trim().min(3).max(24),
  }),
  z.object({
    type: z.literal("contact_surrender"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("contact_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("uno_play_card"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    cardId: z.string().min(1).max(64),
    chosenColor: z.enum(["red", "blue", "green", "yellow"]).optional(),
  }),
  z.object({
    type: z.literal("uno_draw_card"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("uno_call_uno"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("uno_catch"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    targetPlayerId: z.string().min(4).max(64),
  }),
  z.object({
    type: z.literal("uno_play_again"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("chess_move"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    from: z.string().regex(/^[a-h][1-8]$/),
    to: z.string().regex(/^[a-h][1-8]$/),
    promotion: z.enum(["q", "r", "b", "n"]).optional(),
  }),
  z.object({
    type: z.literal("chess_offer_draw"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("chess_respond_draw"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    accept: z.boolean(),
  }),
  z.object({
    type: z.literal("chess_resign"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
  }),
  z.object({
    type: z.literal("chess_play_again"),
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
  wordle: 8,
  contact: 8,
  uno: 4,
  chess: 2,
  truthdare: 8,
  justchat: 8,
  scribble: 8,
  dots: 4,
  wordbomb: 8,
  uttt: 2,
  battleship: 2,
  guessteacher: 8,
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

  function clearWordBombTimer(room) {
    if (room?.wordbombTimer) {
      clearTimeout(room.wordbombTimer);
      room.wordbombTimer = null;
    }
  }

  function clearContactTimer(room) {
    if (room?.contactTimer) {
      clearTimeout(room.contactTimer);
      room.contactTimer = null;
    }
  }

  function clearChessTimer(room) {
    if (room?.chessTimer) {
      clearTimeout(room.chessTimer);
      room.chessTimer = null;
    }
  }

  function clearAllRoomTimers(room) {
    clearNpatTimer(room);
    clearScribbleTimers(room);
    clearWordBombTimer(room);
    clearContactTimer(room);
    clearChessTimer(room);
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

  function buildBotMember(botId, botName) {
    return {
      playerId: botId,
      displayName: botName,
      avatarId: 0,
      avatarColor: 0,
      sessionWins: 0,
      sessionPoints: 0,
      isHost: false,
      isBot: true,
      isReady: true,
      bingoBoard: createEmptyBingoBoard(),
      npatScore: 0,
      npatAnswers: createEmptyNpatAnswers(),
      npatTimestamps: createEmptyNpatTimestamps(),
      npatDone: false,
      scribbleScore: 0,
      dotsScore: 0,
      wordBombLives: WORDBOMB_STARTING_LIVES,
      battleshipFleet: [],
      battleshipShots: [],
      joinedAt: new Date().toISOString(),
      socket: null,
    };
  }

  /**
   * Keeps 1 primary Bot for standard games, or 1..3 Bot opponents in UNO solo mode.
   */
  function syncBotRosterForGame(room) {
    if (!room?.botConfig?.enabled) return;
    if (room.gameId === "wordle" || room.gameId === "truthdare") return;
    const difficulty = room.botConfig.difficulty;
    const profile = getBotProfile(difficulty);
    const targetBots =
      room.gameId === "uno"
        ? Math.min(3, Math.max(1, room.unoBotCount ?? 1))
        : 1;
    const humans = room.players.filter((p) => !p.isBot);
    const maxHumansAllowed = Math.max(1, 4 - humans.length);
    const finalBotCount =
      room.gameId === "uno" ? Math.min(targetBots, maxHumansAllowed) : 1;

    const botSpecs = [
      { id: "bot_paper_ai", name: profile.name },
      { id: "bot_paper_ai_2", name: "FlashBot" },
      { id: "bot_paper_ai_3", name: "CleverBot" },
    ].slice(0, finalBotCount);

    const existingBotsById = new Map(
      room.players.filter((p) => p.isBot).map((p) => [p.playerId, p]),
    );
    const nextBots = botSpecs.map((spec) => {
      const prev = existingBotsById.get(spec.id);
      if (prev) {
        prev.displayName = spec.name;
        prev.isReady = true;
        return prev;
      }
      return buildBotMember(spec.id, spec.name);
    });

    room.players = [...humans, ...nextBots];
  }

  function recordSessionMatchResult(room, winnerIds = [], extraPointsById = {}) {
    if (!room || room.matchResultRecorded) return;
    room.matchResultRecorded = true;
    const winSet = new Set(winnerIds);
    for (const member of room.players) {
      const won = winSet.has(member.playerId);
      const extra = extraPointsById[member.playerId] ?? 0;
      member.sessionWins = (member.sessionWins ?? 0) + (won ? 1 : 0);
      member.sessionPoints =
        (member.sessionPoints ?? 0) + (won ? 25 : 0) + Math.max(0, Math.round(extra));
    }
  }

  function resetPlayerMatchFields(member) {
    member.isReady = Boolean(member.isBot);
    member.bingoBoard = createEmptyBingoBoard();
    member.npatScore = 0;
    member.npatAnswers = createEmptyNpatAnswers();
    member.npatTimestamps = createEmptyNpatTimestamps();
    member.npatDone = false;
    member.scribbleScore = 0;
    member.dotsScore = 0;
    member.wordBombLives = WORDBOMB_STARTING_LIVES;
    member.battleshipFleet = [];
    member.battleshipShots = [];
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
    const fallbackElapsedMs = Math.max(
      100,
      Date.now() - (room.npat.writingStartedAt ?? Date.now()),
    );
    for (const member of room.players) {
      member.npatAnswers = member.npatAnswers ?? createEmptyNpatAnswers();
      member.npatTimestamps = member.npatTimestamps ?? createEmptyNpatTimestamps();
      for (const cat of ["name", "place", "animal", "thing"]) {
        const hasText = String(member.npatAnswers[cat] || "").trim().length > 0;
        if (hasText && member.npatTimestamps[cat] === null) {
          member.npatTimestamps[cat] = fallbackElapsedMs;
        } else if (!hasText) {
          member.npatTimestamps[cat] = null;
        }
      }
    }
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
      const ptsMap = {};
      for (const member of room.players) {
        ptsMap[member.playerId] = Math.round((member.scribbleScore ?? 0) / 10);
      }
      recordSessionMatchResult(room, scribble.winnerIds, ptsMap);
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
    room.matchResultRecorded = false;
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
    room.matchResultRecorded = false;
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
      writingStartedAt: null,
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
    room.matchResultRecorded = false;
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
    room.matchResultRecorded = false;
    room.status = "dots_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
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

  function findNextAliveWordBombIndex(room, startAfterIdx) {
    for (let offset = 1; offset <= room.players.length; offset++) {
      const idx = (startAfterIdx + offset) % room.players.length;
      if ((room.players[idx]?.wordBombLives ?? 0) > 0) {
        return idx;
      }
    }
    return 0;
  }

  function scheduleWordBombFuse(room) {
    clearWordBombTimer(room);
    if (!room || room.status !== "wordbomb_playing" || !room.wordbomb) return;
    const turnMs = WORDBOMB_TURN_SECONDS * 1000;
    room.wordbomb.turnEndsAt = Date.now() + turnMs;
    room.wordbombTimer = setTimeout(() => {
      if (!rooms.has(room.code) || room.status !== "wordbomb_playing" || !room.wordbomb) {
        return;
      }
      clearBotTimers(room);
      const victimIdx = room.wordbomb.currentTurnIndex % room.players.length;
      const victim = room.players[victimIdx];
      if (!victim) return;

      victim.wordBombLives = Math.max(0, (victim.wordBombLives ?? 1) - 1);
      const evt = {
        id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: victim.playerId,
        displayName: victim.displayName,
        word: null,
        prompt: room.wordbomb.prompt,
        exploded: true,
      };
      room.wordbomb.lastEvent = evt;
      room.wordbomb.history = [evt, ...room.wordbomb.history].slice(0, 12);

      if (room.botConfig?.enabled) {
        setBotReaction(room, victim.isBot ? "lost_round" : "scored");
      }

      const alive = room.players.filter((p) => (p.wordBombLives ?? 0) > 0);
      if (alive.length <= 1) {
        room.wordbomb.winnerIds = alive.map((p) => p.playerId);
        room.wordbomb.turnEndsAt = null;
        room.status = "wordbomb_finished";
        const wbPts = {};
        for (const member of room.players) {
          wbPts[member.playerId] = (member.wordBombLives ?? 0) * 10;
        }
        recordSessionMatchResult(room, room.wordbomb.winnerIds, wbPts);
        if (room.botConfig?.enabled) {
          setBotReaction(
            room,
            room.wordbomb.winnerIds.includes(room.botConfig.botPlayerId)
              ? "won_round"
              : "lost_round",
          );
        }
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        return;
      }

      room.wordbomb.currentTurnIndex = findNextAliveWordBombIndex(room, victimIdx);
      room.wordbomb.prompt = pickNextWordBombPrompt(room.wordbomb.prompt);
      scheduleWordBombFuse(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
    }, turnMs);
  }

  function resetRoomToWordBomb(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "wordbomb_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.wordle = null;
    room.truthdare = null;
    room.wordbomb = {
      prompt: pickNextWordBombPrompt(),
      turnEndsAt: null,
      currentTurnIndex: 0,
      usedWords: [],
      lastEvent: null,
      history: [],
      winnerIds: [],
    };
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
      member.wordBombLives = WORDBOMB_STARTING_LIVES;
    }
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
    scheduleWordBombFuse(room);
  }

  function resetRoomToUttt(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "uttt_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.battleship = null;
    const variant = room.tttVariant === "ultimate" ? "ultimate" : "classic";
    room.uttt = {
      ...createEmptyUtttState(),
      variant,
      // Classic mode plays a single 3x3 board stored in board 0.
      activeBoard: variant === "classic" ? 0 : null,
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

  function resetRoomToBattleshipSetup(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "battleship_setup";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = {
      currentTurnIndex: 0,
      lastShot: null,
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

  function resetRoomToJustChat(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "justchat_active";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.wordle = null;
    room.truthdare = null;
    // Strictly ephemeral live memory store (never persisted across refreshes or sessions)
    room.justchat = {
      messages: [],
      typingById: {},
    };
  }

  function resetRoomToWordle(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "wordle_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.truthdare = null;

    const secretWord = pickRandomWordleTarget();
    const progressById = {};
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
      progressById[member.playerId] = {
        rows: [],
        solved: false,
        finished: false,
        hintReveal: null,
      };
    }
    room.wordle = {
      secretWord,
      progressById,
      winnerIds: [],
    };
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function resetRoomToTruthDare(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "truthdare_active";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.wordle = null;

    const participants =
      room.players.length >= 2
        ? room.players.map((p) => ({
            id: p.playerId,
            name: p.displayName,
            isBot: Boolean(p.isBot),
            avatarId: p.avatarId ?? 0,
            avatarColor: p.avatarColor ?? 0,
          }))
        : [
            {
              id: room.players[0]?.playerId ?? "p_self",
              name: room.players[0]?.displayName ?? "Player 1",
              isBot: false,
              avatarId: room.players[0]?.avatarId ?? 0,
              avatarColor: room.players[0]?.avatarColor ?? 0,
            },
            {
              id: "local_friend",
              name: "Player 2",
              isBot: false,
              avatarId: 2,
              avatarColor: 1,
            },
          ];

    room.truthdare = {
      vibe: "chill",
      participants,
      selectedParticipantId: null,
      spinAngleDeg: 0,
      spinNonce: 0,
      currentCard: null,
      usedPrompts: [],
      customQueue: [],
    };
  }

  function resetRoomToContact(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "contact_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.wordle = null;
    room.truthdare = null;

    const humans = room.players.filter((p) => !p.isBot);
    const roomBot = room.players.find((p) => p.isBot) ?? null;

    // Smart teammate/wordmaster assignment:
    // - Solo human -> Bot is Wordmaster, SparkBot joins as Guesser teammate
    // - 2 players -> First player (or roomBot) Wordmaster, SparkBot joins Guessers
    // - 3+ players -> First player is Wordmaster, rest are Guessers
    let wordmasterPlayerId = humans[0]?.playerId ?? "";
    let autoSetupSecret = null;

    if (humans.length === 1 && !roomBot) {
      wordmasterPlayerId = "contact_bot_wm";
      autoSetupSecret = pickRandomContactSecret();
    } else if (roomBot && humans.length === 1) {
      wordmasterPlayerId = roomBot.playerId;
      autoSetupSecret = pickRandomContactSecret();
    }

    room.contact = {
      subPhase: autoSetupSecret ? "guessing" : "wordmaster_setup",
      wordmasterPlayerId,
      secretWord: autoSetupSecret ?? "",
      revealedCount: 1,
      roundsUsed: 0,
      maxRounds: CONTACT_MAX_ROUNDS,
      usedClueWords: [],
      activeClue: null,
      countdownEndsAt: null,
      lastOutcome: null,
      logs: autoSetupSecret
        ? [
            {
              id: `ct_start_${Date.now()}`,
              kind: "system",
              title: "New Secret Word Ready!",
              detail: `Prefix "${autoSetupSecret[0]}" revealed. Submit a clue or tap CONTACT!`,
            },
          ]
        : [],
      winnerSide: null,
      winnerIds: [],
    };
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function finishContactMatch(room, winnerSide, summaryItem) {
    if (!room.contact || room.status === "contact_finished") return;
    clearContactTimer(room);
    clearBotTimers(room);
    room.contact.subPhase = "guessing";
    room.contact.countdownEndsAt = null;
    room.contact.activeClue = null;
    room.contact.winnerSide = winnerSide;
    if (summaryItem) {
      room.contact.lastOutcome = summaryItem;
      room.contact.logs = [summaryItem, ...room.contact.logs].slice(0, 12);
    }

    const guesserIds = room.players
      .filter((p) => p.playerId !== room.contact.wordmasterPlayerId)
      .map((p) => p.playerId);
    const wmInPlayers = room.players.some(
      (p) => p.playerId === room.contact.wordmasterPlayerId,
    );

    room.contact.winnerIds =
      winnerSide === "guessers"
        ? guesserIds
        : wmInPlayers
          ? [room.contact.wordmasterPlayerId]
          : [];
    room.status = "contact_finished";

    const pts = {};
    for (const id of room.contact.winnerIds) pts[id] = 20;
    recordSessionMatchResult(room, room.contact.winnerIds, pts);
    if (room.botConfig?.enabled) {
      setBotReaction(
        room,
        room.contact.winnerIds.includes(room.botConfig.botPlayerId)
          ? "won_round"
          : "lost_round",
      );
    }
  }

  function resolveContactCountdown(room) {
    if (room.status !== "contact_playing" || !room.contact) return;
    const ct = room.contact;
    if (ct.subPhase !== "countdown" || !ct.activeClue) return;
    clearContactTimer(room);
    clearBotTimers(room);

    const clue = ct.activeClue;
    ct.countdownEndsAt = null;
    ct.roundsUsed += 1;

    if (clue.targetWord === clue.responderGuess) {
      ct.revealedCount = Math.min(ct.secretWord.length, ct.revealedCount + 1);
      const item = {
        id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "contact",
        title: `CONTACT! (${clue.targetWord})`,
        detail: `Wordmaster failed to block! Prefix expands to "${ct.secretWord.slice(0, ct.revealedCount)}".`,
      };
      ct.lastOutcome = item;
      ct.logs = [item, ...ct.logs].slice(0, 12);
      ct.activeClue = null;
      ct.subPhase = "guessing";

      if (ct.revealedCount >= ct.secretWord.length) {
        finishContactMatch(room, "guessers", {
          id: `ct_win_${Date.now()}`,
          kind: "crack",
          title: `Guessers Revealed "${ct.secretWord}"!`,
          detail: "Every letter of the secret word was uncovered!",
        });
      } else if (ct.roundsUsed >= ct.maxRounds) {
        finishContactMatch(room, "wordmaster", {
          id: `ct_wm_${Date.now()}`,
          kind: "blocked",
          title: "Out of Rounds!",
          detail: `Wordmaster wins with secret word "${ct.secretWord}".`,
        });
      }
    } else {
      const item = {
        id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "mismatch",
        title: "MISMATCH!",
        detail: `${clue.creatorName} meant "${clue.targetWord}", ${clue.responderName} guessed "${clue.responderGuess}".`,
      };
      ct.lastOutcome = item;
      ct.logs = [item, ...ct.logs].slice(0, 12);
      ct.activeClue = null;
      ct.subPhase = "guessing";

      if (ct.roundsUsed >= ct.maxRounds) {
        finishContactMatch(room, "wordmaster", {
          id: `ct_wm_${Date.now()}`,
          kind: "blocked",
          title: "Out of Rounds!",
          detail: `Wordmaster wins with secret word "${ct.secretWord}".`,
        });
      }
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
  }

  function executeContactTrigger(room, responderId, responderName, guessWordRaw) {
    if (room.status !== "contact_playing" || !room.contact) return false;
    const ct = room.contact;
    if (ct.subPhase !== "guessing" || !ct.activeClue) return false;

    const cleanGuess = normalizeContactWord(guessWordRaw);
    if (!cleanGuess) return false;

    ct.activeClue.responderPlayerId = responderId;
    ct.activeClue.responderName = responderName;
    ct.activeClue.responderGuess = cleanGuess;
    ct.subPhase = "countdown";
    ct.countdownEndsAt = Date.now() + CONTACT_COUNTDOWN_SECONDS * 1000;

    clearContactTimer(room);
    room.contactTimer = setTimeout(() => {
      resolveContactCountdown(room);
    }, CONTACT_COUNTDOWN_SECONDS * 1000);

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeContactWordmasterGuess(room, guessRaw) {
    if (room.status !== "contact_playing" || !room.contact) return { hit: false };
    const ct = room.contact;
    if (!ct.activeClue) return { hit: false };
    const cleanGuess = normalizeContactWord(guessRaw);
    if (!cleanGuess) return { hit: false };

    if (cleanGuess === ct.activeClue.targetWord) {
      clearContactTimer(room);
      clearBotTimers(room);
      ct.roundsUsed += 1;
      ct.countdownEndsAt = null;
      const item = {
        id: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: "blocked",
        title: `BLOCKED! (${cleanGuess})`,
        detail: `Wordmaster intercepted "${ct.activeClue.clueText}" before Contact!`,
      };
      ct.lastOutcome = item;
      ct.logs = [item, ...ct.logs].slice(0, 12);
      ct.activeClue = null;
      ct.subPhase = "guessing";

      if (room.botConfig?.enabled) {
        setBotReaction(room, "blocked");
      }

      if (ct.roundsUsed >= ct.maxRounds) {
        finishContactMatch(room, "wordmaster", {
          id: `ct_wm_${Date.now()}`,
          kind: "blocked",
          title: "Out of Rounds!",
          detail: `Wordmaster defended "${ct.secretWord}" across ${ct.maxRounds} rounds.`,
        });
      }

      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return { hit: true };
    }

    return { hit: false };
  }

  function resetRoomToUno(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "uno_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.wordle = null;
    room.truthdare = null;
    room.contact = null;

    if (room.botConfig?.enabled) {
      syncBotRosterForGame(room);
    }

    const deck = createUnoDeck();
    const hands = {};
    const calledUnoById = {};
    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
      hands[member.playerId] = deck.splice(0, 7);
      calledUnoById[member.playerId] = false;
    }

    // Start discard pile with a clean non-Wild+4 card
    let firstIdx = deck.findIndex((c) => c.color !== "wild");
    if (firstIdx === -1) firstIdx = 0;
    const [topCard] = deck.splice(firstIdx, 1);

    room.uno = {
      drawPile: deck,
      discardPile: [topCard],
      activeColor: topCard.color === "wild" ? "red" : topCard.color,
      direction: 1,
      currentTurnIndex: 0,
      hands,
      calledUnoById,
      pendingUnoPlayerId: null,
      playedColorCounts: { red: 0, blue: 0, green: 0, yellow: 0 },
      lastEvent: `Match started! Top card is ${describeUnoCard(topCard)}.`,
      winnerIds: [],
    };

    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
  }

  function executeUnoPlayCard(room, actor, cardId, chosenColor = null) {
    if (room.status !== "uno_playing" || !room.uno) return false;
    const uno = room.uno;
    const turnIdx =
      ((uno.currentTurnIndex % room.players.length) + room.players.length) %
      room.players.length;
    const turnPlayer = room.players[turnIdx];
    if (!turnPlayer || turnPlayer.playerId !== actor.playerId) return false;

    const hand = uno.hands[actor.playerId] ?? [];
    const cardIdx = hand.findIndex((c) => c.id === cardId);
    if (cardIdx === -1) return false;

    const card = hand[cardIdx];
    const topCard = uno.discardPile[uno.discardPile.length - 1];
    if (!isPlayableUnoCard(card, topCard, uno.activeColor)) return false;
    if (card.color === "wild" && !UNO_COLORS.includes(chosenColor)) return false;

    clearBotTimers(room);
    hand.splice(cardIdx, 1);
    uno.discardPile.push(card);

    if (card.color !== "wild") {
      uno.activeColor = card.color;
      uno.playedColorCounts[card.color] =
        (uno.playedColorCounts[card.color] ?? 0) + 1;
    } else {
      uno.activeColor = chosenColor;
    }

    // Previous player's uncalled UNO window closes cleanly once someone else takes a turn
    if (uno.pendingUnoPlayerId && uno.pendingUnoPlayerId !== actor.playerId) {
      uno.pendingUnoPlayerId = null;
    }

    if (hand.length !== 1) {
      uno.calledUnoById[actor.playerId] = false;
    } else if (!uno.calledUnoById[actor.playerId]) {
      uno.pendingUnoPlayerId = actor.playerId;
    }

    uno.lastEvent = `${actor.displayName} played ${describeUnoCard(card, chosenColor)}!`;

    if (hand.length === 0) {
      uno.pendingUnoPlayerId = null;
      uno.winnerIds = [actor.playerId];
      room.status = "uno_finished";
      const remainingCardsSum = room.players.reduce(
        (sum, p) => sum + (uno.hands[p.playerId]?.length ?? 0),
        0,
      );
      recordSessionMatchResult(room, [actor.playerId], {
        [actor.playerId]: Math.max(10, remainingCardsSum * 2),
      });
      if (room.botConfig?.enabled) {
        setBotReaction(room, actor.isBot ? "won_round" : "lost_round");
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return true;
    }

    const n = room.players.length;
    let steps = 1;
    if (card.value === "reverse") {
      if (n === 2) {
        steps = 2; // Official 2-player rule: Reverse acts like Skip
      } else {
        uno.direction = uno.direction === 1 ? -1 : 1;
      }
    } else if (card.value === "skip") {
      steps = 2;
    } else if (card.value === "draw2" || card.value === "wild4") {
      const drawAmt = card.value === "wild4" ? 4 : 2;
      const victimIdx = (((turnIdx + uno.direction) % n) + n) % n;
      const victim = room.players[victimIdx];
      if (victim) {
        const penaltyCards = drawFromUnoPile(uno, drawAmt);
        uno.hands[victim.playerId].push(...penaltyCards);
        uno.calledUnoById[victim.playerId] = false;
        uno.lastEvent = `${actor.displayName} dropped ${describeUnoCard(card, chosenColor)}: ${victim.displayName} draws ${drawAmt}!`;
        if (room.botConfig?.enabled && actor.isBot) {
          setBotReaction(room, "scored");
        }
      }
      steps = 2;
    }

    uno.currentTurnIndex = (((turnIdx + uno.direction * steps) % n) + n) % n;
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeUnoDrawCard(room, actor) {
    if (room.status !== "uno_playing" || !room.uno) return false;
    const uno = room.uno;
    const n = room.players.length;
    const turnIdx = ((uno.currentTurnIndex % n) + n) % n;
    const turnPlayer = room.players[turnIdx];
    if (!turnPlayer || turnPlayer.playerId !== actor.playerId) return false;

    clearBotTimers(room);
    if (uno.pendingUnoPlayerId && uno.pendingUnoPlayerId !== actor.playerId) {
      uno.pendingUnoPlayerId = null;
    }

    const [drawn] = drawFromUnoPile(uno, 1);
    if (drawn) {
      uno.hands[actor.playerId].push(drawn);
      uno.calledUnoById[actor.playerId] = false;
    }
    uno.lastEvent = `${actor.displayName} drew 1 card.`;
    uno.currentTurnIndex = (((turnIdx + uno.direction) % n) + n) % n;
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeUnoCatch(room, catcher, targetPlayerId) {
    if (room.status !== "uno_playing" || !room.uno) return false;
    const uno = room.uno;
    const target = room.players.find((p) => p.playerId === targetPlayerId);
    if (!target) return false;
    const hand = uno.hands[targetPlayerId] ?? [];
    if (hand.length !== 1 || uno.calledUnoById[targetPlayerId]) return false;

    const penalty = drawFromUnoPile(uno, 2);
    hand.push(...penalty);
    uno.calledUnoById[targetPlayerId] = false;
    if (uno.pendingUnoPlayerId === targetPlayerId) {
      uno.pendingUnoPlayerId = null;
    }
    uno.lastEvent = `${catcher.displayName} caught ${target.displayName} forgetting UNO! (+2 penalty cards)`;
    if (room.botConfig?.enabled && catcher.isBot) {
      setBotReaction(room, "scored");
    }
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    return true;
  }

  function finishChessMatch(room, winnerIds, endReason) {
    if (!room.chess || room.status === "chess_finished") return;
    clearChessTimer(room);
    clearBotTimers(room);
    room.chess.lastTickAt = null;
    room.chess.drawOfferedBy = null;
    room.chess.endReason = endReason;
    room.chess.winnerIds = winnerIds;
    room.status = "chess_finished";

    const pts = {};
    if (winnerIds.length === 1) {
      pts[winnerIds[0]] = 20;
    } else {
      for (const m of room.players) pts[m.playerId] = 8;
    }
    recordSessionMatchResult(
      room,
      winnerIds.length === 1 ? winnerIds : [],
      pts,
    );

    if (room.botConfig?.enabled) {
      setBotReaction(
        room,
        winnerIds.length === 1 && winnerIds[0] === room.botConfig.botPlayerId
          ? "won_round"
          : "lost_round",
      );
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
  }

  function scheduleChessClockTimeout(room) {
    clearChessTimer(room);
    if (
      !room ||
      room.status !== "chess_playing" ||
      !room.chess ||
      room.chess.timeControl === "untimed"
    ) {
      return;
    }
    const ch = room.chess;
    const chess = createChessInstance(ch.fen);
    const activeColor = chess.turn();
    const remainingMs = activeColor === "w" ? ch.whiteMs : ch.blackMs;
    const safeDelay = Math.max(50, remainingMs);

    ch.lastTickAt = Date.now();
    room.chessTimer = setTimeout(() => {
      if (!rooms.has(room.code) || room.status !== "chess_playing" || !room.chess) {
        return;
      }
      if (activeColor === "w") room.chess.whiteMs = 0;
      else room.chess.blackMs = 0;
      const winnerId =
        activeColor === "w" ? room.chess.blackPlayerId : room.chess.whitePlayerId;
      finishChessMatch(
        room,
        [winnerId],
        `${activeColor === "w" ? "White" : "Black"} ran out of time`,
      );
    }, safeDelay);
  }

  function resetRoomToChess(room) {
    clearAllRoomTimers(room);
    room.matchResultRecorded = false;
    room.status = "chess_playing";
    room.bingo = null;
    room.npat = null;
    room.scribble = null;
    room.dots = null;
    room.wordbomb = null;
    room.uttt = null;
    room.battleship = null;
    room.justchat = null;
    room.wordle = null;
    room.truthdare = null;
    room.contact = null;
    room.uno = null;

    for (const member of room.players) {
      resetPlayerMatchFields(member);
      member.isReady = false;
    }

    const tc = room.chessTimeControl ?? "blitz";
    const spec = CHESS_TIME_CONTROLS[tc] ?? CHESS_TIME_CONTROLS.blitz;
    const chess = createChessInstance();

    room.chess = {
      fen: chess.fen(),
      whitePlayerId: room.players[0]?.playerId ?? "",
      blackPlayerId: room.players[1]?.playerId ?? "",
      timeControl: tc,
      whiteMs: spec.baseMs,
      blackMs: spec.baseMs,
      incrementMs: spec.incrementMs,
      lastTickAt: tc === "untimed" ? null : Date.now(),
      lastMove: null,
      moves: [],
      drawOfferedBy: null,
      endReason: null,
      winnerIds: [],
    };
    if (room.botConfig) {
      room.botConfig.reaction = null;
    }
    scheduleChessClockTimeout(room);
  }

  function executeChessMove(room, mover, { from, to, promotion = "q" }) {
    if (room.status !== "chess_playing" || !room.chess) return { ok: false };
    const ch = room.chess;
    const chess = createChessInstance(ch.fen);
    const activeColor = chess.turn();
    const expectedId = activeColor === "w" ? ch.whitePlayerId : ch.blackPlayerId;
    if (mover.playerId !== expectedId) {
      return { ok: false, error: "Not your turn." };
    }

    const now = Date.now();
    const elapsed =
      ch.timeControl !== "untimed" && ch.lastTickAt
        ? Math.max(0, now - ch.lastTickAt)
        : 0;

    if (ch.timeControl !== "untimed") {
      if (activeColor === "w") {
        if (ch.whiteMs - elapsed <= 0) {
          ch.whiteMs = 0;
          finishChessMatch(room, [ch.blackPlayerId], "White ran out of time");
          return { ok: false };
        }
      } else if (ch.blackMs - elapsed <= 0) {
        ch.blackMs = 0;
        finishChessMatch(room, [ch.whitePlayerId], "Black ran out of time");
        return { ok: false };
      }
    }

    let applied = null;
    try {
      applied = chess.move({ from, to, promotion });
    } catch {
      return { ok: false, error: "Illegal chess move." };
    }
    if (!applied) return { ok: false, error: "Illegal chess move." };

    clearChessTimer(room);
    if (ch.timeControl !== "untimed") {
      if (activeColor === "w") {
        ch.whiteMs = Math.max(0, ch.whiteMs - elapsed) + ch.incrementMs;
      } else {
        ch.blackMs = Math.max(0, ch.blackMs - elapsed) + ch.incrementMs;
      }
    }

    ch.fen = chess.fen();
    ch.lastMove = { from: applied.from, to: applied.to };
    ch.drawOfferedBy = null;
    ch.moves.push({
      moveNumber: ch.moves.length + 1,
      san: applied.san,
      from: applied.from,
      to: applied.to,
      color: activeColor,
    });

    if (room.botConfig?.enabled && applied.captured) {
      setBotReaction(room, mover.isBot ? "scored" : "blocked");
    }

    const endState = evaluateChessEndState(chess);
    if (endState.isOver) {
      const winnerIds =
        endState.winnerColor === "w"
          ? [ch.whitePlayerId]
          : endState.winnerColor === "b"
            ? [ch.blackPlayerId]
            : [ch.whitePlayerId, ch.blackPlayerId];
      finishChessMatch(room, winnerIds, endState.reason);
      return { ok: true };
    }

    scheduleChessClockTimeout(room);
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return { ok: true };
  }

  function executeWordleGuess(room, guesser, wordUpper) {
    if (room.status !== "wordle_playing" || !room.wordle) return false;
    const prog = room.wordle.progressById[guesser.playerId];
    if (!prog || prog.finished) return false;

    const evalArr = evaluateWordleGuess(wordUpper, room.wordle.secretWord);
    prog.rows.push({ word: wordUpper, eval: evalArr });
    if (wordUpper === room.wordle.secretWord) {
      prog.solved = true;
      prog.finished = true;
    } else if (prog.rows.length >= WORDLE_MAX_GUESSES) {
      prog.finished = true;
    }

    if (prog.solved && !room.wordle.winnerIds.includes(guesser.playerId)) {
      room.wordle.winnerIds.push(guesser.playerId);
    }

    const everyoneDone = room.players.every(
      (p) => room.wordle.progressById[p.playerId]?.finished,
    );
    const someoneSolved = room.wordle.winnerIds.length > 0;

    if (someoneSolved || everyoneDone) {
      room.status = "wordle_finished";
      clearBotTimers(room);
      const wPts = {};
      for (const m of room.players) {
        const mp = room.wordle.progressById[m.playerId];
        wPts[m.playerId] = mp?.solved ? Math.max(5, (7 - mp.rows.length) * 8) : 0;
      }
      recordSessionMatchResult(room, room.wordle.winnerIds.slice(0, 1), wPts);
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          room.wordle.winnerIds[0] === room.botConfig.botPlayerId
            ? "won_round"
            : "lost_round",
        );
      }
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    if (room.status === "wordle_playing" && !guesser.isBot) {
      scheduleBotTurnIfNeeded(room);
    }
    return true;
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
      const bingoPts = {};
      for (const member of room.players) {
        const lines = getCompletedBingoLines(
          member.bingoBoard,
          room.bingo.calledNumbers,
        ).length;
        bingoPts[member.playerId] = lines * 8;
      }
      recordSessionMatchResult(room, callerFirst, bingoPts);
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
      member.npatTimestamps = createEmptyNpatTimestamps();
      member.npatDone = false;
    }

    const writingMs = NPAT_WRITING_SECONDS * 1000;
    const now = Date.now();
    room.status = "npat_writing";
    room.npat.writingStartedAt = now;
    room.npat.writingEndsAt = now + writingMs;
    scheduleNpatWritingEnd(room, writingMs);
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeWordBombSubmit(room, player, cleanWord) {
    if (room.status !== "wordbomb_playing" || !room.wordbomb) return;
    clearWordBombTimer(room);
    clearBotTimers(room);

    const turnIdx = room.wordbomb.currentTurnIndex % room.players.length;
    const evt = {
      id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.playerId,
      displayName: player.displayName,
      word: cleanWord,
      prompt: room.wordbomb.prompt,
      exploded: false,
    };
    room.wordbomb.usedWords.push(cleanWord);
    room.wordbomb.lastEvent = evt;
    room.wordbomb.history = [evt, ...room.wordbomb.history].slice(0, 12);

    if (player.isBot && cleanWord.length >= 7) {
      setBotReaction(room, "scored");
    }

    room.wordbomb.currentTurnIndex = findNextAliveWordBombIndex(room, turnIdx);
    room.wordbomb.prompt = pickNextWordBombPrompt(room.wordbomb.prompt);
    scheduleWordBombFuse(room);
    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
  }

  function executeUtttMove(room, mover, boardIdx, cellIdx) {
    if (room.status !== "uttt_playing" || !room.uttt) return false;
    const moverIdx = room.players.findIndex((p) => p.playerId === mover.playerId);
    const mark = moverIdx === 0 ? "X" : "O";

    if (room.uttt.variant === "classic") {
      if (boardIdx !== 0) return false;
      const cells = room.uttt.boards[0];
      if (cells[cellIdx] !== null) return false;
      const nextCells = [...cells];
      nextCells[cellIdx] = mark;
      room.uttt.boards = room.uttt.boards.map((b, i) =>
        i === 0 ? nextCells : b,
      );
      room.uttt.lastMove = { boardIdx: 0, cellIdx, mark };
      const outcome = check3x3Outcome(nextCells);
      room.uttt.globalWinner = outcome;

      if (room.botConfig?.enabled) {
        setBotReaction(room, mover.isBot ? "scored" : "blocked");
      }

      if (outcome !== null) {
        room.status = "uttt_finished";
        if (outcome === "D") {
          room.uttt.winnerIds = room.players.map((p) => p.playerId);
        } else {
          const winIdx = outcome === "X" ? 0 : 1;
          room.uttt.winnerIds = room.players[winIdx]
            ? [room.players[winIdx].playerId]
            : [];
        }
        const classicPts = {};
        room.uttt.winnerIds.forEach((id) => {
          classicPts[id] = outcome === "D" ? 10 : 15;
        });
        recordSessionMatchResult(
          room,
          outcome === "D" ? [] : room.uttt.winnerIds,
          classicPts,
        );
      } else {
        room.uttt.currentTurnIndex =
          (room.uttt.currentTurnIndex + 1) % room.players.length;
      }

      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return true;
    }

    const prevMini = room.uttt.miniWinners[boardIdx];

    const next = applyUtttMove(
      room.uttt.boards,
      room.uttt.miniWinners,
      boardIdx,
      cellIdx,
      mark,
    );
    room.uttt.boards = next.boards;
    room.uttt.miniWinners = next.miniWinners;
    room.uttt.activeBoard = next.activeBoard;
    room.uttt.globalWinner = next.globalWinner;
    room.uttt.lastMove = next.lastMove;

    if (room.botConfig?.enabled && prevMini === null && next.miniWinners[boardIdx]) {
      setBotReaction(room, next.miniWinners[boardIdx] === mark && mover.isBot ? "scored" : "blocked");
    }

    if (next.globalWinner !== null) {
      room.status = "uttt_finished";
      if (next.globalWinner === "D") {
        room.uttt.winnerIds = room.players.map((p) => p.playerId);
      } else {
        const winIdx = next.globalWinner === "X" ? 0 : 1;
        room.uttt.winnerIds = room.players[winIdx]
          ? [room.players[winIdx].playerId]
          : [];
      }
      const utttPts = {};
      room.uttt.winnerIds.forEach((id) => {
        utttPts[id] = next.globalWinner === "D" ? 10 : 15;
      });
      recordSessionMatchResult(
        room,
        next.globalWinner === "D" ? [] : room.uttt.winnerIds,
        utttPts,
      );
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          room.uttt.winnerIds.includes(room.botConfig.botPlayerId) &&
            next.globalWinner !== "D"
            ? "won_round"
            : "lost_round",
        );
      }
    } else {
      room.uttt.currentTurnIndex =
        (room.uttt.currentTurnIndex + 1) % room.players.length;
    }

    room.updatedAt = new Date().toISOString();
    broadcastRoom(room);
    scheduleBotTurnIfNeeded(room);
    return true;
  }

  function executeBattleshipFire(room, shooter, cellIdx) {
    if (room.status !== "battleship_playing" || !room.battleship) return false;
    const defender = room.players.find((p) => p.playerId !== shooter.playerId);
    if (!defender) return false;
    if (shooter.battleshipShots.includes(cellIdx)) return false;

    const prevAnalysis = analyzeBattleshipBoard(
      defender.battleshipFleet,
      shooter.battleshipShots,
    );
    shooter.battleshipShots.push(cellIdx);
    const nextAnalysis = analyzeBattleshipBoard(
      defender.battleshipFleet,
      shooter.battleshipShots,
    );

    const hit = nextAnalysis.hits.includes(cellIdx);
    const newlySunk = nextAnalysis.sunkShips.find(
      (s) => !prevAnalysis.sunkShips.some((ps) => ps.id === s.id),
    );

    room.battleship.lastShot = {
      cellIdx,
      coord: formatCoordLabel(cellIdx),
      byPlayerId: shooter.playerId,
      byDisplayName: shooter.displayName,
      hit,
      sunkShipName: newlySunk?.name ?? null,
    };

    if (room.botConfig?.enabled) {
      if (shooter.isBot && hit) {
        setBotReaction(room, "scored");
      } else if (!shooter.isBot && newlySunk) {
        setBotReaction(room, "blocked");
      }
    }

    if (nextAnalysis.allSunk) {
      room.battleship.winnerIds = [shooter.playerId];
      room.status = "battleship_finished";
      const bsPts = {};
      for (const member of room.players) {
        const opp = room.players.find((o) => o.playerId !== member.playerId);
        const hitsLanded = opp
          ? analyzeBattleshipBoard(opp.battleshipFleet, member.battleshipShots)
              .hits.length
          : 0;
        bsPts[member.playerId] = hitsLanded * 3;
      }
      recordSessionMatchResult(room, room.battleship.winnerIds, bsPts);
      if (room.botConfig?.enabled) {
        setBotReaction(
          room,
          shooter.isBot ? "won_round" : "lost_round",
        );
      }
    } else {
      room.battleship.currentTurnIndex =
        (room.battleship.currentTurnIndex + 1) % room.players.length;
    }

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
      const dotsPts = {};
      for (const member of room.players) {
        dotsPts[member.playerId] = (member.dotsScore ?? 0) * 5;
      }
      recordSessionMatchResult(room, room.dots.winnerIds, dotsPts);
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
    // Contact runs smart Bot teammates/Wordmaster even when Play vs Bot is OFF in <3 player rooms
    if (room?.status === "contact_playing" && room.contact) {
      const ct = room.contact;
      const difficulty = room.botConfig?.difficulty ?? "medium";
      const humans = room.players.filter((p) => !p.isBot);
      const roomBot = room.players.find((p) => p.isBot) ?? null;
      const hasSparkBot = room.players.length < 3;
      const botIsWordmaster =
        ct.wordmasterPlayerId === "contact_bot_wm" ||
        (roomBot && ct.wordmasterPlayerId === roomBot.playerId);

      clearBotTimers(room);
      if (ct.subPhase === "guessing") {
        if (ct.activeClue) {
          // If a human posted a clue and SparkBot / non-Wordmaster Bot can respond:
          if (
            ct.activeClue.creatorPlayerId !== "contact_bot_guesser" &&
            (!roomBot || ct.activeClue.creatorPlayerId !== roomBot.playerId) &&
            (hasSparkBot || (roomBot && !botIsWordmaster))
          ) {
            const responderId =
              roomBot && !botIsWordmaster ? roomBot.playerId : "contact_bot_guesser";
            const responderName =
              roomBot && !botIsWordmaster ? roomBot.displayName : "SparkBot";
            if (room.botConfig) {
              room.botConfig.isThinking = true;
              broadcastRoom(room);
            }
            const delay =
              difficulty === "beginner"
                ? 2800
                : difficulty === "medium"
                  ? 2100
                  : 1500;
            registerBotTimeout(room, delay, () => {
              if (
                room.status !== "contact_playing" ||
                room.contact?.subPhase !== "guessing" ||
                !room.contact?.activeClue
              ) {
                return;
              }
              if (room.botConfig) room.botConfig.isThinking = false;
              const botGuess = pickContactBotActionWord({
                clueText: room.contact.activeClue.clueText,
                trueTarget: room.contact.activeClue.targetWord,
                prefix: room.contact.secretWord.slice(0, room.contact.revealedCount),
                difficulty,
                role: "guesser",
              });
              executeContactTrigger(room, responderId, responderName, botGuess);
            });
          }
        } else if (hasSparkBot || (roomBot && !botIsWordmaster)) {
          // Solo / 2-player helper: SparkBot offers a prefix clue if no clue is active after 3.2s
          const clueCreatorId =
            roomBot && !botIsWordmaster ? roomBot.playerId : "contact_bot_guesser";
          const clueCreatorName =
            roomBot && !botIsWordmaster ? roomBot.displayName : "SparkBot";
          registerBotTimeout(room, 3200, () => {
            if (
              room.status !== "contact_playing" ||
              room.contact?.subPhase !== "guessing" ||
              room.contact?.activeClue
            ) {
              return;
            }
            const prefix = room.contact.secretWord.slice(
              0,
              room.contact.revealedCount,
            );
            const entry = pickContactBotClue(prefix, room.contact.usedClueWords);
            room.contact.usedClueWords.push(entry.word);
            room.contact.activeClue = {
              id: `clue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              creatorPlayerId: clueCreatorId,
              creatorName: clueCreatorName,
              clueText: entry.clue,
              targetWord: entry.word,
              responderPlayerId: null,
              responderName: null,
              responderGuess: null,
            };
            room.updatedAt = new Date().toISOString();
            broadcastRoom(room);
          });
        }
      } else if (ct.subPhase === "countdown" && ct.activeClue && botIsWordmaster) {
        // Wordmaster Bot tries to guess the clue before 10s runs out
        if (room.botConfig) {
          room.botConfig.isThinking = true;
          broadcastRoom(room);
        }
        const blockDelay =
          difficulty === "beginner"
            ? 7200
            : difficulty === "medium"
              ? 5200
              : 3400;
        registerBotTimeout(room, blockDelay, () => {
          if (
            room.status !== "contact_playing" ||
            room.contact?.subPhase !== "countdown" ||
            !room.contact?.activeClue
          ) {
            return;
          }
          if (room.botConfig) room.botConfig.isThinking = false;
          const blockWord = pickContactBotActionWord({
            clueText: room.contact.activeClue.clueText,
            trueTarget: room.contact.activeClue.targetWord,
            prefix: room.contact.secretWord.slice(0, room.contact.revealedCount),
            difficulty,
            role: "wordmaster",
          });
          const res = executeContactWordmasterGuess(room, blockWord);
          if (!res.hit && room.botConfig?.enabled) {
            broadcastRoom(room);
          }
        });
      }
      if (humans.length > 0 && !room.botConfig?.enabled) return;
      return;
    }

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
          const botElapsed = Math.max(
            200,
            Date.now() - (room.npat.writingStartedAt ?? Date.now()),
          );
          bot.npatTimestamps = {
            ...(bot.npatTimestamps ?? createEmptyNpatTimestamps()),
            [cat]: plan.answers[cat] ? botElapsed : null,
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
      return;
    }

    // 5. Word Bomb Bot Turn
    if (room.status === "wordbomb_playing" && room.wordbomb) {
      const turnPlayer =
        room.players[room.wordbomb.currentTurnIndex % room.players.length];
      if (!turnPlayer?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);

      const word = pickWordBombBotWord(
        room.wordbomb.prompt,
        room.wordbomb.usedWords,
        difficulty,
      );
      if (!word) return; // Beginner misses tricky prompt until fuse pops

      const delay =
        difficulty === "beginner"
          ? 2400 + Math.round(Math.random() * 1000)
          : difficulty === "medium"
            ? 1700 + Math.round(Math.random() * 900)
            : 1200 + Math.round(Math.random() * 600);
      registerBotTimeout(room, delay, () => {
        if (room.status !== "wordbomb_playing" || !room.wordbomb) return;
        room.botConfig.isThinking = false;
        executeWordBombSubmit(room, bot, word);
      });
      return;
    }

    // 6. Ultimate Tic-Tac-Toe Bot Turn
    if (room.status === "uttt_playing" && room.uttt) {
      const turnIdx = room.uttt.currentTurnIndex % room.players.length;
      const turnPlayer = room.players[turnIdx];
      if (!turnPlayer?.isBot) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      const botMark = turnIdx === 0 ? "X" : "O";
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "uttt_playing" || !room.uttt) return;
        room.botConfig.isThinking = false;
        const move =
          room.uttt.variant === "classic"
            ? (() => {
                const cellIdx = pickClassicTttBotMove(
                  room.uttt.boards[0],
                  botMark,
                  difficulty,
                );
                return cellIdx === null ? null : { boardIdx: 0, cellIdx };
              })()
            : pickUtttBotMove(
                room.uttt.boards,
                room.uttt.miniWinners,
                room.uttt.activeBoard,
                botMark,
                difficulty,
              );
        if (move) {
          executeUtttMove(room, bot, move.boardIdx, move.cellIdx);
        }
      });
      return;
    }

    // 7. Grid Battleship Bot Fleet Setup & Firing
    if (room.status === "battleship_setup" && room.battleship && !bot.isReady) {
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "battleship_setup" || !room.battleship) return;
        room.botConfig.isThinking = false;
        bot.battleshipFleet = generateRandomFleet();
        bot.isReady = true;
        const everyoneReady =
          room.players.length >= 2 &&
          room.players.every(
            (p) => p.isReady && isValidFleetPlacement(p.battleshipFleet),
          );
        if (everyoneReady) {
          room.status = "battleship_playing";
          room.battleship.currentTurnIndex = 0;
        }
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
      });
      return;
    }

    if (room.status === "battleship_playing" && room.battleship) {
      const turnPlayer =
        room.players[room.battleship.currentTurnIndex % room.players.length];
      if (!turnPlayer?.isBot) return;
      const humanDefender = room.players.find((p) => p.playerId !== bot.playerId);
      if (!humanDefender) return;

      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);
      registerBotTimeout(room, getBotDelayMs(difficulty), () => {
        if (room.status !== "battleship_playing" || !room.battleship) return;
        room.botConfig.isThinking = false;
        const analysis = analyzeBattleshipBoard(
          humanDefender.battleshipFleet,
          bot.battleshipShots,
        );
        const sunkCells = analysis.sunkShips.flatMap((s) => s.cells);
        const shot = pickBattleshipBotShot(
          bot.battleshipShots,
          analysis.hits,
          sunkCells,
          difficulty,
        );
        if (shot !== null) {
          executeBattleshipFire(room, bot, shot);
        }
      });
      return;
    }

    // 8. Wordle Race Bot AI (steps smoothly through guesses to solve secretWord)
    if (room.status === "wordle_playing" && room.wordle) {
      const botProg = room.wordle.progressById[bot.playerId];
      if (!botProg || botProg.finished) return;
      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);

      const delay =
        difficulty === "beginner"
          ? 2700 + Math.round(Math.random() * 900)
          : difficulty === "medium"
            ? 2000 + Math.round(Math.random() * 800)
            : 1450 + Math.round(Math.random() * 600);

      registerBotTimeout(room, delay, () => {
        if (room.status !== "wordle_playing" || !room.wordle) return;
        room.botConfig.isThinking = false;
        const bp = room.wordle.progressById[bot.playerId];
        if (!bp || bp.finished) return;
        const prevWords = bp.rows.map((r) => r.word);
        const guess = pickWordleBotGuess(
          room.wordle.secretWord,
          prevWords,
          difficulty,
        );
        executeWordleGuess(room, bot, guess);
        if (room.status === "wordle_playing" && !bp.finished) {
          scheduleBotTurnIfNeeded(room);
        }
      });
      return;
    }

    // 9. UNO Bot Turn + Auto Catch Missed UNO
    if (room.status === "uno_playing" && room.uno) {
      const uno = room.uno;
      const n = room.players.length;
      const turnIdx = ((uno.currentTurnIndex % n) + n) % n;
      const turnPlayer = room.players[turnIdx];
      clearBotTimers(room);

      // Catch missed UNO by another player
      if (
        uno.pendingUnoPlayerId &&
        turnPlayer &&
        uno.pendingUnoPlayerId !== turnPlayer.playerId
      ) {
        const catcherBot = room.players.find(
          (p) => p.isBot && p.playerId !== uno.pendingUnoPlayerId,
        );
        const catchChance =
          difficulty === "pro" ? 0.95 : difficulty === "medium" ? 0.65 : 0.25;
        if (catcherBot && Math.random() < catchChance) {
          const targetId = uno.pendingUnoPlayerId;
          registerBotTimeout(room, 1400, () => {
            executeUnoCatch(room, catcherBot, targetId);
            scheduleBotTurnIfNeeded(room);
          });
          return;
        }
      }

      if (!turnPlayer?.isBot) return;
      room.botConfig.isThinking = true;
      broadcastRoom(room);

      const delay =
        difficulty === "beginner"
          ? 2000 + Math.round(Math.random() * 800)
          : difficulty === "medium"
            ? 1500 + Math.round(Math.random() * 700)
            : 1100 + Math.round(Math.random() * 450);

      registerBotTimeout(room, delay, () => {
        if (room.status !== "uno_playing" || !room.uno) return;
        room.botConfig.isThinking = false;
        const currIdx =
          ((room.uno.currentTurnIndex % room.players.length) +
            room.players.length) %
          room.players.length;
        const activeBot = room.players[currIdx];
        if (!activeBot?.isBot) return;

        const nextIdx =
          (((currIdx + room.uno.direction) % room.players.length) +
            room.players.length) %
          room.players.length;
        const nextPlayer = room.players[nextIdx];
        const nextCount = room.uno.hands[nextPlayer?.playerId]?.length ?? 7;

        const topCard =
          room.uno.discardPile[room.uno.discardPile.length - 1];
        const botHand = room.uno.hands[activeBot.playerId] ?? [];
        const decision = pickUnoBotAction({
          hand: botHand,
          topCard,
          activeColor: room.uno.activeColor,
          nextPlayerCardCount: nextCount,
          playedColorCounts: room.uno.playedColorCounts,
          difficulty,
        });

        if (decision.action === "play" && decision.card) {
          if (decision.callUno && botHand.length === 2) {
            room.uno.calledUnoById[activeBot.playerId] = true;
          }
          executeUnoPlayCard(
            room,
            activeBot,
            decision.card.id,
            decision.chosenColor,
          );
        } else {
          executeUnoDrawCard(room, activeBot);
        }
      });
      return;
    }

    // 10. Chess Async Non-Blocking Alpha-Beta AI
    if (room.status === "chess_playing" && room.chess) {
      const chess = createChessInstance(room.chess.fen);
      const activeId =
        chess.turn() === "w"
          ? room.chess.whitePlayerId
          : room.chess.blackPlayerId;
      const turnPlayer = room.players.find((p) => p.playerId === activeId);
      if (!turnPlayer?.isBot) return;

      clearBotTimers(room);
      room.botConfig.isThinking = true;
      broadcastRoom(room);

      const expectedFen = room.chess.fen;
      const thinkDelay =
        difficulty === "beginner" ? 1100 : difficulty === "medium" ? 950 : 800;

      registerBotTimeout(room, thinkDelay, async () => {
        if (
          !rooms.has(room.code) ||
          room.status !== "chess_playing" ||
          !room.chess ||
          room.chess.fen !== expectedFen
        ) {
          return;
        }
        const chosenMove = await pickChessBotMoveAsync(expectedFen, difficulty);
        if (
          !rooms.has(room.code) ||
          room.status !== "chess_playing" ||
          !room.chess ||
          room.chess.fen !== expectedFen
        ) {
          return;
        }
        room.botConfig.isThinking = false;
        if (chosenMove) {
          executeChessMove(room, turnPlayer, {
            from: chosenMove.from,
            to: chosenMove.to,
            promotion: chosenMove.promotion ?? "q",
          });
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
    const isWordBombState =
      room.status === "wordbomb_playing" || room.status === "wordbomb_finished";
    const isUtttState =
      room.status === "uttt_playing" || room.status === "uttt_finished";
    const isBattleshipState =
      room.status === "battleship_setup" ||
      room.status === "battleship_playing" ||
      room.status === "battleship_finished";
    const isJustChatState = room.status === "justchat_active";
    const isWordleState =
      room.status === "wordle_playing" || room.status === "wordle_finished";
    const isTruthDareState = room.status === "truthdare_active";
    const isContactState =
      room.status === "contact_playing" || room.status === "contact_finished";
    const isUnoState =
      room.status === "uno_playing" || room.status === "uno_finished";
    const isChessState =
      room.status === "chess_playing" || room.status === "chess_finished";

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
        const { cellPoints, clashStatus, roundTotals } = computeNpatRoundScores(
          room.players,
          room.npat.approvals,
        );
        scoringEntries = room.players.map((p) => ({
          playerId: p.playerId,
          displayName: p.displayName,
          avatarId: p.avatarId ?? 0,
          avatarColor: p.avatarColor ?? 0,
          isBot: Boolean(p.isBot),
          answers: p.npatAnswers ?? createEmptyNpatAnswers(),
          timestamps: p.npatTimestamps ?? createEmptyNpatTimestamps(),
          approvals: room.npat.approvals?.[p.playerId] ?? {
            name: false,
            place: false,
            animal: false,
            thing: false,
          },
          points: cellPoints[p.playerId],
          clashStatus: clashStatus[p.playerId],
          roundTotal: roundTotals[p.playerId] ?? 0,
        }));
      }
      npatSnapshot = {
        round: room.npat.round,
        maxRounds: room.npat.maxRounds,
        stopperPlayerId: stopper?.playerId ?? "",
        currentLetter: room.npat.currentLetter,
        usedLetters: room.npat.usedLetters,
        writingStartedAt: room.npat.writingStartedAt ?? null,
        writingEndsAt: room.npat.writingEndsAt,
        graceTriggeredBy: room.npat.graceTriggeredBy,
        serverNow: Date.now(),
        myAnswers: recipient?.npatAnswers ?? createEmptyNpatAnswers(),
        myTimestamps: recipient?.npatTimestamps ?? createEmptyNpatTimestamps(),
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

    const currentWordBombPlayer =
      room.status === "wordbomb_playing" && room.wordbomb
        ? (room.players[room.wordbomb.currentTurnIndex % room.players.length] ??
          null)
        : null;

    const currentUtttPlayer =
      room.status === "uttt_playing" && room.uttt
        ? (room.players[room.uttt.currentTurnIndex % room.players.length] ??
          null)
        : null;

    let battleshipSnapshot = null;
    if (isBattleshipState && room.battleship && recipient) {
      const opponent =
        room.players.find((p) => p.playerId !== recipient.playerId) ?? null;
      const enemyAnalysis = opponent
        ? analyzeBattleshipBoard(
            opponent.battleshipFleet,
            recipient.battleshipShots,
          )
        : { hits: [], misses: [], sunkShips: [] };
      const myAnalysis = opponent
        ? analyzeBattleshipBoard(
            recipient.battleshipFleet,
            opponent.battleshipShots,
          )
        : { hits: [], misses: [], sunkShips: [] };
      const currentBsPlayer =
        room.status === "battleship_playing"
          ? (room.players[
              room.battleship.currentTurnIndex % room.players.length
            ] ?? null)
          : null;

      battleshipSnapshot = {
        gridSize: BATTLESHIP_GRID_SIZE,
        myFleet: recipient.battleshipFleet ?? [],
        myShots: recipient.battleshipShots ?? [],
        myHitsOnEnemy: enemyAnalysis.hits,
        myMissesOnEnemy: enemyAnalysis.misses,
        enemySunkShips: enemyAnalysis.sunkShips,
        enemyShotsOnMe: opponent?.battleshipShots ?? [],
        mySunkShips: myAnalysis.sunkShips,
        opponentPlayerId: opponent?.playerId ?? null,
        opponentDisplayName: opponent?.displayName ?? null,
        currentTurnPlayerId: currentBsPlayer?.playerId ?? null,
        lastShot: room.battleship.lastShot,
        winnerIds: room.battleship.winnerIds,
      };
    }

    let justchatSnapshot = null;
    if (isJustChatState && room.justchat) {
      const nowMs = Date.now();
      const typingNames = [];
      for (const [tid, ts] of Object.entries(room.justchat.typingById ?? {})) {
        if (tid !== recipientPlayerId && nowMs - ts < 4500) {
          const typer = room.players.find((p) => p.playerId === tid);
          if (typer) typingNames.push(typer.displayName);
        }
      }
      justchatSnapshot = {
        messages: room.justchat.messages,
        typingNames,
      };
    }

    let wordleSnapshot = null;
    if (isWordleState && room.wordle && recipient) {
      const myProg = room.wordle.progressById[recipient.playerId] ?? {
        rows: [],
        solved: false,
        finished: false,
        hintReveal: null,
      };
      const opponents = room.players
        .filter((p) => p.playerId !== recipient.playerId)
        .map((p) => {
          const opProg = room.wordle.progressById[p.playerId] ?? {
            rows: [],
            solved: false,
            finished: false,
          };
          return {
            playerId: p.playerId,
            displayName: p.displayName,
            avatarId: p.avatarId ?? 0,
            avatarColor: p.avatarColor ?? 0,
            isBot: Boolean(p.isBot),
            solved: Boolean(opProg.solved),
            finished: Boolean(opProg.finished),
            // Strictly strip letters from opponent progress so race stays spoiler-free
            rowEvals: opProg.rows.map((r) => r.eval),
          };
        });
      const canSeeSecret =
        myProg.finished || room.status === "wordle_finished";
      wordleSnapshot = {
        myRows: myProg.rows,
        mySolved: Boolean(myProg.solved),
        myFinished: Boolean(myProg.finished),
        hintUsed: Boolean(myProg.hintReveal),
        hintReveal: myProg.hintReveal,
        revealedSecret: canSeeSecret ? room.wordle.secretWord : null,
        opponents,
        winnerIds: room.wordle.winnerIds,
      };
    }

    const truthdareSnapshot =
      isTruthDareState && room.truthdare
        ? {
            vibe: room.truthdare.vibe,
            participants: room.truthdare.participants,
            selectedParticipantId: room.truthdare.selectedParticipantId,
            spinAngleDeg: room.truthdare.spinAngleDeg,
            spinNonce: room.truthdare.spinNonce,
            currentCard: room.truthdare.currentCard,
            customQueueCount: room.truthdare.customQueue.length,
          }
        : null;

    let contactSnapshot = null;
    if (isContactState && room.contact) {
      const ct = room.contact;
      const isWm = ct.wordmasterPlayerId === recipientPlayerId;
      const canSeeSecret = isWm || room.status === "contact_finished";
      contactSnapshot = {
        subPhase: ct.subPhase,
        wordmasterPlayerId: ct.wordmasterPlayerId,
        revealedPrefix: ct.secretWord.slice(0, ct.revealedCount),
        secretLength: ct.secretWord.length,
        revealedSecret: canSeeSecret ? ct.secretWord : null,
        roundsUsed: ct.roundsUsed,
        maxRounds: ct.maxRounds,
        activeClue: ct.activeClue
          ? {
              id: ct.activeClue.id,
              creatorPlayerId: ct.activeClue.creatorPlayerId,
              creatorName: ct.activeClue.creatorName,
              clueText: ct.activeClue.clueText,
              responderPlayerId: ct.activeClue.responderPlayerId,
              responderName: ct.activeClue.responderName,
            }
          : null,
        countdownEndsAt: ct.countdownEndsAt,
        serverNow: Date.now(),
        lastOutcome: ct.lastOutcome,
        logs: ct.logs,
        winnerSide: ct.winnerSide,
        winnerIds: ct.winnerIds,
      };
    }

    let unoSnapshot = null;
    if (isUnoState && room.uno) {
      const uno = room.uno;
      const n = Math.max(1, room.players.length);
      const turnIdx = ((uno.currentTurnIndex % n) + n) % n;
      const activeUnoPlayer = room.players[turnIdx] ?? null;
      const topCard = uno.discardPile[uno.discardPile.length - 1];
      unoSnapshot = {
        myHand: recipient ? (uno.hands[recipient.playerId] ?? []) : [],
        topCard,
        activeColor: uno.activeColor,
        direction: uno.direction,
        currentTurnPlayerId: activeUnoPlayer?.playerId ?? null,
        drawPileCount: uno.drawPile.length,
        players: room.players.map((p) => ({
          playerId: p.playerId,
          displayName: p.displayName,
          avatarId: p.avatarId ?? 0,
          avatarColor: p.avatarColor ?? 0,
          isBot: Boolean(p.isBot),
          cardCount: uno.hands[p.playerId]?.length ?? 0,
          calledUno: Boolean(uno.calledUnoById[p.playerId]),
        })),
        pendingUnoPlayerId: uno.pendingUnoPlayerId,
        lastEvent: uno.lastEvent,
        winnerIds: uno.winnerIds,
      };
    }

    let chessSnapshot = null;
    if (isChessState && room.chess) {
      const ch = room.chess;
      const chess = createChessInstance(ch.fen);
      chessSnapshot = {
        fen: ch.fen,
        turn: chess.turn(),
        whitePlayerId: ch.whitePlayerId,
        blackPlayerId: ch.blackPlayerId,
        timeControl: ch.timeControl,
        whiteMs: ch.whiteMs,
        blackMs: ch.blackMs,
        incrementMs: ch.incrementMs,
        lastTickAt: ch.lastTickAt,
        serverNow: Date.now(),
        inCheck: chess.inCheck(),
        lastMove: ch.lastMove,
        moves: ch.moves,
        captured: getCapturedAndAdvantage(chess),
        drawOfferedBy: ch.drawOfferedBy,
        endReason: ch.endReason,
        winnerIds: ch.winnerIds,
      };
    }

    const guessedSet = new Set(room.scribble?.guessedPlayerIds ?? []);

    let sessionLeaderId = null;
    let bestWins = -1;
    let bestPoints = -1;
    let hasAnySessionScore = false;
    for (const p of room.players) {
      const w = p.sessionWins ?? 0;
      const pts = p.sessionPoints ?? 0;
      if (w > 0 || pts > 0) hasAnySessionScore = true;
      if (w > bestWins || (w === bestWins && pts > bestPoints)) {
        bestWins = w;
        bestPoints = pts;
        sessionLeaderId = p.playerId;
      }
    }
    if (!hasAnySessionScore) {
      sessionLeaderId = null;
    }

    return {
      code: room.code,
      gameId: room.gameId,
      status: room.status,
      sessionLeaderId,
      players: room.players.map((p, pIdx) => {
        const board = p.bingoBoard ?? createEmptyBingoBoard();
        const linesCount =
          room.status === "bingo_playing" || room.status === "bingo_finished"
            ? getCompletedBingoLines(board, calledNumbers).length
            : 0;
        const oppOfP = room.players.find((other) => other.playerId !== p.playerId);
        const pAnalysis = isBattleshipState
          ? analyzeBattleshipBoard(
              p.battleshipFleet,
              oppOfP?.battleshipShots ?? [],
            )
          : null;
        return {
          playerId: p.playerId,
          displayName: p.displayName,
          avatarId: p.avatarId ?? 0,
          avatarColor: p.avatarColor ?? 0,
          sessionWins: p.sessionWins ?? 0,
          sessionPoints: p.sessionPoints ?? 0,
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
          wordBombLives: isWordBombState ? (p.wordBombLives ?? 0) : undefined,
          utttMark: isUtttState ? (pIdx === 0 ? "X" : "O") : undefined,
          battleshipPlacedCount: isBattleshipState
            ? (p.battleshipFleet?.length ?? 0)
            : undefined,
          battleshipRemainingShips:
            isBattleshipState && pAnalysis
              ? Math.max(0, 4 - pAnalysis.sunkShips.length)
              : undefined,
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
      wordbomb: isWordBombState && room.wordbomb
        ? {
            prompt: room.wordbomb.prompt,
            turnEndsAt: room.wordbomb.turnEndsAt,
            serverNow: Date.now(),
            currentTurnPlayerId: currentWordBombPlayer?.playerId ?? null,
            usedWords: room.wordbomb.usedWords,
            lastEvent: room.wordbomb.lastEvent,
            history: room.wordbomb.history,
            winnerIds: room.wordbomb.winnerIds,
          }
        : null,
      uttt: isUtttState && room.uttt
        ? {
            variant: room.uttt.variant ?? "ultimate",
            boards: room.uttt.boards,
            miniWinners: room.uttt.miniWinners,
            activeBoard: room.uttt.activeBoard,
            currentTurnPlayerId: currentUtttPlayer?.playerId ?? null,
            globalWinner: room.uttt.globalWinner,
            lastMove: room.uttt.lastMove,
            winnerIds: room.uttt.winnerIds,
          }
        : null,
      battleship: battleshipSnapshot,
      justchat: justchatSnapshot,
      wordle: wordleSnapshot,
      truthdare: truthdareSnapshot,
      contact: contactSnapshot,
      uno: unoSnapshot,
      chess: chessSnapshot,
      unoBotCount: room.unoBotCount ?? 1,
      tttVariant: room.tttVariant ?? "classic",
      chessTimeControl: room.chessTimeControl ?? "blitz",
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

    const allowsSoloState =
      room.status === "justchat_active" ||
      room.status === "wordle_playing" ||
      room.status === "wordle_finished" ||
      room.status === "truthdare_active" ||
      room.status === "contact_playing" ||
      room.status === "contact_finished";

    if (room.players.length < 2 && room.status !== "lobby" && !allowsSoloState) {
      clearAllRoomTimers(room);
      room.status = "lobby";
      room.bingo = null;
      room.npat = null;
      room.scribble = null;
      room.dots = null;
      room.wordbomb = null;
      room.uttt = null;
      room.battleship = null;
      room.justchat = null;
      room.wordle = null;
      room.truthdare = null;
      room.contact = null;
      room.uno = null;
      room.chess = null;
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
    } else if (room.status === "wordbomb_playing" && room.wordbomb) {
      if (idx < room.wordbomb.currentTurnIndex) {
        room.wordbomb.currentTurnIndex = Math.max(0, room.wordbomb.currentTurnIndex - 1);
      } else if (room.wordbomb.currentTurnIndex >= room.players.length) {
        room.wordbomb.currentTurnIndex = 0;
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

  function processMessage(socket, rawData) {
    let parsedRaw;
    try {
      parsedRaw = JSON.parse(String(rawData));
    } catch {
      console.warn("[kagaz-ws] Malformed JSON payload received");
      sendJson(socket, {
        type: "error",
        code: "INVALID_JSON",
        message: "Malformed message payload.",
      });
      return;
    }

    const parsed = clientMessageSchema.safeParse(parsedRaw);
    if (!parsed.success) {
      console.warn(
        "[kagaz-ws] Invalid discriminator or payload:",
        parsedRaw?.type ?? "unknown",
        parsed.error.issues,
      );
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
        unoBotCount: 1,
        tttVariant: msg.tttVariant === "ultimate" ? "ultimate" : "classic",
        chessTimeControl: "blitz",
        botConfig: null,
        botTimers: new Set(),
        bingo: null,
        npat: null,
        npatTimer: null,
        scribble: null,
        scribbleTimer: null,
        scribbleHintTimers: [],
        dots: null,
        wordbomb: null,
        wordbombTimer: null,
        contact: null,
        contactTimer: null,
        uno: null,
        chess: null,
        chessTimer: null,
        uttt: null,
        battleship: null,
        justchat: null,
        wordle: null,
        truthdare: null,
        players: [
          {
            playerId: msg.playerId,
            displayName: msg.displayName,
            avatarId: msg.avatarId ?? 0,
            avatarColor: msg.avatarColor ?? 0,
            sessionWins: 0,
            sessionPoints: 0,
            isHost: true,
            isBot: false,
            isReady: false,
            bingoBoard: createEmptyBingoBoard(),
            npatScore: 0,
            npatAnswers: createEmptyNpatAnswers(),
            npatTimestamps: createEmptyNpatTimestamps(),
            npatDone: false,
            scribbleScore: 0,
            dotsScore: 0,
            wordBombLives: WORDBOMB_STARTING_LIVES,
            battleshipFleet: [],
            battleshipShots: [],
            joinedAt: now,
            socket,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      rooms.set(code, room);
      socketIndex.set(socket, { code, playerId: msg.playerId });

      // Wordle is pure Solo offline and Truth or Dare is local pass-and-play,
      // so neither one gets a Bot opponent.
      const botlessGames = ["justchat", "guessteacher", "wordle", "truthdare"];
      if (msg.autoBot && !botlessGames.includes(msg.gameId)) {
        const diff = msg.botDifficulty ?? "medium";
        const profile = getBotProfile(diff);
        room.botConfig = {
          enabled: true,
          difficulty: profile.difficulty,
          botPlayerId: "bot_paper_ai",
          name: profile.name,
          isThinking: false,
          reaction: null,
          reactionId: 0,
        };
        syncBotRosterForGame(room);
      }

      if (msg.autoStart && msg.gameId !== "guessteacher") {
        for (const m of room.players) m.isReady = true;
        if (room.gameId === "bingo") {
          resetRoomToBingoSetup(room);
          for (const m of room.players) {
            m.bingoBoard = generateRandomBingoBoardServer();
            m.isReady = true;
          }
          room.status = "bingo_playing";
        } else if (room.gameId === "battleship") {
          resetRoomToBattleshipSetup(room);
          for (const m of room.players) {
            m.battleshipFleet = generateRandomFleet();
            m.isReady = true;
          }
          room.status = "battleship_playing";
        } else if (room.gameId === "npat") {
          resetRoomToNpat(room);
        } else if (room.gameId === "scribble") {
          resetRoomToScribble(room);
        } else if (room.gameId === "dots") {
          resetRoomToDots(room);
        } else if (room.gameId === "wordbomb") {
          resetRoomToWordBomb(room);
        } else if (room.gameId === "uttt") {
          resetRoomToUttt(room);
        } else if (room.gameId === "justchat") {
          resetRoomToJustChat(room);
        } else if (room.gameId === "wordle") {
          resetRoomToWordle(room);
        } else if (room.gameId === "truthdare") {
          resetRoomToTruthDare(room);
        } else if (room.gameId === "contact") {
          resetRoomToContact(room);
        } else if (room.gameId === "uno") {
          resetRoomToUno(room);
        } else if (room.gameId === "chess") {
          resetRoomToChess(room);
        }
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
        return;
      }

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
        if (typeof msg.avatarId === "number") existing.avatarId = msg.avatarId;
        if (typeof msg.avatarColor === "number") {
          existing.avatarColor = msg.avatarColor;
        }
        existing.socket = socket;
        socketIndex.set(socket, { code: target.code, playerId: msg.playerId });
        target.updatedAt = new Date().toISOString();
        broadcastRoom(target);
        return;
      }

      if (
        target.status !== "lobby" &&
        target.status !== "bingo_setup" &&
        target.status !== "justchat_active" &&
        target.status !== "truthdare_active"
      ) {
        sendJson(socket, {
          type: "error",
          code: "MATCH_IN_PROGRESS",
          message: `Room "${msg.code}" already has a match in progress.`,
        });
        return;
      }

      const maxPlayers = MAX_PLAYERS_BY_GAME[target.gameId] ?? 8;
      const humanCount = target.players.filter((p) => !p.isBot).length;
      if (humanCount >= maxPlayers) {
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
        avatarId: msg.avatarId ?? 0,
        avatarColor: msg.avatarColor ?? 0,
        sessionWins: 0,
        sessionPoints: 0,
        isHost: false,
        isBot: false,
        isReady: false,
        bingoBoard: createEmptyBingoBoard(),
        npatScore: 0,
        npatAnswers: createEmptyNpatAnswers(),
        npatTimestamps: createEmptyNpatTimestamps(),
        npatDone: false,
        scribbleScore: 0,
        dotsScore: 0,
        wordBombLives: WORDBOMB_STARTING_LIVES,
        battleshipFleet: [],
        battleshipShots: [],
        joinedAt: now,
        socket,
      });
      if (target.botConfig?.enabled) {
        if (target.players.length > maxPlayers && target.gameId !== "uno") {
          clearBotPlayerMembers(target);
        } else {
          syncBotRosterForGame(target);
        }
      }
      if (
        target.status === "truthdare_active" &&
        target.truthdare &&
        !target.truthdare.participants.some((pt) => pt.id === msg.playerId)
      ) {
        target.truthdare.participants = target.players.map((p) => ({
          id: p.playerId,
          name: p.displayName,
          isBot: Boolean(p.isBot),
          avatarId: p.avatarId ?? 0,
          avatarColor: p.avatarColor ?? 0,
        }));
      }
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

    if (msg.type === "update_profile") {
      if (msg.displayName) player.displayName = msg.displayName;
      if (typeof msg.avatarId === "number") player.avatarId = msg.avatarId;
      if (typeof msg.avatarColor === "number") {
        player.avatarColor = msg.avatarColor;
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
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
          avatarId: 0,
          avatarColor: 0,
          sessionWins: 0,
          sessionPoints: 0,
          isHost: false,
          isBot: true,
          isReady: true,
          bingoBoard: createEmptyBingoBoard(),
          npatScore: 0,
          npatAnswers: createEmptyNpatAnswers(),
          npatTimestamps: createEmptyNpatTimestamps(),
          npatDone: false,
          scribbleScore: 0,
          dotsScore: 0,
          wordBombLives: WORDBOMB_STARTING_LIVES,
          battleshipFleet: [],
          battleshipShots: [],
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
      syncBotRosterForGame(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "set_uno_bot_count") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can change the UNO bot count.",
        });
        return;
      }
      if (room.status !== "lobby") return;
      room.unoBotCount = msg.count;
      if (room.botConfig?.enabled) {
        syncBotRosterForGame(room);
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "set_chess_time_control") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can change the Chess clock preset.",
        });
        return;
      }
      room.chessTimeControl = msg.timeControl;
      if (
        room.gameId === "chess" &&
        (room.status === "chess_playing" || room.status === "chess_finished")
      ) {
        resetRoomToChess(room);
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
        return;
      }
      if (room.status !== "lobby") return;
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

      if (room.status === "battleship_setup") {
        if (!player.isReady && !isValidFleetPlacement(player.battleshipFleet)) {
          sendJson(socket, {
            type: "error",
            code: "INCOMPLETE_FLEET",
            message:
              "Place all 4 ships on your 8x8 sea grid (or click Randomize Fleet) before marking Ready.",
          });
          return;
        }
        player.isReady = !player.isReady;
        room.updatedAt = new Date().toISOString();

        const everyoneReady =
          room.players.length >= 2 &&
          room.players.every(
            (p) => p.isReady && isValidFleetPlacement(p.battleshipFleet),
          );

        if (everyoneReady) {
          clearBotTimers(room);
          room.status = "battleship_playing";
          room.battleship.currentTurnIndex = 0;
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
      const nextMax = MAX_PLAYERS_BY_GAME[msg.gameId] ?? 8;
      const humanCount = room.players.filter((p) => !p.isBot).length;
      if (humanCount > nextMax) {
        sendJson(socket, {
          type: "error",
          code: "TOO_MANY_PLAYERS",
          message: `This game supports up to ${nextMax} human players (${humanCount} currently in room).`,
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
      room.wordbomb = null;
      room.uttt = null;
      room.battleship = null;
      room.justchat = null;
      room.wordle = null;
      room.truthdare = null;
      room.contact = null;
      room.uno = null;
      room.chess = null;
      if (room.botConfig?.enabled) {
        if (humanCount >= nextMax) {
          clearBotPlayerMembers(room);
        } else {
          syncBotRosterForGame(room);
        }
      }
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

      if (room.gameId === "battleship") {
        if (room.players.length < 2) {
          sendJson(socket, {
            type: "error",
            code: "NEED_MORE_PLAYERS",
            message: "At least 2 players or a Bot Opponent are needed.",
          });
          return;
        }
        resetRoomToBattleshipSetup(room);
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        scheduleBotTurnIfNeeded(room);
        return;
      }

      const isSoloBotRoom =
        Boolean(room.botConfig?.enabled) &&
        room.players.filter((p) => !p.isBot).length === 1;

      const isSoloEligible =
        room.gameId === "justchat" ||
        room.gameId === "wordle" ||
        room.gameId === "truthdare" ||
        room.gameId === "contact";

      if (isSoloBotRoom || (isSoloEligible && room.players.length === 1)) {
        player.isReady = true;
      }

      const minRequired = isSoloEligible ? 1 : 2;
      const allReady =
        room.players.length >= minRequired &&
        room.players.every((p) => p.isReady);
      if (!allReady) {
        sendJson(socket, {
          type: "error",
          code: "PLAYERS_NOT_READY",
          message:
            minRequired === 1
              ? "Waiting for all connected players to ready up."
              : "At least 2 players must be ready before launching.",
        });
        return;
      }

      if (room.gameId === "npat") {
        resetRoomToNpat(room);
      } else if (room.gameId === "scribble") {
        resetRoomToScribble(room);
      } else if (room.gameId === "dots") {
        resetRoomToDots(room);
      } else if (room.gameId === "wordbomb") {
        resetRoomToWordBomb(room);
      } else if (room.gameId === "uttt") {
        resetRoomToUttt(room);
      } else if (room.gameId === "justchat") {
        resetRoomToJustChat(room);
      } else if (room.gameId === "wordle") {
        resetRoomToWordle(room);
      } else if (room.gameId === "truthdare") {
        resetRoomToTruthDare(room);
      } else if (room.gameId === "contact") {
        resetRoomToContact(room);
      } else if (room.gameId === "uno") {
        resetRoomToUno(room);
      } else if (room.gameId === "chess") {
        resetRoomToChess(room);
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
      if (msg.timestamps) {
        const cleanTs = (v) =>
          typeof v === "number" && Number.isFinite(v)
            ? Math.max(0, Math.min(120000, Math.round(v)))
            : null;
        player.npatTimestamps = {
          name: cleanTs(msg.timestamps.name),
          place: cleanTs(msg.timestamps.place),
          animal: cleanTs(msg.timestamps.animal),
          thing: cleanTs(msg.timestamps.thing),
        };
      }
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
        const npatPts = {};
        for (const member of room.players) {
          npatPts[member.playerId] = Math.round((member.npatScore ?? 0) / 2);
        }
        recordSessionMatchResult(room, room.npat.winnerIds, npatPts);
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
          member.npatTimestamps = createEmptyNpatTimestamps();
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

    if (msg.type === "wordbomb_submit") {
      if (room.status !== "wordbomb_playing" || !room.wordbomb) return;
      const turnPlayer =
        room.players[room.wordbomb.currentTurnIndex % room.players.length];
      if (!turnPlayer || turnPlayer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: `Wait for ${turnPlayer?.displayName ?? "the active player"} to type a word.`,
        });
        return;
      }
      const check = validateWordBombSubmission(
        msg.word,
        room.wordbomb.prompt,
        room.wordbomb.usedWords,
      );
      if (!check.ok) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_WORDBOMB_WORD",
          message: check.reason,
        });
        return;
      }
      executeWordBombSubmit(room, player, check.word);
      return;
    }

    if (msg.type === "wordbomb_play_again") {
      if (room.gameId !== "wordbomb") return;
      resetRoomToWordBomb(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "uttt_play_move") {
      if (room.status !== "uttt_playing" || !room.uttt) return;
      const turnPlayer =
        room.players[room.uttt.currentTurnIndex % room.players.length];
      if (!turnPlayer || turnPlayer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: `Wait for ${turnPlayer?.displayName ?? "the active player"} to play.`,
        });
        return;
      }
      const legal = getLegalUtttMoves(
        room.uttt.boards,
        room.uttt.miniWinners,
        room.uttt.activeBoard,
      ).some(
        (m) => m.boardIdx === msg.boardIdx && m.cellIdx === msg.cellIdx,
      );
      if (!legal) {
        sendJson(socket, {
          type: "error",
          code: "ILLEGAL_UTTT_MOVE",
          message: "Play inside the highlighted active mini-board.",
        });
        return;
      }
      executeUtttMove(room, player, msg.boardIdx, msg.cellIdx);
      return;
    }

    if (msg.type === "uttt_play_again") {
      if (room.gameId !== "uttt") return;
      resetRoomToUttt(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "set_ttt_variant") {
      if (room.gameId !== "uttt") return;
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the host can switch Tic-Tac-Toe modes.",
        });
        return;
      }
      room.tttVariant = msg.variant;
      resetRoomToUttt(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "battleship_set_fleet") {
      if (room.status !== "battleship_setup") return;
      if (player.isReady) {
        sendJson(socket, {
          type: "error",
          code: "PLAYER_LOCKED",
          message: "Unready first if you want to reposition your fleet.",
        });
        return;
      }
      if (!isValidFleetPlacement(msg.ships)) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_FLEET",
          message: "Ships must fit cleanly without overlapping inside the 8x8 grid.",
        });
        return;
      }
      player.battleshipFleet = msg.ships;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "battleship_fire") {
      if (room.status !== "battleship_playing" || !room.battleship) return;
      const turnPlayer =
        room.players[room.battleship.currentTurnIndex % room.players.length];
      if (!turnPlayer || turnPlayer.playerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "NOT_YOUR_TURN",
          message: `Wait for ${turnPlayer?.displayName ?? "the opponent"} to fire.`,
        });
        return;
      }
      if (player.battleshipShots.includes(msg.cellIdx)) {
        sendJson(socket, {
          type: "error",
          code: "ALREADY_FIRED",
          message: "You already fired at that coordinate.",
        });
        return;
      }
      executeBattleshipFire(room, player, msg.cellIdx);
      return;
    }

    if (msg.type === "battleship_play_again") {
      if (room.gameId !== "battleship") return;
      resetRoomToBattleshipSetup(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "justchat_send") {
      if (room.status !== "justchat_active" || !room.justchat) return;
      const clean = msg.text.trim();
      if (!clean) return;
      delete room.justchat.typingById[player.playerId];
      room.justchat.messages.push({
        id: `jc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        playerId: player.playerId,
        displayName: player.displayName,
        avatarId: player.avatarId ?? 0,
        avatarColor: player.avatarColor ?? 0,
        text: clean,
        reactions: {},
        timestamp: new Date().toISOString(),
      });
      if (room.justchat.messages.length > 150) {
        room.justchat.messages = room.justchat.messages.slice(-150);
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "justchat_react") {
      if (room.status !== "justchat_active" || !room.justchat) return;
      const targetMsg = room.justchat.messages.find((m) => m.id === msg.messageId);
      if (!targetMsg) return;
      const list = targetMsg.reactions[msg.emoji] ?? [];
      if (list.includes(player.playerId)) {
        targetMsg.reactions[msg.emoji] = list.filter((id) => id !== player.playerId);
        if (targetMsg.reactions[msg.emoji].length === 0) {
          delete targetMsg.reactions[msg.emoji];
        }
      } else {
        targetMsg.reactions[msg.emoji] = [...list, player.playerId];
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "justchat_typing") {
      if (room.status !== "justchat_active" || !room.justchat) return;
      if (msg.isTyping) {
        room.justchat.typingById[player.playerId] = Date.now();
      } else {
        delete room.justchat.typingById[player.playerId];
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === "wordle_guess") {
      if (room.status !== "wordle_playing" || !room.wordle) return;
      const guessUpper = msg.word.trim().toUpperCase();
      if (!isValidWordleGuess(guessUpper)) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_WORDLE_WORD",
          message: `"${guessUpper}" is not in the everyday 5-letter dictionary.`,
        });
        return;
      }
      executeWordleGuess(room, player, guessUpper);
      return;
    }

    if (msg.type === "wordle_hint") {
      if (room.status !== "wordle_playing" || !room.wordle) return;
      const prog = room.wordle.progressById[player.playerId];
      if (!prog || prog.finished || prog.hintReveal) return;
      const secret = room.wordle.secretWord;
      const solvedIndices = new Set();
      for (const row of prog.rows) {
        for (let i = 0; i < 5; i++) {
          if (row.eval[i] === "correct") solvedIndices.add(i);
        }
      }
      const candidates = [0, 1, 2, 3, 4].filter((i) => !solvedIndices.has(i));
      const pickIdx =
        candidates.length > 0
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : 0;
      prog.hintReveal = { index: pickIdx, letter: secret[pickIdx] };
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "wordle_play_again") {
      if (room.gameId !== "wordle") return;
      resetRoomToWordle(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "truthdare_set_vibe") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      room.truthdare.vibe = msg.vibe;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "truthdare_set_participants") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      room.truthdare.participants = msg.names.map((name, idx) => ({
        id: `local_${idx}_${name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
        name,
        isBot: false,
        avatarId: idx % 8,
        avatarColor: idx % 5,
      }));
      room.truthdare.selectedParticipantId = null;
      room.truthdare.currentCard = null;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "truthdare_spin") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      const count = Math.max(1, room.truthdare.participants.length);
      const pickedIdx = Math.floor(Math.random() * count);
      const sliceDeg = 360 / count;
      const targetSliceCenter = pickedIdx * sliceDeg + sliceDeg / 2;
      const currentMod = ((room.truthdare.spinAngleDeg % 360) + 360) % 360;
      const deltaToCenter = ((targetSliceCenter - currentMod) + 360) % 360;
      const spins = 360 * (3 + Math.floor(Math.random() * 2));
      const jitter = (Math.random() - 0.5) * Math.min(24, sliceDeg * 0.45);
      room.truthdare.spinAngleDeg =
        room.truthdare.spinAngleDeg + spins + deltaToCenter + jitter;
      room.truthdare.spinNonce += 1;
      room.truthdare.selectedParticipantId =
        room.truthdare.participants[pickedIdx]?.id ?? null;
      room.truthdare.currentCard = null;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "truthdare_pick_card") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      const card = pickTruthOrDarePrompt({
        vibe: room.truthdare.vibe,
        kind: msg.kind,
        usedPrompts: room.truthdare.usedPrompts,
        customQueue: room.truthdare.customQueue,
      });
      if (!card.isCustom) {
        room.truthdare.usedPrompts.push(card.text);
      }
      room.truthdare.currentCard = {
        kind: msg.kind,
        text: card.text,
        authorName: card.authorName,
        isCustom: card.isCustom,
      };
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "truthdare_add_custom") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      room.truthdare.customQueue.push({
        kind: msg.kind,
        text: msg.text.trim(),
        authorName: player.displayName,
      });
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "truthdare_next_turn") {
      if (room.status !== "truthdare_active" || !room.truthdare) return;
      room.truthdare.selectedParticipantId = null;
      room.truthdare.currentCard = null;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "contact_set_word") {
      if (room.status !== "contact_playing" || !room.contact) return;
      const ct = room.contact;
      if (
        ct.subPhase !== "wordmaster_setup" ||
        ct.wordmasterPlayerId !== player.playerId
      ) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_ACTION",
          message: "Only the Wordmaster can set the secret word during setup.",
        });
        return;
      }
      const nextSecret = msg.random
        ? pickRandomContactSecret()
        : normalizeContactWord(msg.word ?? "");
      if (!nextSecret || nextSecret.length < 4 || nextSecret.length > 14) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_WORD",
          message: "Enter a secret word with 4 to 14 letters (A to Z only).",
        });
        return;
      }
      ct.secretWord = nextSecret;
      ct.revealedCount = 1;
      ct.subPhase = "guessing";
      ct.lastOutcome = {
        id: `ct_start_${Date.now()}`,
        kind: "system",
        title: `Prefix Starts With "${nextSecret[0]}"`,
        detail: `${nextSecret.length} letters total. Submit clues for words starting with "${nextSecret[0]}"!`,
      };
      ct.logs = [ct.lastOutcome, ...ct.logs].slice(0, 12);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "contact_submit_clue") {
      if (room.status !== "contact_playing" || !room.contact) return;
      const ct = room.contact;
      if (ct.subPhase !== "guessing" || ct.activeClue) {
        sendJson(socket, {
          type: "error",
          code: "CLUE_ALREADY_ACTIVE",
          message: "Wait until the current clue resolves before posting another.",
        });
        return;
      }
      if (ct.wordmasterPlayerId === player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_ACTION",
          message: "The Wordmaster defends against clues instead of submitting them.",
        });
        return;
      }
      const prefix = ct.secretWord.slice(0, ct.revealedCount);
      const targetWord = normalizeContactWord(msg.targetWord ?? "");
      const clueText = msg.clueText.trim();
      if (!targetWord || !targetWord.startsWith(prefix)) {
        sendJson(socket, {
          type: "error",
          code: "PREFIX_MISMATCH",
          message: `Your secret clue word must start with "${prefix}".`,
        });
        return;
      }
      if (!clueText || clueText.length < 3) {
        sendJson(socket, {
          type: "error",
          code: "EMPTY_CLUE",
          message: "Write a clear clue describing your word.",
        });
        return;
      }
      ct.activeClue = {
        id: `clue_${Date.now()}`,
        clueText,
        targetWord,
        creatorPlayerId: player.playerId,
        creatorName: player.displayName,
        responderPlayerId: null,
        responderName: null,
        responderGuess: null,
      };
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "contact_trigger") {
      if (room.status !== "contact_playing" || !room.contact) return;
      const ct = room.contact;
      if (ct.subPhase !== "guessing" || !ct.activeClue) return;
      if (ct.wordmasterPlayerId === player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_ACTION",
          message: "Wordmaster cannot trigger Contact! Try blocking it.",
        });
        return;
      }
      const prefix = ct.secretWord.slice(0, ct.revealedCount);
      const cleanGuess = normalizeContactWord(msg.guessWord ?? "");
      if (!cleanGuess || !cleanGuess.startsWith(prefix)) {
        sendJson(socket, {
          type: "error",
          code: "PREFIX_MISMATCH",
          message: `Your Contact guess must start with "${prefix}".`,
        });
        return;
      }
      executeContactTrigger(room, player.playerId, player.displayName, cleanGuess);
      return;
    }

    if (msg.type === "contact_wordmaster_guess") {
      if (room.status !== "contact_playing" || !room.contact) return;
      const ct = room.contact;
      if (ct.wordmasterPlayerId !== player.playerId) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_ACTION",
          message: "Only the Wordmaster can block active clues.",
        });
        return;
      }
      if (!ct.activeClue) return;
      const res = executeContactWordmasterGuess(room, msg.guessWord);
      if (!res.hit) {
        sendJson(socket, {
          type: "error",
          code: "CONTACT_MISS",
          message: "Not the clue word! Keep trying before the countdown ends.",
        });
      }
      return;
    }

    if (msg.type === "contact_crack_secret") {
      if (room.status !== "contact_playing" || !room.contact) return;
      const ct = room.contact;
      if (
        ct.subPhase === "wordmaster_setup" ||
        ct.wordmasterPlayerId === player.playerId
      ) {
        return;
      }
      const attempt = normalizeContactWord(msg.guessWord ?? "");
      if (!attempt) return;
      if (attempt === ct.secretWord) {
        finishContactMatch(room, "guessers", {
          id: `ct_crack_${Date.now()}`,
          kind: "crack",
          title: `${player.displayName} Cracked "${ct.secretWord}"!`,
          detail: "Direct secret word solve wins the round for the Guessers!",
        });
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        return;
      }
      ct.roundsUsed += 1;
      const missItem = {
        id: `ct_miss_${Date.now()}`,
        kind: "mismatch",
        title: `Not "${attempt}"!`,
        detail: `${player.displayName} took a direct shot and missed (${ct.roundsUsed}/${ct.maxRounds} rounds used).`,
      };
      ct.lastOutcome = missItem;
      ct.logs = [missItem, ...ct.logs].slice(0, 12);
      if (ct.roundsUsed >= ct.maxRounds) {
        finishContactMatch(room, "wordmaster", {
          id: `ct_wm_${Date.now()}`,
          kind: "blocked",
          title: "Out of Rounds!",
          detail: `Wordmaster wins with secret word "${ct.secretWord}".`,
        });
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "contact_surrender") {
      if (room.status !== "contact_playing" || !room.contact) return;
      finishContactMatch(room, "wordmaster", {
        id: `ct_surr_${Date.now()}`,
        kind: "blocked",
        title: "Guessers Surrendered!",
        detail: `${player.displayName} called it. The secret word was "${room.contact.secretWord}".`,
      });
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "contact_play_again") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can start another Contact round.",
        });
        return;
      }
      resetRoomToContact(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "uno_play_card") {
      const ok = executeUnoPlayCard(
        room,
        player,
        msg.cardId,
        msg.chosenColor ?? null,
      );
      if (!ok) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_UNO_MOVE",
          message: "That card cannot be played right now.",
        });
      }
      return;
    }

    if (msg.type === "uno_draw_card") {
      const ok = executeUnoDrawCard(room, player);
      if (!ok) {
        sendJson(socket, {
          type: "error",
          code: "INVALID_UNO_MOVE",
          message: "Wait for your turn to draw a card.",
        });
      }
      return;
    }

    if (msg.type === "uno_call_uno") {
      if (room.status !== "uno_playing" || !room.uno) return;
      const hand = room.uno.hands[player.playerId] ?? [];
      if (hand.length <= 2) {
        room.uno.calledUnoById[player.playerId] = true;
        if (room.uno.pendingUnoPlayerId === player.playerId) {
          room.uno.pendingUnoPlayerId = null;
        }
        room.uno.lastEvent = `${player.displayName} shouted UNO!`;
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === "uno_catch") {
      executeUnoCatch(room, player, msg.targetPlayerId);
      return;
    }

    if (msg.type === "uno_play_again") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can start another UNO match.",
        });
        return;
      }
      resetRoomToUno(room);
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      scheduleBotTurnIfNeeded(room);
      return;
    }

    if (msg.type === "chess_move") {
      const res = executeChessMove(room, player, {
        from: msg.from,
        to: msg.to,
        promotion: msg.promotion ?? "q",
      });
      if (!res.ok && res.error) {
        sendJson(socket, {
          type: "error",
          code: "ILLEGAL_CHESS_MOVE",
          message: res.error,
        });
      }
      return;
    }

    if (msg.type === "chess_offer_draw") {
      if (room.status !== "chess_playing" || !room.chess) return;
      const ch = room.chess;
      if (
        player.playerId !== ch.whitePlayerId &&
        player.playerId !== ch.blackPlayerId
      ) {
        return;
      }
      const otherId =
        player.playerId === ch.whitePlayerId ? ch.blackPlayerId : ch.whitePlayerId;
      const otherMember = room.players.find((p) => p.playerId === otherId);
      if (otherMember?.isBot) {
        const chess = createChessInstance(ch.fen);
        if (ch.moves.length >= 20 && !chess.inCheck()) {
          finishChessMatch(
            room,
            [ch.whitePlayerId, ch.blackPlayerId],
            "Agreed draw against Bot",
          );
          return;
        }
        setBotReaction(room, "blocked");
        room.updatedAt = new Date().toISOString();
        broadcastRoom(room);
        return;
      }
      ch.drawOfferedBy = player.playerId;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "chess_respond_draw") {
      if (room.status !== "chess_playing" || !room.chess) return;
      const ch = room.chess;
      if (!ch.drawOfferedBy || ch.drawOfferedBy === player.playerId) return;
      if (msg.accept) {
        finishChessMatch(
          room,
          [ch.whitePlayerId, ch.blackPlayerId],
          "Draw agreed by players",
        );
        return;
      }
      ch.drawOfferedBy = null;
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    if (msg.type === "chess_resign") {
      if (room.status !== "chess_playing" || !room.chess) return;
      const ch = room.chess;
      if (
        player.playerId !== ch.whitePlayerId &&
        player.playerId !== ch.blackPlayerId
      ) {
        return;
      }
      const winnerId =
        player.playerId === ch.whitePlayerId ? ch.blackPlayerId : ch.whitePlayerId;
      const resignColor =
        player.playerId === ch.whitePlayerId ? "White" : "Black";
      finishChessMatch(room, [winnerId], `${resignColor} resigned`);
      return;
    }

    if (msg.type === "chess_play_again") {
      if (!player.isHost) {
        sendJson(socket, {
          type: "error",
          code: "HOST_ONLY",
          message: "Only the room host can start another Chess match.",
        });
        return;
      }
      resetRoomToChess(room);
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
      room.wordbomb = null;
      room.uttt = null;
      room.battleship = null;
      room.justchat = null;
      room.wordle = null;
      room.truthdare = null;
      room.contact = null;
      room.uno = null;
      room.chess = null;
      for (const member of room.players) {
        resetPlayerMatchFields(member);
      }
      if (room.botConfig) {
        room.botConfig.reaction = null;
      }
      room.updatedAt = new Date().toISOString();
      broadcastRoom(room);
      return;
    }

    console.warn("[kagaz-ws] Unhandled message type:", msg.type);
    sendJson(socket, {
      type: "error",
      code: "UNKNOWN_EVENT",
      message: `Unsupported action type: ${msg.type}`,
    });
  }

  function handleMessage(socket, rawData) {
    try {
      processMessage(socket, rawData);
    } catch (err) {
      console.error("[kagaz-ws] Handler exception (connection kept alive):", err);
      sendJson(socket, {
        type: "error",
        code: "INTERNAL_ERROR",
        message: "Failed to process game action. Please try again.",
      });
    }
  }

  return {
    handleMessage,
    detachSocket,
    getRoomCount: () => rooms.size,
  };
}
