import { z } from "zod";
import { GAME_IDS } from "@/lib/game-ids.mjs";

export { GAME_IDS };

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
  | "dots_finished"
  | "wordbomb_playing"
  | "wordbomb_finished"
  | "uttt_playing"
  | "uttt_finished"
  | "battleship_setup"
  | "battleship_playing"
  | "battleship_finished"
  | "justchat_active"
  | "wordle_playing"
  | "wordle_finished"
  | "truthdare_active"
  | "contact_playing"
  | "contact_finished"
  | "uno_playing"
  | "uno_finished"
  | "chess_playing"
  | "chess_finished";

export type NpatCategory = "name" | "place" | "animal" | "thing";

export interface NpatAnswers {
  name: string;
  place: string;
  animal: string;
  thing: string;
}

export interface NpatTimestamps {
  name: number | null;
  place: number | null;
  animal: number | null;
  thing: number | null;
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

export type NpatClashTag = "unique" | "faster" | "too_slow" | "invalid";

export interface NpatClashStatus {
  name: NpatClashTag;
  place: NpatClashTag;
  animal: NpatClashTag;
  thing: NpatClashTag;
}

export interface NpatRoundEntry {
  playerId: string;
  displayName: string;
  avatarId?: number;
  avatarColor?: number;
  isBot?: boolean;
  answers: NpatAnswers;
  timestamps: NpatTimestamps;
  approvals: NpatApprovals;
  points: NpatCellPoints;
  clashStatus: NpatClashStatus;
  roundTotal: number;
}

export interface NpatStateSnapshot {
  round: number;
  maxRounds: number;
  stopperPlayerId: string;
  currentLetter: string | null;
  usedLetters: string[];
  writingStartedAt: number | null;
  writingEndsAt: number | null;
  graceTriggeredBy: string | null;
  serverNow: number;
  myAnswers: NpatAnswers;
  myTimestamps: NpatTimestamps;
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

export interface WordBombHistoryItem {
  id: string;
  playerId: string;
  displayName: string;
  word: string | null;
  prompt: string;
  exploded: boolean;
}

export interface WordBombStateSnapshot {
  prompt: string;
  turnEndsAt: number | null;
  serverNow: number;
  currentTurnPlayerId: string | null;
  usedWords: string[];
  lastEvent: WordBombHistoryItem | null;
  history: WordBombHistoryItem[];
  winnerIds: string[];
}

export type UtttMark = "X" | "O";
export type TttVariant = "classic" | "ultimate";

export interface UtttStateSnapshot {
  variant: TttVariant;
  boards: (UtttMark | null)[][];
  miniWinners: (UtttMark | "D" | null)[];
  activeBoard: number | null;
  currentTurnPlayerId: string | null;
  globalWinner: UtttMark | "D" | null;
  lastMove: { boardIdx: number; cellIdx: number; mark: UtttMark } | null;
  winnerIds: string[];
}

export interface BattleshipShipPlacement {
  id: "cruiser" | "submarine" | "destroyer" | "patrol";
  name: string;
  length: number;
  cells: number[];
}

export interface BattleshipStateSnapshot {
  gridSize: number;
  myFleet: BattleshipShipPlacement[];
  myShots: number[];
  myHitsOnEnemy: number[];
  myMissesOnEnemy: number[];
  enemySunkShips: BattleshipShipPlacement[];
  enemyShotsOnMe: number[];
  mySunkShips: BattleshipShipPlacement[];
  opponentPlayerId: string | null;
  opponentDisplayName: string | null;
  currentTurnPlayerId: string | null;
  lastShot: {
    cellIdx: number;
    coord: string;
    byPlayerId: string;
    byDisplayName: string;
    hit: boolean;
    sunkShipName: string | null;
  } | null;
  winnerIds: string[];
}

export interface JustChatMessage {
  id: string;
  playerId: string;
  displayName: string;
  avatarId: number;
  avatarColor: number;
  text: string;
  reactions: Record<string, string[]>;
  timestamp: string;
}

export interface JustChatStateSnapshot {
  messages: JustChatMessage[];
  typingNames: string[];
}

export type WordleEval = "correct" | "present" | "absent";

export interface WordleRowEntry {
  word: string;
  eval: WordleEval[];
}

export interface WordleOpponentProgress {
  playerId: string;
  displayName: string;
  avatarId: number;
  avatarColor: number;
  isBot: boolean;
  solved: boolean;
  finished: boolean;
  rowEvals: WordleEval[][];
}

export interface WordleStateSnapshot {
  myRows: WordleRowEntry[];
  mySolved: boolean;
  myFinished: boolean;
  hintUsed: boolean;
  hintReveal: { index: number; letter: string } | null;
  revealedSecret: string | null;
  opponents: WordleOpponentProgress[];
  winnerIds: string[];
}

export type TruthDareVibe = "chill" | "chaotic";

export interface TruthDareParticipant {
  id: string;
  name: string;
  isBot?: boolean;
  avatarId?: number;
  avatarColor?: number;
}

export interface TruthDareCard {
  kind: "truth" | "dare";
  text: string;
  authorName: string | null;
  isCustom: boolean;
}

export interface TruthDareStateSnapshot {
  vibe: TruthDareVibe;
  participants: TruthDareParticipant[];
  selectedParticipantId: string | null;
  spinAngleDeg: number;
  spinNonce: number;
  currentCard: TruthDareCard | null;
  customQueueCount: number;
}

export type ContactSubPhase = "wordmaster_setup" | "guessing" | "countdown";

export interface ContactLogItem {
  id: string;
  kind: "blocked" | "contact" | "mismatch" | "crack" | "system";
  title: string;
  detail: string;
}

export interface ContactStateSnapshot {
  subPhase: ContactSubPhase;
  wordmasterPlayerId: string;
  revealedPrefix: string;
  secretLength: number;
  revealedSecret: string | null;
  roundsUsed: number;
  maxRounds: number;
  activeClue: {
    id: string;
    creatorPlayerId: string;
    creatorName: string;
    clueText: string;
    responderPlayerId: string | null;
    responderName: string | null;
  } | null;
  countdownEndsAt: number | null;
  serverNow: number;
  lastOutcome: ContactLogItem | null;
  logs: ContactLogItem[];
  winnerSide: "guessers" | "wordmaster" | null;
  winnerIds: string[];
}

export type UnoColor = "red" | "blue" | "green" | "yellow";
export type UnoCardColor = UnoColor | "wild";
export type UnoCardValue =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4";

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoCardValue;
}

export interface UnoPlayerSummary {
  playerId: string;
  displayName: string;
  avatarId: number;
  avatarColor: number;
  isBot: boolean;
  cardCount: number;
  calledUno: boolean;
}

export interface UnoStateSnapshot {
  myHand: UnoCard[];
  topCard: UnoCard;
  activeColor: UnoColor;
  direction: 1 | -1;
  currentTurnPlayerId: string | null;
  drawPileCount: number;
  players: UnoPlayerSummary[];
  pendingUnoPlayerId: string | null;
  lastEvent: string | null;
  winnerIds: string[];
}

export type ChessTimeControl = "bullet" | "blitz" | "rapid" | "untimed";

export interface ChessMoveRecord {
  moveNumber: number;
  san: string;
  from: string;
  to: string;
  color: "w" | "b";
}

export interface ChessCapturedSummary {
  byWhite: ("p" | "n" | "b" | "r" | "q")[];
  byBlack: ("p" | "n" | "b" | "r" | "q")[];
  whiteAdvantage: number;
}

export interface ChessStateSnapshot {
  fen: string;
  turn: "w" | "b";
  whitePlayerId: string;
  blackPlayerId: string;
  timeControl: ChessTimeControl;
  whiteMs: number;
  blackMs: number;
  incrementMs: number;
  lastTickAt: number | null;
  serverNow: number;
  inCheck: boolean;
  lastMove: { from: string; to: string } | null;
  moves: ChessMoveRecord[];
  captured: ChessCapturedSummary;
  drawOfferedBy: string | null;
  endReason: string | null;
  winnerIds: string[];
}

export interface RoomPlayer {
  playerId: string;
  displayName: string;
  avatarId?: number;
  avatarColor?: number;
  sessionWins?: number;
  sessionPoints?: number;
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
  wordBombLives?: number;
  utttMark?: UtttMark;
  battleshipPlacedCount?: number;
  battleshipRemainingShips?: number;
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
  sessionLeaderId: string | null;
  players: RoomPlayer[];
  bot: BotStateSnapshot | null;
  bingo: BingoStateSnapshot | null;
  npat: NpatStateSnapshot | null;
  scribble: ScribbleStateSnapshot | null;
  dots: DotsStateSnapshot | null;
  wordbomb: WordBombStateSnapshot | null;
  uttt: UtttStateSnapshot | null;
  battleship: BattleshipStateSnapshot | null;
  justchat: JustChatStateSnapshot | null;
  wordle: WordleStateSnapshot | null;
  truthdare: TruthDareStateSnapshot | null;
  contact: ContactStateSnapshot | null;
  uno: UnoStateSnapshot | null;
  chess: ChessStateSnapshot | null;
  unoBotCount?: number;
  tttVariant?: TttVariant;
  chessTimeControl?: ChessTimeControl;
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

const npatTimestampsSchema = z.object({
  name: z.number().min(0).max(120000).nullable(),
  place: z.number().min(0).max(120000).nullable(),
  animal: z.number().min(0).max(120000).nullable(),
  thing: z.number().min(0).max(120000).nullable(),
});

export const clientWsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("create_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1).max(24),
    avatarId: z.number().int().min(0).max(7).optional(),
    avatarColor: z.number().int().min(0).max(4).optional(),
    gameId: gameIdSchema,
    autoBot: z.boolean().optional(),
    botDifficulty: botDifficultySchema.optional(),
    autoStart: z.boolean().optional(),
    tttVariant: z.enum(["classic", "ultimate"]).optional(),
  }),
  z.object({
    type: z.literal("join_room"),
    playerId: z.string().min(4).max(64),
    displayName: z.string().trim().min(1).max(24),
    avatarId: z.number().int().min(0).max(7).optional(),
    avatarColor: z.number().int().min(0).max(4).optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}$/),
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
    timestamps: npatTimestampsSchema.optional(),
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

export type ClientWsMessage = z.infer<typeof clientWsMessageSchema>;
