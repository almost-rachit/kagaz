"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { GameArenaShell, type ArenaLogEntry } from "@/components/GameArenaShell";
import {
  BotFaceIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
import { getGameById } from "@/lib/games";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot, UnoCard, UnoColor } from "@/types/kagaz";

interface UnoGameArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onPlayCard: (cardId: string, chosenColor?: UnoColor) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onCatchPlayer: (targetPlayerId: string) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
  onSetBotDifficulty?: (difficulty: "beginner" | "medium" | "pro") => void;
}

const UNO_COLOR_STYLES: Record<
  UnoColor | "wild",
  { bg: string; label: string; text: string; pill: string }
> = {
  red: {
    bg: "#FF595E",
    label: "Red",
    text: "#FFFFFF",
    pill: "bg-[#FF595E] text-white",
  },
  blue: {
    bg: "#1982C4",
    label: "Blue",
    text: "#FFFFFF",
    pill: "bg-[#1982C4] text-white",
  },
  green: {
    bg: "#06D6A0",
    label: "Green",
    text: "#1E1E24",
    pill: "bg-[#06D6A0] text-[#1E1E24]",
  },
  yellow: {
    bg: "#FFD166",
    label: "Yellow",
    text: "#1E1E24",
    pill: "bg-[#FFD166] text-[#1E1E24]",
  },
  wild: {
    bg: "#1E1E24",
    label: "Wild",
    text: "#FFFFFF",
    pill: "bg-[#1E1E24] text-white",
  },
};

function isCardPlayableClient(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: UnoColor,
): boolean {
  if (card.color === "wild") return true;
  if (card.color === activeColor) return true;
  return card.value === topCard.value;
}

function formatCardBadge(value: UnoCard["value"]): string {
  if (value === "draw2") return "+2";
  if (value === "wild4") return "+4";
  if (value === "wild") return "W";
  if (value === "skip") return "SKP";
  if (value === "reverse") return "REV";
  return value;
}

function UnoCardSymbolSvg({
  value,
  color,
  size = "md",
}: {
  value: UnoCard["value"];
  color: UnoCard["color"];
  size?: "sm" | "md" | "lg";
}) {
  const cls =
    size === "sm" ? "h-6 w-6" : size === "lg" ? "h-11 w-11" : "h-9 w-9";

  if (value === "skip") {
    return (
      <svg viewBox="0 0 36 36" className={cls} aria-hidden="true">
        <circle cx="18" cy="18" r="11" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <line x1="10" y1="26" x2="26" y2="10" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (value === "reverse") {
    return (
      <svg viewBox="0 0 36 36" className={cls} aria-hidden="true">
        <path d="M10 14h15l-4-4M26 22H11l4 4" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (value === "wild" || value === "wild4") {
    return (
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 36 36" className={cls} aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="#FAF8F5" stroke="#1E1E24" strokeWidth="2" />
          <path d="M18 5 A13 13 0 0 1 31 18 L18 18 Z" fill="#FF595E" />
          <path d="M31 18 A13 13 0 0 1 18 31 L18 18 Z" fill="#1982C4" />
          <path d="M18 31 A13 13 0 0 1 5 18 L18 18 Z" fill="#06D6A0" />
          <path d="M5 18 A13 13 0 0 1 18 5 L18 18 Z" fill="#FFD166" />
        </svg>
        {value === "wild4" && (
          <span className="font-display -mt-1 text-[10px] font-extrabold text-white">
            +4
          </span>
        )}
      </div>
    );
  }
  return (
    <span
      className={`font-display font-extrabold tracking-tight ${
        size === "sm" ? "text-lg" : size === "lg" ? "text-4xl" : "text-2xl sm:text-3xl"
      }`}
      style={{ color: color === "green" || color === "yellow" ? "#1E1E24" : "#FFFFFF" }}
    >
      {value === "draw2" ? "+2" : value}
    </span>
  );
}

/**
 * Custom notebook UNO card back with the tilted KAGAZ wordmark.
 */
function UnoCardBack({
  className = "",
  rotate = 0,
}: {
  className?: string;
  rotate?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={{ transform: `rotate(${rotate}deg)` }}
      className={`relative flex items-center justify-center rounded-xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] shadow-[2px_2px_0_#1E1E24] ${className}`}
    >
      <div className="rotate-[-14deg] rounded-md border-2 border-[#FFD166] bg-[#FF595E] px-1.5 py-0.5 font-display text-[8px] font-extrabold text-white">
        KAGAZ
      </div>
      <svg viewBox="0 0 24 24" className="absolute right-1 bottom-1 h-3 w-3" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#FFD166" stroke="#1E1E24" strokeWidth="2" />
        <path d="M7 12h10" stroke="#1E1E24" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function UnoPlayingCard({
  card,
  playable = false,
  dimmed = false,
  size = "md",
  onClick,
}: {
  card: UnoCard;
  playable?: boolean;
  dimmed?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}) {
  const palette = UNO_COLOR_STYLES[card.color];
  const cornerLabel = formatCardBadge(card.value);
  const dims =
    size === "lg"
      ? "h-32 w-22 sm:h-36 sm:w-25"
      : size === "sm"
        ? "h-22 w-15"
        : "h-26 w-18 sm:h-30 sm:w-21";
  const badgeCls =
    size === "sm" ? "text-[9px]" : size === "lg" ? "text-sm" : "text-xs";
  const symbolBox =
    size === "sm" ? "h-10 w-10" : size === "lg" ? "h-16 w-16" : "h-14 w-14";

  return (
    <button
      type="button"
      disabled={!onClick || !playable}
      onClick={onClick}
      style={{ backgroundColor: palette.bg, color: palette.text }}
      aria-label={`${palette.label} ${cornerLabel}`}
      className={`group relative flex shrink-0 flex-col justify-between rounded-xl border-[2.5px] border-[#1E1E24] p-1.5 shadow-[3px_3px_0px_#1E1E24] transition-[transform,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${dims} ${
        playable && onClick
          ? "cursor-pointer hover:z-20 hover:-translate-y-4 hover:shadow-[6px_6px_0px_#1E1E24] active:translate-y-0 focus-visible:z-20 focus-visible:-translate-y-4"
          : onClick
            ? "cursor-not-allowed"
            : "cursor-default"
      } ${dimmed ? "opacity-55 saturate-75" : ""}`}
    >
      <span className={`font-display self-start leading-none font-extrabold ${badgeCls}`}>
        {cornerLabel}
      </span>

      <div className={`mx-auto flex items-center justify-center rounded-full border-2 border-[#1E1E24] bg-[#FAF8F5]/20 ${symbolBox}`}>
        <UnoCardSymbolSvg value={card.value} color={card.color} size={size} />
      </div>

      <span className={`font-display self-end rotate-180 leading-none font-extrabold ${badgeCls}`}>
        {cornerLabel}
      </span>
    </button>
  );
}

/**
 * Tactile tabletop UNO arena: visible opponent piles, a chunky UNO! call,
 * a CATCH UNO! plus two penalty, and a BUSTED stamp on every catch.
 */
export function UnoGameArena({
  room,
  playerId,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onCatchPlayer,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
  onSetBotDifficulty,
}: UnoGameArenaProps) {
  const uno = room.uno;
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [eventLog, setEventLog] = useState<ArenaLogEntry[]>([]);
  const [busted, setBusted] = useState<{ name: string; id: number } | null>(null);
  const lastEventRef = useRef<string | null>(null);

  useEffect(() => {
    if (room.status === "uno_finished") {
      playSound("victoryChord");
    }
  }, [room.status]);

  useEffect(() => {
    const text = uno?.lastEvent ?? null;
    if (!text || text === lastEventRef.current) return;
    lastEventRef.current = text;
    const caught = /caught/i.test(text);
    const applyTimer = window.setTimeout(() => {
      setEventLog((prev) =>
        [{ id: `${Date.now()}-${prev.length}`, label: text }, ...prev].slice(0, 40),
      );
      if (caught) {
        setBusted({ name: text.split(" caught ")[0] ?? "Bot", id: Date.now() });
        playSound("stamp");
      }
    }, 0);
    const clearTimer = window.setTimeout(() => setBusted(null), 1600);
    return () => {
      window.clearTimeout(applyTimer);
      window.clearTimeout(clearTimer);
    };
  }, [uno?.lastEvent]);

  if (!uno) return null;

  const isFinished = room.status === "uno_finished";
  const isMyTurn = !isFinished && uno.currentTurnPlayerId === playerId;
  const activeColorMeta = UNO_COLOR_STYLES[uno.activeColor];
  const mySummary = uno.players.find((p) => p.playerId === playerId);
  const opponents = uno.players.filter((p) => p.playerId !== playerId);
  const turnName =
    uno.players.find((p) => p.playerId === uno.currentTurnPlayerId)?.displayName ??
    "opponent";
  const showCallUnoButton =
    !isFinished &&
    mySummary !== undefined &&
    (uno.myHand.length === 2 || uno.myHand.length === 1) &&
    !mySummary.calledUno;

  const winnerPlayer =
    uno.winnerIds.length > 0
      ? room.players.find((p) => p.playerId === uno.winnerIds[0])
      : null;

  const handleCardClick = (card: UnoCard) => {
    if (!isMyTurn) return;
    if (!isCardPlayableClient(card, uno.topCard, uno.activeColor)) return;
    playSound("penClick");
    if (card.color === "wild") {
      setPendingWildCard(card);
      return;
    }
    onPlayCard(card.id);
  };

  const handleChooseWildColor = (chosen: UnoColor) => {
    if (!pendingWildCard) return;
    playSound("stamp");
    onPlayCard(pendingWildCard.id, chosen);
    setPendingWildCard(null);
  };

  const stage = (
    <div className="relative flex h-full w-full flex-col justify-between gap-1.5">
      {/* Opponent piles stay visible so card counts are never a mystery */}
      <div className="flex flex-wrap items-start justify-center gap-2">
        {opponents.map((p) => {
          const isTurn = !isFinished && uno.currentTurnPlayerId === p.playerId;
          const vulnerable = !isFinished && p.cardCount === 1 && !p.calledUno;
          const safeUno = !isFinished && p.cardCount === 1 && p.calledUno;
          const shown = Math.min(p.cardCount, 7);
          return (
            <div
              key={p.playerId}
              className={`relative flex min-w-[132px] flex-col items-center gap-1 rounded-2xl border-[2.5px] border-[#1E1E24] px-2 pt-1.5 pb-2 shadow-[3px_3px_0_#1E1E24] ${
                isTurn ? "bg-[#FFD166]" : "bg-white dark:bg-[#1E2230]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                {p.isBot && room.bot ? (
                  <BotFaceIcon difficulty={room.bot.difficulty} className="h-5 w-5 shrink-0" />
                ) : (
                  <PlayerAvatarBadge
                    seed={p.playerId}
                    avatarId={p.avatarId}
                    avatarColor={p.avatarColor}
                    className="h-5 w-5 shrink-0"
                  />
                )}
                <span className="max-w-[86px] truncate text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                  {p.displayName}
                </span>
                <span
                  className={`rounded-md border-2 border-[#1E1E24] px-1 text-[10px] font-extrabold text-[#1E1E24] ${
                    p.cardCount === 1
                      ? "bg-[#FF6B6B]"
                      : p.cardCount === 2
                        ? "bg-[#FFB4A2]"
                        : "bg-[#FFD166]"
                  }`}
                >
                  {p.cardCount}
                </span>
              </div>

              <div className="flex h-12 items-center justify-center">
                {Array.from({ length: shown }, (_, idx) => (
                  <UnoCardBack
                    key={idx}
                    rotate={(idx - (shown - 1) / 2) * 4}
                    className={`h-12 w-8 ${idx === 0 ? "" : "-ml-4"}`}
                  />
                ))}
                {p.cardCount === 0 && (
                  <span className="text-[10px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                    Empty hand
                  </span>
                )}
              </div>

              {safeUno && (
                <span className="animate-uno-bubble font-display absolute -top-3 rounded-xl border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24] shadow-[2px_2px_0_#1E1E24]">
                  UNO!
                </span>
              )}

              {vulnerable && (
                <button
                  type="button"
                  onClick={() => {
                    playSound("stamp");
                    onCatchPlayer(p.playerId);
                  }}
                  className="nb-btn-sm w-full animate-pulse cursor-pointer rounded-lg bg-[#FF6B6B] px-1.5 py-1 text-[10px] font-extrabold text-[#1E1E24]"
                >
                  CATCH UNO! (+2)
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Table: draw pile, color wheel and discard */}
      <div className="uno-table relative flex flex-1 flex-wrap items-center justify-center gap-4 rounded-2xl px-3 py-2 sm:gap-8">
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => {
              if (!isMyTurn) return;
              playSound("penClick");
              onDrawCard();
            }}
            className={`flex h-24 w-17 flex-col items-center justify-center rounded-xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] text-[#FAF8F5] shadow-[4px_4px_0_#FF595E] sm:h-28 sm:w-20 ${
              isMyTurn
                ? "animate-uno-pile-pulse cursor-pointer hover:-translate-y-1.5"
                : "cursor-not-allowed opacity-75"
            }`}
          >
            <div className="rotate-[-12deg] rounded-md border-2 border-[#FFD166] bg-[#FF595E] px-2 py-0.5 font-display text-[11px] font-extrabold text-white">
              KAGAZ
            </div>
            <span className="mt-1.5 text-[10px] font-extrabold text-[#FFD166]">
              {isMyTurn ? "TAP TO DRAW" : `${uno.drawPileCount} LEFT`}
            </span>
          </button>
          <span className="text-[10px] font-extrabold text-white/90 drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">
            Draw ({uno.drawPileCount})
          </span>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] border-[#1E1E24] shadow-[3px_3px_0_#1E1E24] ${activeColorMeta.pill}`}
            aria-label={`Active color ${activeColorMeta.label}`}
          >
            <svg
              viewBox="0 0 36 36"
              className={`h-6 w-6 transition-transform duration-300 ${
                uno.direction === -1 ? "-scale-x-100" : ""
              }`}
              aria-hidden="true"
            >
              <path d="M27 15a9 9 0 1 0 2 6M22 15h6V9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
            {activeColorMeta.label} · {uno.direction === 1 ? "CW" : "CCW"}
          </span>

          {showCallUnoButton && (
            <button
              type="button"
              onClick={() => {
                playSound("ding");
                onCallUno();
              }}
              className="nb-btn animate-bounce cursor-pointer rounded-xl bg-[#FFD166] px-4 py-1.5 font-display text-sm font-extrabold text-[#1E1E24]"
            >
              UNO!
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-1">
          <div key={uno.topCard.id} className="animate-uno-slam drop-shadow-[0_10px_14px_rgba(0,0,0,0.35)]">
            <UnoPlayingCard card={uno.topCard} size="lg" />
          </div>
          <span className="text-[10px] font-extrabold text-white/90 drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">
            Top Discard
          </span>
        </div>

        {busted && (
          <div
            key={busted.id}
            className="animate-uno-busted pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <span className="font-display -rotate-6 rounded-xl border-[3px] border-[#1E1E24] bg-[#FF6B6B] px-4 py-1.5 text-2xl font-extrabold text-[#1E1E24] shadow-[5px_5px_0_#1E1E24]">
              BUSTED! +2
            </span>
          </div>
        )}
      </div>

      {/* My hand */}
      {!isFinished && (
        <div className="nb-card flex flex-col gap-1 rounded-2xl p-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-1">
            <span className="font-display text-[11px] font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Your Hand ({uno.myHand.length})
            </span>
            <span
              className={`rounded-md border-2 border-[#1E1E24] px-2 py-0.5 text-[10px] font-extrabold ${
                isMyTurn
                  ? "bg-[#06D6A0] text-[#1E1E24]"
                  : "bg-[#FAF8F5] text-[#4A4A55] dark:bg-[#14161F] dark:text-[#B8C0D4]"
              }`}
            >
              {isMyTurn ? "Your Turn! Pick a lit card or Draw" : `Waiting for ${turnName}...`}
            </span>
          </div>

          <div className="arena-scroll flex flex-nowrap items-end justify-start gap-0 overflow-x-auto px-2 pt-4 pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-3">
            {uno.myHand.map((card, idx) => {
              const legal =
                isMyTurn && isCardPlayableClient(card, uno.topCard, uno.activeColor);
              const middle = (uno.myHand.length - 1) / 2;
              return (
                <div
                  key={card.id}
                  className="uno-hand-card relative"
                  style={
                    {
                      "--fan": `${(idx - middle) * 2.2}deg`,
                      marginLeft: idx === 0 ? 0 : "-1.35rem",
                      zIndex: idx + 1,
                    } as CSSProperties
                  }
                >
                  <UnoPlayingCard
                    card={card}
                    size="sm"
                    playable={legal}
                    dimmed={isMyTurn && !legal}
                    onClick={() => handleCardClick(card)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isFinished && (
        <div className="nb-card animate-kagaz-in mx-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-[#06D6A0] p-3 text-[#1E1E24]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E1E24] bg-white">
            <TrophyDoodleIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="font-display truncate text-base font-bold">
              {winnerPlayer ? `${winnerPlayer.displayName} emptied their hand!` : "Match over!"}
            </p>
            <p className="truncate text-[10px] font-extrabold">
              {uno.lastEvent ?? getGameById("uno").tagline}
            </p>
          </div>
        </div>
      )}

      {pendingWildCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Wild Color"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="nb-card w-full max-w-sm rounded-2xl bg-[#FAF8F5] p-5 text-center dark:bg-[#1E2230]">
            <h3 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Pick the Next Color!
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {(["red", "blue", "green", "yellow"] as UnoColor[]).map((col) => {
                const st = UNO_COLOR_STYLES[col];
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => handleChooseWildColor(col)}
                    style={{ backgroundColor: st.bg, color: st.text }}
                    className="nb-btn cursor-pointer rounded-xl py-3 font-display text-sm font-extrabold"
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPendingWildCard(null)}
              className="mt-3 cursor-pointer text-xs font-extrabold text-[#4A4A55] underline dark:text-[#B8C0D4]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const scoreRows = uno.players
    .filter((p) => p.playerId !== playerId)
    .map((p) => ({
      playerId: p.playerId,
      label: `${p.displayName} cards`,
      value: String(p.cardCount),
    }));

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="uno"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      onSetBotDifficulty={onSetBotDifficulty}
      turnPlayerId={uno.currentTurnPlayerId}
      stage={stage}
      scoreRows={scoreRows}
      log={eventLog}
      logTitle="UNO Log"
      utilities={
        <>
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            <span className="opacity-70">Draw pile</span>
            <span>{uno.drawPileCount} cards</span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            <span className="opacity-70">Active color</span>
            <span className={`rounded border-2 border-[#1E1E24] px-1.5 ${activeColorMeta.pill}`}>
              {activeColorMeta.label}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            <span className="opacity-70">Your cards</span>
            <span>{uno.myHand.length}</span>
          </div>
          <p className="text-[10px] leading-snug font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            At 1 card, tap UNO! before the next turn or a bot catches you for +2.
          </p>
        </>
      }
    />
  );
}
