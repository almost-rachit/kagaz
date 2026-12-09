"use client";

import { useEffect, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BotFaceIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
  UnoCardIllustration,
} from "@/components/KagazIllustrations";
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
}: {
  value: UnoCard["value"];
  color: UnoCard["color"];
}) {
  if (value === "skip") {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <line
          x1="10"
          y1="26"
          x2="26"
          y2="10"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (value === "reverse") {
    return (
      <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
        <path
          d="M10 14h15l-4-4M26 22H11l4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (value === "wild" || value === "wild4") {
    return (
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="#FAF8F5" stroke="#1E1E24" strokeWidth="2" />
          <path d="M18 5 A13 13 0 0 1 31 18 L18 18 Z" fill="#FF595E" />
          <path d="M31 18 A13 13 0 0 1 18 31 L18 18 Z" fill="#1982C4" />
          <path d="M18 31 A13 13 0 0 1 5 18 L18 18 Z" fill="#06D6A0" />
          <path d="M5 18 A13 13 0 0 1 18 5 L18 18 Z" fill="#FFD166" />
        </svg>
        {value === "wild4" && (
          <span className="font-display -mt-1 text-xs font-extrabold text-white">
            +4
          </span>
        )}
      </div>
    );
  }
  return (
    <span
      className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl"
      style={{ color: color === "green" || color === "yellow" ? "#1E1E24" : "#FFFFFF" }}
    >
      {value === "draw2" ? "+2" : value}
    </span>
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
  size?: "md" | "lg";
  onClick?: () => void;
}) {
  const palette = UNO_COLOR_STYLES[card.color];
  const cornerLabel = formatCardBadge(card.value);
  const dims =
    size === "lg"
      ? "h-36 w-25 sm:h-40 sm:w-28"
      : "h-29 w-20 sm:h-33 sm:w-23";

  return (
    <button
      type="button"
      disabled={!onClick || !playable}
      onClick={onClick}
      style={{
        backgroundColor: palette.bg,
        color: palette.text,
      }}
      aria-label={`${palette.label} ${cornerLabel}`}
      className={`group relative flex shrink-0 flex-col justify-between rounded-2xl border-[2.5px] border-[#1E1E24] p-2 shadow-[3px_3px_0px_#1E1E24] transition-[transform,box-shadow,opacity] duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${dims} ${
        playable && onClick
          ? "cursor-pointer hover:z-20 hover:-translate-y-4 hover:shadow-[6px_6px_0px_#1E1E24] active:translate-y-0 focus-visible:z-20 focus-visible:-translate-y-4"
          : onClick
            ? "cursor-not-allowed"
            : "cursor-default"
      } ${dimmed ? "opacity-60 saturate-75" : ""}`}
    >
      <span className="font-display self-start text-xs leading-none font-extrabold">
        {cornerLabel}
      </span>

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#1E1E24] bg-[#FAF8F5]/20 shadow-inner">
        <UnoCardSymbolSvg value={card.value} color={card.color} />
      </div>

      <span className="font-display self-end rotate-180 text-xs leading-none font-extrabold">
        {cornerLabel}
      </span>

      {playable && onClick && (
        <span className="pointer-events-none absolute -top-2 right-1.5 rounded-full border-[1.5px] border-[#1E1E24] bg-[#FFD166] px-1.5 py-0.5 text-[8px] font-extrabold text-[#1E1E24] opacity-0 transition-opacity group-hover:opacity-100">
          PLAY
        </span>
      )}
    </button>
  );
}

/**
 * Tactile tabletop UNO arena with custom SVG playing cards, color picker modal,
 * live direction wheel, fanned card hand, and CALL UNO / Catch (+2) alerts.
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
}: UnoGameArenaProps) {
  const uno = room.uno;
  const me = room.players.find((p) => p.playerId === playerId);
  const isHost = Boolean(me?.isHost);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);

  useEffect(() => {
    if (room.status === "uno_finished") {
      playSound("victoryChord");
    }
  }, [room.status]);

  if (!uno) return null;

  const isFinished = room.status === "uno_finished";
  const isMyTurn = !isFinished && uno.currentTurnPlayerId === playerId;
  const activeColorMeta = UNO_COLOR_STYLES[uno.activeColor];
  const mySummary = uno.players.find((p) => p.playerId === playerId);
  const showCallUnoButton =
    !isFinished &&
    ((uno.myHand.length === 2 && isMyTurn) ||
      (uno.myHand.length === 1 && !mySummary?.calledUno) ||
      uno.pendingUnoPlayerId === playerId);

  const catchablePlayers = !isFinished
    ? uno.players.filter(
        (p) =>
          p.playerId !== playerId && p.cardCount === 1 && !p.calledUno,
      )
    : [];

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

  return (
    <div className="space-y-4">
      <header className="nb-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FF6B6B] p-1.5 shadow-[2px_2px_0px_#1E1E24]">
              <UnoCardIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#1E1E24] sm:text-2xl dark:text-[#F8F9FA]">
                  UNO
                </h2>
                <span
                  className={`rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-[11px] font-extrabold ${activeColorMeta.pill}`}
                >
                  Active Color: {activeColorMeta.label}
                </span>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]">
                  {uno.direction === 1 ? "Clockwise" : "Counter-Clockwise"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                {uno.lastEvent ?? "Match the color, number, or symbol. First to 0 cards wins!"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onBackToLobby();
                }}
                className="nb-btn-sm inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                <BackArrowIcon className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                onLeaveRoom();
              }}
              className="nb-btn-sm rounded-xl bg-[#FAF8F5] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#14161F] dark:text-[#F8F9FA]"
            >
              Leave
            </button>
          </div>
        </div>

        <SessionLeaderboardStrip room={room} playerId={playerId} />
      </header>

      <GameRulesDrawer
        gameId="uno"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Table Players Strip */}
      <section className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {uno.players.map((p) => {
          const isTurn = !isFinished && uno.currentTurnPlayerId === p.playerId;
          const isCatchable =
            !isFinished &&
            p.playerId !== playerId &&
            p.cardCount === 1 &&
            !p.calledUno;

          return (
            <div
              key={p.playerId}
              className={`flex items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#1E1E24] p-3 shadow-[3px_3px_0px_#1E1E24] ${
                isTurn
                  ? "bg-[#FFD166] text-[#1E1E24]"
                  : "bg-white text-[#1E1E24] dark:bg-[#1E2230] dark:text-[#F8F9FA]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {p.isBot && room.bot ? (
                  <BotFaceIcon
                    difficulty={room.bot.difficulty}
                    className="h-8 w-8 shrink-0"
                  />
                ) : (
                  <PlayerAvatarBadge
                    seed={p.playerId}
                    avatarId={p.avatarId}
                    avatarColor={p.avatarColor}
                    className="h-8 w-8 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold">
                    {p.displayName}
                    {p.playerId === playerId ? " (You)" : ""}
                  </p>
                  <p className="text-[11px] font-extrabold opacity-80">
                    {isTurn ? "Active Turn" : `${p.cardCount} cards`}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span className="font-display rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-2.5 py-1 text-xs font-extrabold text-[#1E1E24]">
                  {p.cardCount}
                </span>
                {p.calledUno && p.cardCount === 1 && (
                  <span className="rounded-lg border border-[#1E1E24] bg-[#06D6A0] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                    UNO!
                  </span>
                )}
                {isCatchable && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("stamp");
                      onCatchPlayer(p.playerId);
                    }}
                    className="nb-btn-sm animate-pulse rounded-xl bg-[#FF6B6B] px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24]"
                  >
                    Catch! (+2)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Center Draw + Discard Tabletop */}
      <section className="nb-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => {
                if (!isMyTurn) return;
                playSound("penClick");
                onDrawCard();
              }}
              className={`flex h-36 w-25 flex-col items-center justify-center rounded-2xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] text-[#FAF8F5] shadow-[4px_4px_0px_#FF595E] transition-transform duration-200 sm:h-40 sm:w-28 ${
                isMyTurn
                  ? "cursor-pointer hover:-translate-y-1.5"
                  : "cursor-not-allowed opacity-75"
              }`}
            >
              <div className="rotate-[-12deg] rounded-xl border-2 border-[#FFD166] bg-[#FF595E] px-3 py-1 font-display text-base font-extrabold text-white">
                KAGAZ
              </div>
              <span className="mt-2 text-[11px] font-extrabold text-[#FFD166]">
                {isMyTurn ? "TAP TO DRAW" : `${uno.drawPileCount} LEFT`}
              </span>
            </button>
            <span className="text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
              Draw Pile ({uno.drawPileCount})
            </span>
          </div>

          {/* Direction & Active Color Hub */}
          <div className="flex flex-col items-center gap-2.5 text-center">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-full border-[2.5px] border-[#1E1E24] shadow-[3px_3px_0px_#1E1E24] ${activeColorMeta.pill}`}
              aria-label={`Active color ${activeColorMeta.label}`}
            >
              <svg
                viewBox="0 0 36 36"
                className={`h-7 w-7 transition-transform duration-300 ${
                  uno.direction === -1 ? "-scale-x-100" : ""
                }`}
                aria-hidden="true"
              >
                <path
                  d="M27 15a9 9 0 1 0 2 6M22 15h6V9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-1 text-xs font-extrabold text-[#1E1E24]">
              {uno.direction === 1 ? "Clockwise" : "Reversed"}
            </span>

            {showCallUnoButton && (
              <button
                type="button"
                onClick={() => {
                  playSound("ding");
                  onCallUno();
                }}
                className="nb-btn animate-bounce rounded-2xl bg-[#FFD166] px-5 py-2.5 font-display text-base font-extrabold text-[#1E1E24]"
              >
                CALL UNO!
              </button>
            )}

            {catchablePlayers.map((target) => (
              <button
                key={target.playerId}
                type="button"
                onClick={() => {
                  playSound("stamp");
                  onCatchPlayer(target.playerId);
                }}
                className="nb-btn animate-pulse rounded-2xl bg-[#FF6B6B] px-4 py-2 text-xs font-extrabold text-[#1E1E24]"
              >
                Catch {target.displayName}! (+2)
              </button>
            ))}
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            <div className="rotate-3">
              <UnoPlayingCard card={uno.topCard} size="lg" />
            </div>
            <span className="text-xs font-extrabold text-[#4A4A55] dark:text-[#B8C0D4]">
              Top Discard
            </span>
          </div>
        </div>
      </section>

      {/* Player Fanned Hand */}
      {!isFinished && (
        <section className="nb-card rounded-3xl bg-white p-5 dark:bg-[#1E2230]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                Your Hand ({uno.myHand.length})
              </h3>
              {isMyTurn ? (
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Your Turn! Pick a highlighted card or Draw
                </span>
              ) : (
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-2.5 py-0.5 text-xs font-extrabold text-[#4A4A55] dark:bg-[#14161F] dark:text-[#B8C0D4]">
                  Waiting for{" "}
                  {uno.players.find(
                    (p) => p.playerId === uno.currentTurnPlayerId,
                  )?.displayName ?? "opponent"}
                  ...
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-center gap-2 pt-3 pb-2 sm:gap-2.5">
            {uno.myHand.map((card) => {
              const legal =
                isMyTurn &&
                isCardPlayableClient(card, uno.topCard, uno.activeColor);
              return (
                <UnoPlayingCard
                  key={card.id}
                  card={card}
                  playable={legal}
                  dimmed={isMyTurn && !legal}
                  onClick={() => handleCardClick(card)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Wild Color Picker Modal */}
      {pendingWildCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Wild Color"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="nb-card animate-kagaz-in w-full max-w-sm rounded-3xl bg-[#FAF8F5] p-6 text-center dark:bg-[#1E2230]">
            <h3 className="font-display text-xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Pick the Next Color!
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {(["red", "blue", "green", "yellow"] as UnoColor[]).map((col) => {
                const st = UNO_COLOR_STYLES[col];
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => handleChooseWildColor(col)}
                    style={{ backgroundColor: st.bg, color: st.text }}
                    className="nb-btn rounded-2xl py-4 font-display text-base font-extrabold"
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPendingWildCard(null)}
              className="mt-4 text-xs font-extrabold text-[#4A4A55] underline dark:text-[#B8C0D4]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* UNO Victory Modal */}
      {isFinished && (
        <section className="nb-card animate-kagaz-in mx-auto max-w-xl rounded-3xl bg-[#06D6A0] p-6 text-center text-[#1E1E24]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1E1E24] bg-white shadow-[3px_3px_0px_#1E1E24]">
            <TrophyDoodleIcon className="h-9 w-9" />
          </div>
          <h3 className="font-display mt-3 text-2xl font-bold">
            {winnerPlayer
              ? `${winnerPlayer.displayName} Emptied Their Hand!`
              : "UNO Match Over!"}
          </h3>
          <p className="mt-1 text-xs font-extrabold">
            {uno.lastEvent ?? "Everyone else counted remaining cards."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onPlayAgain();
                }}
                className="nb-btn rounded-2xl bg-[#FFD166] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                Play Again
              </button>
            )}
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onBackToLobby();
                }}
                className="nb-btn rounded-2xl bg-white px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                Back to Lobby
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
