import { z } from "zod";

export const GAME_IDS = ["bingo", "npat", "scribble", "dots"] as const;

export type GameId = (typeof GAME_IDS)[number];

export const gameIdSchema = z.enum(GAME_IDS);

export type BotDifficulty = "beginner" | "medium" | "pro";

export const botDifficultySchema = z.enum(["beginner", "medium", "pro"]);

export type RoomStatus =
  | "lobby"
  | "staging"
  | "bingo_setup"
  | "bingo_playing"
  | "bingo_finished"
  | "npat_letter"
  | "npat_writing"
  | "npat_scoring"
  | "npat_finished"
  | "scribble_choosing"
  | "scribble_drawing"
  | "scribble_turn_end"
  | "scribble_finished"
  | "dots_playing"
  | "dots_finished";

export type NpatCategory = "name" | "place" | "animal" | "thing";

export interface NpatAnswers {
  name: string;
  place: string;
  animal: string;
  thing: string;
}

export interface NpatApprovals {
  name: boolean;
  place: boolean;
  animal: boolean;
  thing: boolean;
}

export interface NpatCellPoints {
  name: number;
  place: number;
  animal: number;
  thing: number;
}

export interface NpatRoundEntry {
  playerId: string;
  displayName: string;
  answers: NpatAnswers;
  approvals: NpatApprovals;
  points: NpatCellPoints;
  roundTotal: number;
}

export interface NpatStateSnapshot {
  round: number;
  maxRounds: number;
  stopperPlayerId: string;
  currentLetter: string | null;
  usedLetters: string[];
  writingEndsAt: number | null;
  graceTriggeredBy: string | null;
  serverNow: number;
  myAnswers: NpatAnswers;
  myDone: boolean;
  scoringEntries: NpatRoundEntry[];
  winnerIds: string[];
}

export interface BotStateSnapshot {
  enabled: boolean;
  difficulty: BotDifficulty;
  botPlayerId: string;
  name: string;
  isThinking: boolean;
  reaction: string | null;
  reactionId: number;
}

export interface DotsStateSnapshot {
  gridSize: number;
  drawnEdges: string[];
  lastEdge: string | null;
  boxOwners: (string | null)[];
  currentTurnPlayerId: string | null;
  winnerIds: string[];
}

export interface RoomPlayer {
  playerId: string;
  displayName: string;
  isHost: boolean;
  isBot?: boolean;
  isReady: boolean;
  joinedAt: string;
  bingoPlacedCount?: number;
  bingoLinesCount?: number;
  isBingoWinner?: boolean;
  npatScore?: number;
  npatDone?: boolean;
  scribbleScore?: number;
  scribbleHasGuessed?: boolean;
  dotsScore?: number;
}

export interface ScribbleStrokeSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  size: number;
  isEraser: boolean;
}

export interface ScribbleChatMessage {
  id: string;
  kind: "chat" | "correct_guess" | "system";
  playerId: string | null;
  displayName: string;
  text: string;
  pointsAwarded?: number;
  timestamp: string;
}

export interface ScribbleStateSnapshot {
  round: number;
  maxRounds: number;
  turnNumber: number;
  totalTurns: number;
  drawerPlayerId: string;
  wordChoices: string[] | null;
  secretWord: string | null;
  maskedWord: string | null;
  wordLength: number;
  drawingEndsAt: number | null;
  turnEndEndsAt: number | null;
  serverNow: number;
  guessedPlayerIds: string[];
  strokes: ScribbleStrokeSegment[];
  messages: ScribbleChatMessage[];
  turnPointsByPlayer: Record<string, number>;
  winnerIds: string[];
}

export interface BingoLastCall {
  number: number;
  byPlayerId: string;
  byDisplayName: string;
}

export interface BingoStateSnapshot {
  myBoard: (number | null)[];
  calledNumbers: number[];
  lastCalled: BingoLastCall | null;
  currentTurnPlayerId: string | null;
  winnerIds: string[];
}

export interface RoomSnapshot {
  code: string;
  gameId: GameId;
  status: RoomStatus;
  players: RoomPlayer[];
  bot: BotStateSnapshot | null;
  bingo: BingoStateSnapshot | null;
  npat: NpatStateSnapshot | null;
  scribble: ScribbleStateSnapshot | null;
  dots: DotsStateSnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export type ServerWsMessage =
  | { type: "room_state"; room: RoomSnapshot }
  | { type: "scribble_stroke"; stroke: ScribbleStrokeSegment }
  | { type: "scribble_clear" }
  | { type: "left_room"; code: string }
  | { type: "error"; code: string; message: string }
  | { type: "pong" };

export const clientWsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1).max(24),
    gameId: gameIdSchema,
  }),
  z.object({
    type: z.literal("join_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1).max(24),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}$/),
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
    gameId: gameIdSchema,
  }),
  z.object({
    type: z.literal("start_match"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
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
    type: z.literal("set_bot_opponent"),
    playerId: z.string().min(4).max(64),
    code: z.string().trim().toUpperCase(),
    enabled: z.boolean(),
    difficulty: botDifficultySchema.optional(),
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

export type ClientWsMessage = z.infer<typeof clientWsMessageSchema>;
