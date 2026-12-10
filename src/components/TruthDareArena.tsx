"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import { GameArenaShell } from "@/components/GameArenaShell";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  PlayerAvatarBadge,
  TruthDareIllustration,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot, TruthDareVibe } from "@/types/kagaz";

interface TruthDareArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSetVibe: (vibe: TruthDareVibe) => void;
  onSetParticipants: (names: string[]) => void;
  onSpin: () => void;
  onPickCard: (kind: "truth" | "dare") => void;
  onAddCustom: (kind: "truth" | "dare", text: string) => void;
  onNextTurn: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const WHEEL_SLICE_COLORS = [
  "#FF6B6B",
  "#FFD166",
  "#06D6A0",
  "#118AB2",
  "#C084FC",
  "#FB923C",
  "#F472B6",
  "#34D399",
] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

/**
 * Interactive Truth or Dare Arena supporting Local Pass-and-Play and Online Rooms,
 * and Pass-and-Play wheel editing, with Spin the Pencil and 3D flippable cards.
 */
export function TruthDareArena({
  room,
  playerId,
  onSetVibe,
  onSetParticipants,
  onSpin,
  onPickCard,
  onAddCustom,
  onNextTurn,
  onBackToLobby,
  onLeaveRoom,
}: TruthDareArenaProps) {
  const td = room.truthdare;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const [rulesOpen, setRulesOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customKind, setCustomKind] = useState<"truth" | "dare">("truth");
  const [customText, setCustomText] = useState("");
  const [editPassPlay, setEditPassPlay] = useState(false);
  const [passPlayInput, setPassPlayInput] = useState(
    () => td?.participants.map((p) => p.name).join(", ") ?? "Player 1, Player 2",
  );
  const [isSpinningAnim, setIsSpinningAnim] = useState(false);
  const spinTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current !== null) {
        window.clearTimeout(spinTimeoutRef.current);
      }
    };
  }, []);

  if (!td) return null;

  const selectedPlayer =
    td.participants.find((p) => p.id === td.selectedParticipantId) ?? null;
  const card = td.currentCard;
  const isTruthFlipped = card?.kind === "truth";
  const isDareFlipped = card?.kind === "dare";

  const handleSpinClick = () => {
    playSound("ding");
    setIsSpinningAnim(true);
    onSpin();
    if (spinTimeoutRef.current !== null) {
      window.clearTimeout(spinTimeoutRef.current);
    }
    spinTimeoutRef.current = window.setTimeout(() => {
      spinTimeoutRef.current = null;
      setIsSpinningAnim(false);
      playSound("stamp");
    }, 1850);
  };

  const handleCustomSubmit = (event: FormEvent) => {
    event.preventDefault();
    const clean = customText.trim();
    if (clean.length < 3) return;
    playSound("stamp");
    onAddCustom(customKind, clean);
    setCustomText("");
    setCustomModalOpen(false);
  };

  const handleSavePassPlay = (event: FormEvent) => {
    event.preventDefault();
    const names = passPlayInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (names.length < 2) return;
    playSound("penClick");
    onSetParticipants(names);
    setEditPassPlay(false);
  };

  const count = Math.max(1, td.participants.length);
  const sliceDeg = 360 / count;

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="truthdare"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      stage={
        <div className="arena-scroll [&>section:first-of-type]:hidden flex h-full w-full items-center justify-center overflow-y-auto">
      {/* Top Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#FF6B6B]/20 p-1">
              <TruthDareIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Truth or Dare
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                {td.customQueueCount > 0 && (
                  <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                    {td.customQueueCount} Custom Queued
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HowToPlayButton
              open={rulesOpen}
              onToggle={() => setRulesOpen((prev) => !prev)}
            />
            {me?.isHost && (
              <button
                type="button"
                onClick={onBackToLobby}
                className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                <BackArrowIcon className="h-3.5 w-3.5" />
                <span>Back to Lobby</span>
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
        gameId="truthdare"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Controls Strip: Chill vs Chaotic Vibe + Write Custom Prompt + Pass-and-Play */}
      <section className="nb-panel animate-kagaz-in flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
            Vibe:
          </span>
          {(["chill", "chaotic"] as const).map((vibe) => {
            const active = td.vibe === vibe;
            return (
              <button
                key={vibe}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  playSound("penClick");
                  onSetVibe(vibe);
                }}
                className={`nb-btn-sm rounded-xl px-3.5 py-1.5 text-xs font-extrabold uppercase ${
                  active
                    ? vibe === "chill"
                      ? "bg-[#06D6A0] text-[#1E1E24]"
                      : "bg-[#FF6B6B] text-[#1E1E24]"
                    : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                }`}
              >
                {vibe === "chill" ? "Chill" : "Chaotic"}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room.players.length === 1 && (
            <button
              type="button"
              onClick={() => {
                playSound("penClick");
                setPassPlayInput(td.participants.map((p) => p.name).join(", "));
                setEditPassPlay((prev) => !prev);
              }}
              className="nb-btn-sm rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
            >
              Pass-and-Play Names ({td.participants.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playSound("penClick");
              setCustomModalOpen((prev) => !prev);
            }}
            className="nb-btn-sm rounded-xl bg-[#FFD166] px-4 py-1.5 text-xs font-extrabold text-[#1E1E24]"
          >
            Write Custom Prompt
          </button>
        </div>
      </section>

      {editPassPlay && (
        <form
          onSubmit={handleSavePassPlay}
          className="nb-panel animate-kagaz-drawer flex flex-wrap items-center gap-2.5 rounded-2xl p-4"
        >
          <input
            type="text"
            value={passPlayInput}
            onChange={(e) => setPassPlayInput(e.target.value)}
            placeholder="Comma separated names (e.g. Alex, Maya, Sam)"
            className="nb-input min-w-[220px] flex-1 rounded-xl px-3.5 py-2 text-xs font-bold"
          />
          <button
            type="submit"
            className="nb-btn-sm rounded-xl bg-[#06D6A0] px-4 py-2 text-xs font-extrabold text-[#1E1E24]"
          >
            Update Wheel
          </button>
        </form>
      )}

      {customModalOpen && (
        <form
          onSubmit={handleCustomSubmit}
          aria-label="Write custom Truth or Dare prompt"
          className="nb-panel animate-kagaz-drawer space-y-3 rounded-2xl border-l-[6px] border-l-[#FFD166] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Queue a Custom Prompt for the Room
            </span>
            <div className="flex gap-2">
              {(["truth", "dare"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCustomKind(k)}
                  className={`nb-btn-sm rounded-lg px-3 py-1 text-xs font-extrabold uppercase ${
                    customKind === k
                      ? k === "truth"
                        ? "bg-[#118AB2] text-white"
                        : "bg-[#FF6B6B] text-[#1E1E24]"
                      : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <input
              id="truthdare-custom-input"
              type="text"
              maxLength={220}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder={`Write a custom ${customKind} prompt...`}
              className="nb-input min-w-[240px] flex-1 rounded-xl px-3.5 py-2.5 text-sm font-bold"
            />
            <button
              type="submit"
              disabled={customText.trim().length < 3}
              className="nb-btn rounded-xl bg-[#06D6A0] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
            >
              Add to Deck
            </button>
          </div>
        </form>
      )}

      {/* Main Arena: Left Spin the Pencil Wheel + Right 3D Truth/Dare Cards */}
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Spin the Pencil Wheel */}
        <section
          aria-label="Spin the Pencil Wheel"
          className="nb-card-lg animate-kagaz-in flex flex-col items-center rounded-3xl p-6 text-center lg:col-span-5"
        >
          <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
            {selectedPlayer
              ? isSpinningAnim
                ? "Spinning the Pencil..."
                : `Picked: ${selectedPlayer.name}!`
              : "Step 1: Spin the Pencil"}
          </span>

          <div className="relative mx-auto my-3 h-[min(16rem,40dvh)] w-[min(16rem,40dvh)] shrink-0 sm:my-5">
            <svg viewBox="0 0 240 240" className="h-full w-full drop-shadow-[4px_4px_0px_#1E1E24]">
              <circle
                cx="120"
                cy="120"
                r="112"
                fill="#FFFFFF"
                stroke="#1E1E24"
                strokeWidth="4"
              />
              {td.participants.map((pt, idx) => {
                const startAngle = idx * sliceDeg;
                const endAngle = (idx + 1) * sliceDeg;
                const midAngle = startAngle + sliceDeg / 2;
                const labelPos = polarToCartesian(120, 120, 72, midAngle);
                const sliceBg =
                  WHEEL_SLICE_COLORS[idx % WHEEL_SLICE_COLORS.length];

                return (
                  <g key={pt.id}>
                    <path
                      d={describeSlice(120, 120, 108, startAngle, endAngle)}
                      fill={sliceBg}
                      stroke="#1E1E24"
                      strokeWidth="2.5"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 4}
                      textAnchor="middle"
                      fill="#1E1E24"
                      fontSize="11"
                      fontWeight="900"
                    >
                      {pt.name.slice(0, 10)}
                    </text>
                  </g>
                );
              })}
              <circle
                cx="120"
                cy="120"
                r="16"
                fill="#FAF8F5"
                stroke="#1E1E24"
                strokeWidth="3"
              />
            </svg>

            {/* Spinning Wooden Pencil Pointer */}
            <div
              aria-hidden="true"
              style={{
                transform: `rotate(${td.spinAngleDeg}deg)`,
                transition:
                  "transform 1850ms cubic-bezier(0.16, 1, 0.3, 1)",
              }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <svg viewBox="0 0 60 150" className="h-36 w-14">
                <polygon
                  points="30,10 40,34 20,34"
                  fill="#FDE68A"
                  stroke="#1E1E24"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <polygon points="30,10 34,20 26,20" fill="#1E1E24" />
                <rect
                  x="20"
                  y="34"
                  width="20"
                  height="74"
                  fill="#FFD166"
                  stroke="#1E1E24"
                  strokeWidth="2.8"
                />
                <rect
                  x="20"
                  y="108"
                  width="20"
                  height="16"
                  rx="3"
                  fill="#FF6B6B"
                  stroke="#1E1E24"
                  strokeWidth="2.6"
                />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpinClick}
            className="nb-btn w-full max-w-xs rounded-2xl bg-[#FF6B6B] px-6 py-3.5 text-base font-extrabold text-[#1E1E24]"
          >
            {selectedPlayer ? "Spin Again!" : "Spin the Pencil"}
          </button>
        </section>

        {/* Right: Chunky 3D Flippable TRUTH & DARE Cards */}
        <section
          aria-label="Truth and Dare 3D Cards"
          className="space-y-4 lg:col-span-7"
        >
          <div className="nb-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2.5">
              {selectedPlayer && (
                <PlayerAvatarBadge
                  seed={selectedPlayer.id}
                  avatarId={selectedPlayer.avatarId}
                  avatarColor={selectedPlayer.avatarColor}
                  className="h-7 w-7"
                />
              )}
              <span className="font-display text-base font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                {selectedPlayer
                  ? `${selectedPlayer.name}'s Turn: Pick a 3D Card`
                  : "Spin the Pencil first, or preview a card below"}
              </span>
            </div>

            {card && (
              <button
                type="button"
                onClick={() => {
                  playSound("penClick");
                  onNextTurn();
                }}
                className="nb-btn-sm rounded-xl bg-[#06D6A0] px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24]"
              >
                Next Turn
              </button>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* TRUTH 3D FLIP CARD */}
            <button
              type="button"
              onClick={() => {
                playSound("stamp");
                onPickCard("truth");
              }}
              aria-label="Flip Truth Card"
              className="perspective-1000 group h-72 w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#118AB2]"
            >
              <div
                className={`preserve-3d relative h-full w-full ${
                  isTruthFlipped ? "rotate-y-180" : ""
                }`}
              >
                {/* Front Face */}
                <div className="backface-hidden nb-game-card absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-[#118AB2] p-6 text-center text-white">
                  <span className="rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-4 py-1 font-display text-3xl font-bold text-[#1E1E24]">
                    ?
                  </span>
                  <h2 className="font-display mt-4 text-3xl font-bold tracking-wider uppercase">
                    TRUTH
                  </h2>
                  <p className="mt-2 text-xs font-bold text-white/90">
                    Click to flip &amp; reveal prompt
                  </p>
                </div>

                {/* Back Face */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border-[3px] border-[#1E1E24] bg-white p-6 text-[#1E1E24] shadow-[6px_6px_0px_#118AB2] dark:bg-[#1E2230] dark:text-[#F8F9FA]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-xs font-extrabold text-white uppercase">
                      Truth · {td.vibe}
                    </span>
                    {card?.isCustom && card.authorName && (
                      <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                        By {card.authorName}
                      </span>
                    )}
                  </div>
                  <p className="font-display text-lg leading-snug font-bold">
                    {isTruthFlipped ? card.text : ""}
                  </p>
                  <span className="text-[11px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                    Tap card to draw another Truth
                  </span>
                </div>
              </div>
            </button>

            {/* DARE 3D FLIP CARD */}
            <button
              type="button"
              onClick={() => {
                playSound("stamp");
                onPickCard("dare");
              }}
              aria-label="Flip Dare Card"
              className="perspective-1000 group h-72 w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6B6B]"
            >
              <div
                className={`preserve-3d relative h-full w-full ${
                  isDareFlipped ? "rotate-y-180" : ""
                }`}
              >
                {/* Front Face */}
                <div className="backface-hidden nb-game-card absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-[#FF6B6B] p-6 text-center text-[#1E1E24]">
                  <span className="rounded-xl border-2 border-[#1E1E24] bg-white px-4 py-1 font-display text-3xl font-bold text-[#1E1E24]">
                    !
                  </span>
                  <h2 className="font-display mt-4 text-3xl font-bold tracking-wider uppercase">
                    DARE
                  </h2>
                  <p className="mt-2 text-xs font-extrabold text-[#1E1E24]/85">
                    Click to flip &amp; reveal challenge
                  </p>
                </div>

                {/* Back Face */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border-[3px] border-[#1E1E24] bg-white p-6 text-[#1E1E24] shadow-[6px_6px_0px_#FF6B6B] dark:bg-[#1E2230] dark:text-[#F8F9FA]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FF6B6B] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24] uppercase">
                      Dare · {td.vibe}
                    </span>
                    {card?.isCustom && card.authorName && (
                      <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                        By {card.authorName}
                      </span>
                    )}
                  </div>
                  <p className="font-display text-lg leading-snug font-bold">
                    {isDareFlipped ? card.text : ""}
                  </p>
                  <span className="text-[11px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                    Tap card to draw another Dare
                  </span>
                </div>
              </div>
            </button>
          </div>
        </section>
      </div>
        </div>
      }
    />
  );
}
