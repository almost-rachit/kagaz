"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import { GameArenaShell } from "@/components/GameArenaShell";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BotFaceIcon,
  CheckDoodleIcon,
  PencilDoodleIcon,
  PlayerAvatarBadge,
  ScribblePencilIllustration,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot, ScribbleStrokeSegment } from "@/types/kagaz";

export const SCRIBBLE_CANVAS_WIDTH = 720;
export const SCRIBBLE_CANVAS_HEIGHT = 450;
const PAPER_BG = "#FFFFFF";

const COLOR_SWATCHES = [
  { hex: "#1E1E24", label: "Ink Black" },
  { hex: "#FF6B6B", label: "Coral" },
  { hex: "#06D6A0", label: "Teal" },
  { hex: "#118AB2", label: "Cobalt" },
  { hex: "#FFD166", label: "Yellow" },
  { hex: "#7C3AED", label: "Plum" },
  { hex: "#F97316", label: "Orange" },
  { hex: "#16A34A", label: "Green" },
] as const;

const BRUSH_SIZES = [
  { size: 4, label: "Fine" },
  { size: 8, label: "Medium" },
  { size: 15, label: "Bold" },
  { size: 24, label: "Marker" },
] as const;

interface ScribbleGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  subscribeCanvas: (
    onStroke: (stroke: ScribbleStrokeSegment) => void,
    onClear: () => void,
  ) => () => void;
  onPickWord: (word: string) => void;
  onSendStroke: (stroke: ScribbleStrokeSegment) => void;
  onClearCanvas: () => void;
  onSendChat: (text: string) => void;
  onNextTurn: () => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

function paintPaperBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(0, 0, SCRIBBLE_CANVAS_WIDTH, SCRIBBLE_CANVAS_HEIGHT);
}

function drawStrokeSegment(
  ctx: CanvasRenderingContext2D,
  stroke: ScribbleStrokeSegment,
) {
  ctx.save();
  ctx.beginPath();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke.isEraser ? PAPER_BG : stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.moveTo(stroke.x0, stroke.y0);
  if (stroke.x0 === stroke.x1 && stroke.y0 === stroke.y1) {
    ctx.lineTo(stroke.x1 + 0.01, stroke.y1 + 0.01);
  } else {
    ctx.lineTo(stroke.x1, stroke.y1);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Interactive Scribble (Sketch & Guess) Arena in Neo-Brutalist tabletop style:
 * - Real-time synced 720x450 HTML5 canvas with color swatches, brush sizes, eraser & clear
 * - 3-word drawer picker, blank underscore mask (_ _ _ _), 60s countdown
 * - Live side-chat detecting exact guesses, awarding speed points, hiding secret words
 * - Rotating turns until every player draws twice
 */
export function ScribbleGameArena({
  room,
  playerId,
  subscribeCanvas,
  onPickWord,
  onSendStroke,
  onClearCanvas,
  onSendChat,
  onNextTurn,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}: ScribbleGameArenaProps) {
  const scribble = room.scribble;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isChoosing = room.status === "scribble_choosing";
  const isDrawing = room.status === "scribble_drawing";
  const isTurnEnd = room.status === "scribble_turn_end";
  const isFinished = room.status === "scribble_finished";

  const drawer =
    room.players.find((p) => p.playerId === scribble?.drawerPlayerId) ?? null;
  const isDrawer = scribble?.drawerPlayerId === playerId;
  const hasGuessed = Boolean(me?.scribbleHasGuessed);

  const [brushColor, setBrushColor] = useState<string>(COLOR_SWATCHES[0].hex);
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1].size);
  const [isEraser, setIsEraser] = useState<boolean>(false);

  const [chatText, setChatText] = useState("");
  const [rulesOpen, setRulesOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isPointerDownRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastTurnKeyRef = useRef<string>("");
  // Strokes stay in the virtual 720x450 space, drawn with a device pixel ratio
  // transform so any screen size reproduces the same picture predictably.
  const strokesRef = useRef<ScribbleStrokeSegment[]>([]);
  const dprRef = useRef(1);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = dprRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintPaperBackground(ctx);
    for (const stroke of strokesRef.current) {
      drawStrokeSegment(ctx, stroke);
    }
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
    const nextW = Math.max(1, Math.round(rect.width * dpr));
    const nextH = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    dprRef.current = dpr;
    redrawCanvas();
  }, [redrawCanvas]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    resizeCanvas();
    const observer = new ResizeObserver(() => resizeCanvas());
    observer.observe(canvas);
    window.addEventListener("orientationchange", resizeCanvas);
    return () => {
      observer.disconnect();
      window.removeEventListener("orientationchange", resizeCanvas);
    };
  }, [resizeCanvas]);

  const [drawSecondsLeft, setDrawSecondsLeft] = useState(60);
  useEffect(() => {
    if (!isDrawing || !scribble?.drawingEndsAt) return;
    const skewMs = scribble.serverNow - Date.now();
    const tick = () => {
      const approxNow = Date.now() + skewMs;
      const msLeft = Math.max(
        0,
        (scribble.drawingEndsAt ?? approxNow) - approxNow,
      );
      setDrawSecondsLeft(Math.ceil(msLeft / 1000));
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [isDrawing, scribble?.drawingEndsAt, scribble?.serverNow]);

  const [turnEndSecondsLeft, setTurnEndSecondsLeft] = useState(5);
  useEffect(() => {
    if (!isTurnEnd || !scribble?.turnEndEndsAt) return;
    const skewMs = scribble.serverNow - Date.now();
    const tick = () => {
      const approxNow = Date.now() + skewMs;
      const msLeft = Math.max(
        0,
        (scribble.turnEndEndsAt ?? approxNow) - approxNow,
      );
      setTurnEndSecondsLeft(Math.ceil(msLeft / 1000));
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [isTurnEnd, scribble?.turnEndEndsAt, scribble?.serverNow]);

  useEffect(() => {
    const unsubscribe = subscribeCanvas(
      (stroke) => {
        strokesRef.current = [...strokesRef.current, stroke];
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;
        drawStrokeSegment(ctx, stroke);
      },
      () => {
        strokesRef.current = [];
        const ctx = canvasRef.current?.getContext("2d");
        if (!ctx) return;
        paintPaperBackground(ctx);
      },
    );
    return unsubscribe;
  }, [subscribeCanvas]);

  useEffect(() => {
    if (!scribble) return;
    const turnKey = `${scribble.round}-${scribble.turnNumber}-${room.status === "scribble_choosing" ? "choose" : "play"}`;

    if (turnKey !== lastTurnKeyRef.current) {
      lastTurnKeyRef.current = turnKey;
      strokesRef.current = [...scribble.strokes];
      redrawCanvas();
    }
  }, [room.status, scribble, redrawCanvas]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [scribble?.messages.length]);

  const getLogicalCoords = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const rawX =
        ((event.clientX - rect.left) / Math.max(1, rect.width)) *
        SCRIBBLE_CANVAS_WIDTH;
      const rawY =
        ((event.clientY - rect.top) / Math.max(1, rect.height)) *
        SCRIBBLE_CANVAS_HEIGHT;
      return {
        x: Math.max(
          0,
          Math.min(SCRIBBLE_CANVAS_WIDTH, Math.round(rawX * 10) / 10),
        ),
        y: Math.max(
          0,
          Math.min(SCRIBBLE_CANVAS_HEIGHT, Math.round(rawY * 10) / 10),
        ),
      };
    },
    [],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isDrawer) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getLogicalCoords(event);
    isPointerDownRef.current = true;
    lastPointRef.current = point;

    const stroke: ScribbleStrokeSegment = {
      x0: point.x,
      y0: point.y,
      x1: point.x,
      y1: point.y,
      color: brushColor,
      size: brushSize,
      isEraser,
    };
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawStrokeSegment(ctx, stroke);
    onSendStroke(stroke);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isDrawer || !isPointerDownRef.current) return;
    const prev = lastPointRef.current;
    const next = getLogicalCoords(event);
    if (!prev) {
      lastPointRef.current = next;
      return;
    }
    const distSq = (next.x - prev.x) ** 2 + (next.y - prev.y) ** 2;
    if (distSq < 2) return;

    lastPointRef.current = next;
    const stroke: ScribbleStrokeSegment = {
      x0: prev.x,
      y0: prev.y,
      x1: next.x,
      y1: next.y,
      color: brushColor,
      size: brushSize,
      isEraser,
    };
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawStrokeSegment(ctx, stroke);
    onSendStroke(stroke);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;
    lastPointRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleClearClick = () => {
    if (!isDrawing || !isDrawer) return;
    playSound("penClick");
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) paintPaperBackground(ctx);
    onClearCanvas();
  };

  const handleChatSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatText("");
  };

  const sortedStandings = useMemo(
    () =>
      [...room.players].sort(
        (a, b) => (b.scribbleScore ?? 0) - (a.scribbleScore ?? 0),
      ),
    [room.players],
  );

  const nonDrawerCount = Math.max(1, room.players.length - 1);
  const guessedCount = scribble?.guessedPlayerIds.length ?? 0;

  if (!scribble) return null;

  const winnerNames = room.players
    .filter((p) => scribble.winnerIds.includes(p.playerId))
    .map((p) => p.displayName);

  const isMyWin = scribble.winnerIds.includes(playerId);

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="scribble"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      turnPlayerId={scribble.drawerPlayerId}
      stage={
        <div className="arena-scroll [&>section:first-of-type]:hidden flex h-full w-full items-center justify-center overflow-y-auto">
      {/* Top Match & Prompt Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0]/25 p-1">
              <ScribblePencilIllustration className="h-11 w-11" />
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#118AB2] uppercase">
                Scribble: Round {scribble.round}/{scribble.maxRounds}, Turn{" "}
                {scribble.turnNumber}/{scribble.totalTurns}
              </p>
              {isChoosing && (
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  {isDrawer
                    ? "Your turn! Pick 1 of 3 words"
                    : `${drawer?.displayName ?? "Drawer"} is choosing a word...`}
                </h1>
              )}
              {isDrawing && (
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  {isDrawer ? (
                    <span className="font-display inline-flex items-center gap-2 rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0] px-3.5 py-1 text-base font-bold tracking-wider text-[#1E1E24]">
                      Draw: {scribble.secretWord}
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        aria-label="Word blank underscores"
                        className="font-display rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-3.5 py-1 text-lg font-bold tracking-[0.22em] text-[#1E1E24]"
                      >
                        {scribble.maskedWord}
                      </span>
                      <span className="text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                        ({scribble.wordLength} letters)
                      </span>
                    </div>
                  )}
                </div>
              )}
              {isTurnEnd && (
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Word revealed:{" "}
                  <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[#1E1E24]">
                    {scribble.secretWord}
                  </span>
                </h1>
              )}
              {isFinished && (
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Match Complete: Everyone Drew Twice
                </h1>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isDrawing && (
              <div
                aria-label="Turn countdown"
                className={`font-display rounded-xl border-2 border-[#1E1E24] px-3.5 py-1.5 text-lg font-bold tabular-nums shadow-[3px_3px_0px_#1E1E24] ${
                  drawSecondsLeft <= 10
                    ? "bg-[#FF6B6B] text-[#1E1E24]"
                    : "bg-[#06D6A0] text-[#1E1E24]"
                }`}
              >
                {drawSecondsLeft}s
              </div>
            )}
            {isTurnEnd && (
              <div className="font-display rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1.5 text-sm font-bold text-[#1E1E24] tabular-nums">
                Next in {turnEndSecondsLeft}s
              </div>
            )}
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            {me?.isHost && (
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#171A26] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
              >
                <BackArrowIcon className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
            >
              Leave
            </button>
          </div>
        </div>

        <SessionLeaderboardStrip room={room} playerId={playerId} />
      </section>

      <GameRulesDrawer
        gameId="scribble"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Player Score Strip */}
      <section
        aria-label="Player scoreboard"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {room.players.map((p) => {
          const isCurrentDrawer = p.playerId === scribble.drawerPlayerId;
          const isPlayerGuessed = Boolean(p.scribbleHasGuessed);
          const turnGain = scribble.turnPointsByPlayer[p.playerId] ?? 0;

          return (
            <div
              key={p.playerId}
              className={`nb-panel flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 ${
                isCurrentDrawer
                  ? "bg-[#FFD166]"
                  : isPlayerGuessed
                    ? "bg-[#06D6A0]"
                    : "bg-white"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                {p.isBot && room.bot ? (
                  <BotFaceIcon
                    difficulty={room.bot.difficulty}
                    className="h-7 w-7 shrink-0"
                  />
                ) : (
                  <PlayerAvatarBadge
                    seed={p.playerId}
                    avatarId={p.avatarId}
                    avatarColor={p.avatarColor}
                    className="h-7 w-7 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-extrabold text-[#1E1E24]">
                      {p.displayName}
                    </span>
                    {p.playerId === playerId && (
                      <span className="rounded border border-[#1E1E24] bg-white px-1 py-0.5 text-[9px] font-extrabold text-[#1E1E24]">
                        You
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                    {isCurrentDrawer ? (
                      <>
                        <PencilDoodleIcon className="h-3 w-3" />
                        <span>Drawing</span>
                      </>
                    ) : isPlayerGuessed ? (
                      <>
                        <CheckDoodleIcon className="h-3 w-3" />
                        <span>Guessed</span>
                      </>
                    ) : isTurnEnd && turnGain > 0 ? (
                      <span>+{turnGain} this turn</span>
                    ) : (
                      <span>Guessing</span>
                    )}
                  </p>
                </div>
              </div>
              <span className="font-display shrink-0 text-base font-bold text-[#1E1E24] tabular-nums">
                {p.scribbleScore ?? 0}
              </span>
            </div>
          );
        })}
      </section>

      {/* Main Two-Column Arena: Drawing Board (8 cols) + Live Side Chat (4 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Canvas Column */}
        <section
          aria-label="Drawing canvas"
          className="nb-card-lg flex flex-col justify-between rounded-3xl p-4 lg:col-span-8"
        >
          {/* Paper Canvas Frame */}
          <div className="relative overflow-hidden rounded-2xl border-[2.5px] border-[#1E1E24] bg-white shadow-[3px_3px_0px_#1E1E24]">
            <canvas
              ref={canvasRef}
              width={SCRIBBLE_CANVAS_WIDTH}
              height={SCRIBBLE_CANVAS_HEIGHT}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label="Shared scribble drawing board"
              className={`arena-canvas block aspect-[16/10] w-full touch-none select-none ${
                isDrawing && isDrawer
                  ? isEraser
                    ? "cursor-cell"
                    : "cursor-crosshair"
                  : "cursor-default"
              }`}
            />

            {/* Phase Overlay: Word Selection (1 of 3) */}
            {isChoosing && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#FAF8F5]/95 p-6 text-center">
                {isDrawer && scribble.wordChoices ? (
                  <>
                    <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-0.5 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase">
                      Choose Your Prompt
                    </span>
                    <h2 className="font-display mt-2 text-2xl font-bold text-[#1E1E24] dark:text-[#F8F9FA] sm:text-3xl">
                      Pick a word to sketch
                    </h2>
                    <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-3">
                      {scribble.wordChoices.map((word) => (
                        <button
                          key={word}
                          type="button"
                          onClick={() => {
                            playSound("ding");
                            onPickWord(word);
                          }}
                          className="nb-btn font-display rounded-xl bg-white dark:bg-[#171A26] px-4 py-3.5 text-base font-bold tracking-wider text-[#1E1E24] dark:text-[#F8F9FA] hover:bg-[#06D6A0]"
                        >
                          {word}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
                      <ScribblePencilIllustration className="animate-kagaz-float h-14 w-14" />
                    </div>
                    <h2 className="font-display mt-3 text-2xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                      {drawer?.displayName ?? "Drawer"} is picking a word...
                    </h2>
                    <p className="mt-1 text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
                      Get ready to type your guess in the side chat.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Phase Overlay: Turn End Summary */}
            {isTurnEnd && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#FAF8F5]/95 p-6 text-center">
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-3 py-0.5 text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase">
                  Turn {scribble.turnNumber} of {scribble.totalTurns} Complete
                </span>
                <h2 className="font-display mt-2 text-2xl font-bold text-[#1E1E24] dark:text-[#F8F9FA] sm:text-3xl">
                  The word was{" "}
                  <span className="rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[#1E1E24]">
                    {scribble.secretWord}
                  </span>
                </h2>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {room.players.map((p) => {
                    const gained = scribble.turnPointsByPlayer[p.playerId] ?? 0;
                    return (
                      <span
                        key={p.playerId}
                        className="rounded-xl border-2 border-[#1E1E24] bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
                      >
                        {p.displayName}: +{gained} pts
                      </span>
                    );
                  })}
                </div>
                {(me?.isHost || isDrawer) && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("penClick");
                      onNextTurn();
                    }}
                    className="nb-btn mt-5 rounded-xl bg-[#FF6B6B] px-6 py-2.5 text-sm font-extrabold text-[#1E1E24]"
                  >
                    {scribble.turnNumber >= scribble.totalTurns
                      ? "Show Final Standings ->"
                      : `Next Turn (${turnEndSecondsLeft}s) ->`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Drawing Toolbar (Active Drawer) / Guesser Prompt Bar */}
          {isDrawing && isDrawer ? (
            <div
              aria-label="Drawing toolbar"
              className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3.5 py-2.5"
            >
              {/* Color Swatches */}
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((swatch) => {
                  const selected = !isEraser && brushColor === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      aria-label={`Color ${swatch.label}`}
                      title={swatch.label}
                      onClick={() => {
                        setBrushColor(swatch.hex);
                        setIsEraser(false);
                      }}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-7 w-7 rounded-full border-2 border-[#1E1E24] transition ${
                        selected
                          ? "scale-115 shadow-[2px_2px_0px_#1E1E24] ring-2 ring-[#FFD166]"
                          : "hover:scale-105"
                      }`}
                    />
                  );
                })}
              </div>

              {/* Brush Sizes */}
              <div className="flex items-center gap-1.5">
                {BRUSH_SIZES.map((preset) => {
                  const selected = brushSize === preset.size;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-label={`Brush size ${preset.label}`}
                      title={`${preset.label} (${preset.size}px)`}
                      onClick={() => setBrushSize(preset.size)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#1E1E24] transition ${
                        selected
                          ? "bg-[#FFD166] text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]"
                          : "bg-white text-[#1E1E24] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="rounded-full bg-[#1E1E24]"
                        style={{
                          width: Math.max(4, Math.min(18, preset.size * 0.75)),
                          height: Math.max(4, Math.min(18, preset.size * 0.75)),
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Eraser & Clear Canvas */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={isEraser}
                  onClick={() => setIsEraser((prev) => !prev)}
                  className={`nb-btn-sm rounded-xl px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] ${
                    isEraser ? "bg-[#FFD166]" : "bg-white"
                  }`}
                >
                  {isEraser ? "Eraser ON" : "Eraser"}
                </button>
                <button
                  type="button"
                  onClick={handleClearClick}
                  className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
                >
                  Clear Canvas
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3.5 flex items-center justify-between rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-4 py-2 text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
              <span>
                {isDrawing
                  ? hasGuessed
                    ? "You guessed the word! Waiting for others to finish..."
                    : `Watch ${drawer?.displayName ?? "the drawer"} sketch and type your guess in chat.`
                  : "Canvas syncs in real time during drawing."}
              </span>
              {isDrawing && (
                <span className="rounded-md border border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[#1E1E24]">
                  {guessedCount}/{nonDrawerCount} guessed
                </span>
              )}
            </div>
          )}
        </section>

        {/* Side-Chat & Guessing Column */}
        <aside
          aria-label="Live chat and guessing"
          className="nb-card flex h-[min(430px,46dvh)] flex-col rounded-3xl p-4 lg:col-span-4 lg:h-full lg:max-h-[560px]"
        >
          <div className="flex items-center justify-between border-b-[2.5px] border-[#1E1E24] pb-2.5">
            <h2 className="font-display text-base font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Live Chat & Guesses
            </h2>
            <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
              {guessedCount}/{nonDrawerCount} Found
            </span>
          </div>

          <div
            aria-live="polite"
            className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1"
          >
            {scribble.messages.map((entry) => {
              if (entry.kind === "correct_guess") {
                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0] px-3 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckDoodleIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{entry.text}</span>
                      </span>
                      {typeof entry.pointsAwarded === "number" && (
                        <span className="font-display shrink-0 text-sm font-bold">
                          +{entry.pointsAwarded}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              if (entry.kind === "system") {
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-[#1E1E24]/25 bg-[#FAF8F5] px-2.5 py-1.5 text-[11px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]"
                  >
                    {entry.text}
                  </div>
                );
              }

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-2 text-xs font-bold text-[#1E1E24]"
                >
                  <span className="font-extrabold text-[#118AB2]">
                    {entry.displayName}:{" "}
                  </span>
                  <span className="break-words">{entry.text}</span>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="mt-3 flex items-center gap-2 border-t-[2.5px] border-[#1E1E24] pt-3"
          >
            <input
              id="scribble-chat-input"
              type="text"
              maxLength={120}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={
                isDrawing && isDrawer
                  ? "Chat (no spoilers)..."
                  : hasGuessed
                    ? "Guessed: no spoilers in chat..."
                    : "Type your guess..."
              }
              autoComplete="off"
              className="nb-input min-w-0 flex-1 rounded-xl px-3 py-2 text-xs font-bold placeholder:text-[#8A8A96]"
            />
            <button
              type="submit"
              className="nb-btn-sm shrink-0 rounded-xl bg-[#FFD166] px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
            >
              Send
            </button>
          </form>
        </aside>
      </div>

      {/* Final Standings & Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scribble final standings"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E24]/45 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>
            <p className="mt-4 inline-block rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-3 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
              Everyone Drew Twice: Match Complete
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {winnerNames.length > 1
                ? `Tie: ${winnerNames.join(" & ")}!`
                : isMyWin
                  ? "You Won Scribble!"
                  : `${winnerNames[0] ?? "Player"} Wins!`}
            </h2>

            <div className="mt-5 space-y-2 text-left">
              {sortedStandings.map((member, index) => {
                const isWinner = scribble.winnerIds.includes(member.playerId);
                return (
                  <div
                    key={member.playerId}
                    className={`flex items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3.5 py-2.5 text-xs ${
                      isWinner ? "bg-[#06D6A0]" : "bg-[#FAF8F5]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 font-extrabold text-[#1E1E24]">
                      {isWinner && <TrophyDoodleIcon className="h-4 w-4" />}
                      <span>
                        #{index + 1} · {member.displayName}
                      </span>
                    </span>
                    <span className="font-display text-sm font-bold text-[#1E1E24]">
                      {member.scribbleScore ?? 0} pts
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={onPlayAgain}
                className="nb-btn flex-1 rounded-xl bg-[#FFD166] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn flex-1 rounded-xl bg-white dark:bg-[#171A26] px-4 py-3 text-sm font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      }
    />
  );
}
