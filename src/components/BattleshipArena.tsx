"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameArenaShell, type ArenaLogEntry } from "@/components/GameArenaShell";
import { CheckDoodleIcon } from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { BattleshipShipPlacement, RoomSnapshot } from "@/types/kagaz";

interface BattleshipArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSetFleet: (ships: BattleshipShipPlacement[]) => void;
  onToggleReady: () => void;
  onFireShot: (cellIdx: number) => void;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
  onSetBotDifficulty?: (difficulty: "beginner" | "medium" | "pro") => void;
}

const FLEET_SPECS: readonly {
  id: BattleshipShipPlacement["id"];
  name: string;
  length: number;
}[] = [
  { id: "cruiser", name: "Carrier", length: 4 },
  { id: "submarine", name: "Submarine", length: 3 },
  { id: "destroyer", name: "Destroyer", length: 3 },
  { id: "patrol", name: "Patrol Boat", length: 2 },
] as const;

const GRID_COLS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const HULL_FILL: Record<BattleshipShipPlacement["id"], string> = {
  cruiser: "#4B5563",
  submarine: "#F59E0B",
  destroyer: "#118AB2",
  patrol: "#06D6A0",
};

function generateRandomFleetClient(): BattleshipShipPlacement[] {
  const occupied = new Set<number>();
  const ships: BattleshipShipPlacement[] = [];

  for (const spec of FLEET_SPECS) {
    let placed = false;
    for (let attempt = 0; attempt < 200; attempt++) {
      const horiz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horiz ? 8 : 8 - spec.length + 1));
      const c = Math.floor(Math.random() * (horiz ? 8 - spec.length + 1 : 8));
      const cells: number[] = [];
      let clash = false;
      for (let i = 0; i < spec.length; i++) {
        const cell = (r + (horiz ? 0 : i)) * 8 + (c + (horiz ? i : 0));
        if (occupied.has(cell)) {
          clash = true;
          break;
        }
        cells.push(cell);
      }
      if (!clash) {
        cells.forEach((cell) => occupied.add(cell));
        ships.push({
          id: spec.id,
          name: spec.name,
          length: spec.length,
          cells,
        });
        placed = true;
        break;
      }
    }
    if (!placed) return generateRandomFleetClient();
  }
  return ships;
}

/**
 * Hand drawn naval silhouettes: each ship class has its own hull shape.
 */
function ShipSilhouette({
  id,
  horizontal,
}: {
  id: BattleshipShipPlacement["id"];
  horizontal: boolean;
}) {
  const fill = HULL_FILL[id];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-full w-full"
      style={{ transform: horizontal ? undefined : "rotate(90deg)" }}
      aria-hidden="true"
    >
      <g
        fill={fill}
        stroke="#1E1E24"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {id === "cruiser" && (
          <>
            <path d="M6 56 L10 34 H84 L96 56 L88 74 H16 Z" />
            <rect x="30" y="20" width="26" height="14" rx="2" fill="#1E1E24" />
            <path d="M62 30 h14" stroke="#FAF8F5" strokeWidth="4" />
          </>
        )}
        {id === "submarine" && (
          <>
            <path d="M8 54 C22 42 74 42 92 54 C74 66 22 66 8 54 Z" />
            <rect x="40" y="26" width="14" height="20" rx="3" fill="#1E1E24" />
            <path d="M47 26 v-10" stroke="#1E1E24" strokeWidth="4" />
          </>
        )}
        {id === "destroyer" && (
          <>
            <path d="M6 60 L18 40 H74 L94 60 L80 72 H20 Z" />
            <rect x="34" y="26" width="18" height="16" rx="2" fill="#1E1E24" />
            <path d="M52 26 l12 -8" stroke="#1E1E24" strokeWidth="4" />
          </>
        )}
        {id === "patrol" && (
          <>
            <path d="M10 58 L26 40 H70 L90 58 L70 70 H26 Z" />
            <circle cx="48" cy="52" r="7" fill="#1E1E24" />
          </>
        )}
      </g>
    </svg>
  );
}

function CompassRose() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
      <circle cx="20" cy="20" r="15" fill="#FAF8F5" stroke="#1E1E24" strokeWidth="2.5" />
      <path d="M20 7 L24 20 L20 33 L16 20 Z" fill="#118AB2" stroke="#1E1E24" strokeWidth="1.6" />
      <path d="M7 20 L20 16 L33 20 L20 24 Z" fill="#FFD166" stroke="#1E1E24" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * Grid Battleship with a hide-fleet radar cover, custom ship art,
 * and lively bomb, splash and hit animations.
 */
export function BattleshipArena({
  room,
  playerId,
  onSetFleet,
  onToggleReady,
  onFireShot,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
  onSetBotDifficulty,
}: BattleshipArenaProps) {
  const bs = room.battleship;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isSetup = room.status === "battleship_setup";
  const isPlaying = room.status === "battleship_playing";
  const isFinished = room.status === "battleship_finished";
  const isMyTurn = isPlaying && bs?.currentTurnPlayerId === playerId;

  const [horizontal, setHorizontal] = useState(true);
  const [hideFleet, setHideFleet] = useState(false);
  const [mobileBoard, setMobileBoard] = useState<"enemy" | "mine">("enemy");
  const [selectedShipId, setSelectedShipId] =
    useState<BattleshipShipPlacement["id"]>("cruiser");
  const [shotFx, setShotFx] = useState<{
    cellIdx: number;
    hit: boolean;
    mine: boolean;
    sunkShipName: string | null;
    id: number;
  } | null>(null);
  const lastShotKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const shot = bs?.lastShot;
    if (!shot) return;
    const key = `${shot.byPlayerId}:${shot.cellIdx}:${shot.hit}`;
    if (lastShotKeyRef.current === key) return;
    lastShotKeyRef.current = key;
    playSound(shot.hit ? "hit" : "miss");
    setShotFx({
      cellIdx: shot.cellIdx,
      hit: shot.hit,
      mine: shot.byPlayerId === playerId,
      sunkShipName: shot.sunkShipName,
      id: Date.now(),
    });
    const timer = window.setTimeout(() => setShotFx(null), 1500);
    return () => window.clearTimeout(timer);
  }, [bs?.lastShot, playerId]);

  const wonEffectPlayedRef = useRef(false);
  useEffect(() => {
    if (isFinished && !wonEffectPlayedRef.current) {
      wonEffectPlayedRef.current = true;
      playSound("victoryChord");
    } else if (!isFinished) {
      wonEffectPlayedRef.current = false;
    }
  }, [isFinished]);

  const myFleet = useMemo(() => bs?.myFleet ?? [], [bs?.myFleet]);
  const myFleetCellMap = useMemo(() => {
    const map = new Map<number, BattleshipShipPlacement>();
    for (const ship of myFleet) {
      for (const c of ship.cells) map.set(c, ship);
    }
    return map;
  }, [myFleet]);

  const placedIds = new Set(myFleet.map((s) => s.id));
  const activeSpec =
    FLEET_SPECS.find((s) => s.id === selectedShipId && !placedIds.has(s.id)) ??
    FLEET_SPECS.find((s) => !placedIds.has(s.id)) ??
    null;

  if (!bs) return null;

  const handleSetupCellClick = (cellIdx: number) => {
    if (!isSetup || me?.isReady) return;
    const existingShip = myFleetCellMap.get(cellIdx);
    if (existingShip) {
      playSound("penClick");
      onSetFleet(myFleet.filter((s) => s.id !== existingShip.id));
      setSelectedShipId(existingShip.id);
      return;
    }

    if (!activeSpec) return;
    const r = Math.floor(cellIdx / 8);
    const c = cellIdx % 8;
    const cells: number[] = [];
    for (let i = 0; i < activeSpec.length; i++) {
      const nr = r + (horizontal ? 0 : i);
      const nc = c + (horizontal ? i : 0);
      if (nr >= 8 || nc >= 8) return;
      const nCell = nr * 8 + nc;
      if (myFleetCellMap.has(nCell)) return;
      cells.push(nCell);
    }

    playSound("stamp");
    onSetFleet([
      ...myFleet,
      {
        id: activeSpec.id,
        name: activeSpec.name,
        length: activeSpec.length,
        cells,
      },
    ]);
  };

  const myHitsSet = new Set(bs.myHitsOnEnemy);
  const myMissesSet = new Set(bs.myMissesOnEnemy);
  const enemySunkSet = new Set(bs.enemySunkShips.flatMap((s) => s.cells));
  const enemyShotsSet = new Set(bs.enemyShotsOnMe);

  const log: ArenaLogEntry[] = bs.lastShot
    ? [
        {
          id: `${bs.lastShot.cellIdx}-${bs.lastShot.byPlayerId}-${bs.lastShot.coord}`,
          label: `${bs.lastShot.byDisplayName} at ${bs.lastShot.coord}`,
          detail: bs.lastShot.sunkShipName
            ? `Sunk ${bs.lastShot.sunkShipName}!`
            : bs.lastShot.hit
              ? "Hit"
              : "Splash",
        },
      ]
    : [];

  const renderLabels = () => (
    <div className="mb-0.5 grid grid-cols-8 gap-0.5 text-center font-display text-[9px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
      {GRID_COLS.map((col) => (
        <span key={col}>{col}</span>
      ))}
    </div>
  );

  const enemyGrid = (
    <div
      key={`enemy-${shotFx?.id ?? 0}`}
      className={`relative ${shotFx?.hit && shotFx.mine ? "animate-board-shake" : ""}`}
    >
      {renderLabels()}
      <div className="relative grid aspect-square w-full grid-cols-8 grid-rows-8 gap-0.5 rounded-xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] p-0.5">
        {Array.from({ length: 64 }, (_, cellIdx) => {
          const r = Math.floor(cellIdx / 8);
          const c = cellIdx % 8;
          const isHit = myHitsSet.has(cellIdx);
          const isMiss = myMissesSet.has(cellIdx);
          const isSunk = enemySunkSet.has(cellIdx);
          const canFire = isMyTurn && !isHit && !isMiss;
          const fxHere = shotFx?.cellIdx === cellIdx && shotFx.mine;

          return (
            <button
              key={cellIdx}
              type="button"
              disabled={!canFire}
              onClick={() => {
                if (!canFire) return;
                playSound("penClick");
                onFireShot(cellIdx);
              }}
              aria-label={`Enemy cell ${GRID_COLS[c]}${r + 1}`}
              className={`relative flex min-h-0 min-w-0 items-center justify-center overflow-visible rounded border-2 text-[9px] font-extrabold transition ${
                isSunk
                  ? "border-[#1E1E24] bg-[#FF6B6B] text-[#1E1E24]"
                  : isHit
                    ? "border-[#1E1E24] bg-[#FB923C] text-[#1E1E24]"
                    : isMiss
                      ? "border-[#1E1E24]/30 bg-[#DBEAFE] text-[#118AB2] dark:bg-[#11131B] dark:text-[#7DD3FC]"
                      : canFire
                        ? "cursor-pointer border-[#1E1E24]/30 bg-[#E0F2FE] hover:bg-[#FFD166] dark:border-[#F8F9FA]/20 dark:bg-[#192F3D] dark:hover:bg-[#118AB2]"
                        : "border-[#1E1E24]/20 bg-[#E0F2FE]/70 dark:border-[#F8F9FA]/15 dark:bg-[#192F3D]/70"
              }`}
            >
              {isHit && (
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M4 4 L20 20 M20 4 L4 20" stroke="#1E1E24" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
              {isMiss && (
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="6" fill="none" stroke="#118AB2" strokeWidth="2.5" />
                </svg>
              )}

              {fxHere && (
                <span className="pointer-events-none absolute inset-0 z-30">
                  <span
                    className="animate-bomb-arc absolute inset-0 flex items-center justify-center"
                    style={
                      {
                        "--bomb-dx": "-90px",
                        "--bomb-dy": "150px",
                      } as React.CSSProperties
                    }
                  >
                    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                      <circle cx="16" cy="19" r="9" fill="#1E1E24" stroke="#FAF8F5" strokeWidth="2" />
                      <path d="M20 10 q4 -5 8 -3" fill="none" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </span>

                  {shotFx.hit ? (
                    <>
                      <span className="animate-hit-starburst absolute inset-0 flex items-center justify-center">
                        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
                          <path
                            d="M24 2 L29 17 L44 12 L33 24 L44 36 L29 31 L24 46 L19 31 L4 36 L15 24 L4 12 L19 17 Z"
                            fill="#FFD166"
                            stroke="#1E1E24"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      <span className="animate-smoke-rise absolute inset-x-0 -top-3 flex justify-center">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                          <circle cx="9" cy="15" r="4" fill="#CBD5E1" stroke="#1E1E24" strokeWidth="1.6" />
                          <circle cx="15" cy="11" r="5" fill="#E2E8F0" stroke="#1E1E24" strokeWidth="1.6" />
                        </svg>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="animate-splash-ring absolute inset-0 rounded-full border-[3px] border-[#118AB2]" />
                      <span
                        className="animate-splash-ring absolute inset-0 rounded-full border-2 border-[#7DD3FC]"
                        style={{ animationDelay: "160ms" }}
                      />
                    </>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {shotFx?.sunkShipName && shotFx.mine && (
        <span className="animate-uno-busted font-display absolute top-1/2 left-1/2 z-40 -translate-x-1/2 rounded-lg border-[3px] border-[#1E1E24] bg-[#FF6B6B] px-3 py-1 text-lg font-extrabold text-[#1E1E24] shadow-[4px_4px_0_#1E1E24]">
          SUNK!
        </span>
      )}
    </div>
  );

  const renderOwnGrid = (interactive: boolean) => (
    <div className="relative">
      {renderLabels()}
      <div
        className={`relative grid aspect-square w-full grid-cols-8 grid-rows-8 gap-0.5 rounded-xl border-[2.5px] border-[#1E1E24] bg-[#1E1E24] p-0.5 ${
          shotFx?.hit && !shotFx.mine ? "animate-board-shake" : ""
        }`}
      >
        {Array.from({ length: 64 }, (_, cellIdx) => {
          const r = Math.floor(cellIdx / 8);
          const c = cellIdx % 8;
          const hasShip = myFleetCellMap.has(cellIdx);
          const wasShot = enemyShotsSet.has(cellIdx);
          const fxHere = shotFx?.cellIdx === cellIdx && !shotFx.mine;

          const content = (
            <>
              {wasShot && hasShip && (
                <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto h-3.5 w-3.5" aria-hidden="true">
                  <path d="M4 4 L20 20 M20 4 L4 20" stroke="#1E1E24" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
              {wasShot && !hasShip && (
                <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto h-3.5 w-3.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="6" fill="none" stroke="#118AB2" strokeWidth="2.5" />
                </svg>
              )}

              {fxHere && (
                <span className="pointer-events-none absolute inset-0 z-30">
                  <span
                    className="animate-bomb-arc absolute inset-0 flex items-center justify-center"
                    style={
                      {
                        "--bomb-dx": "90px",
                        "--bomb-dy": "-150px",
                      } as React.CSSProperties
                    }
                  >
                    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                      <circle cx="16" cy="19" r="9" fill="#1E1E24" stroke="#FAF8F5" strokeWidth="2" />
                      <path d="M20 10 q4 -5 8 -3" fill="none" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </span>
                  {shotFx.hit ? (
                    <span className="animate-hit-starburst absolute inset-0 flex items-center justify-center">
                      <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
                        <path
                          d="M24 2 L29 17 L44 12 L33 24 L44 36 L29 31 L24 46 L19 31 L4 36 L15 24 L4 12 L19 17 Z"
                          fill="#FF6B6B"
                          stroke="#1E1E24"
                          strokeWidth="2.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  ) : (
                    <>
                      <span className="animate-splash-ring absolute inset-0 rounded-full border-[3px] border-[#118AB2]" />
                      <span
                        className="animate-splash-ring absolute inset-0 rounded-full border-2 border-[#7DD3FC]"
                        style={{ animationDelay: "160ms" }}
                      />
                    </>
                  )}
                </span>
              )}
            </>
          );

          if (interactive) {
            return (
              <button
                key={cellIdx}
                type="button"
                disabled={me?.isReady}
                onClick={() => handleSetupCellClick(cellIdx)}
                aria-label={`Your sea ${GRID_COLS[c]}${r + 1}`}
                className={`relative min-h-0 min-w-0 rounded border-2 transition ${
                  hasShip
                    ? "border-[#1E1E24] bg-[#06D6A0]/25"
                    : "cursor-pointer border-[#1E1E24]/25 bg-[#E0F2FE] hover:bg-[#BAE6FD] dark:border-[#F8F9FA]/20 dark:bg-[#192F3D] dark:hover:bg-[#1E4054]"
                }`}
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={cellIdx}
              className={`relative min-h-0 min-w-0 rounded border-2 ${
                wasShot && hasShip
                  ? "border-[#1E1E24] bg-[#FF6B6B]"
                  : hasShip
                    ? "border-[#1E1E24] bg-[#06D6A0]/25"
                    : wasShot
                      ? "border-[#1E1E24]/30 bg-[#DBEAFE] dark:bg-[#11131B]"
                      : "border-[#1E1E24]/20 bg-[#E0F2FE] dark:border-[#F8F9FA]/15 dark:bg-[#192F3D]"
              }`}
            >
              {content}
            </div>
          );
        })}

        {!hideFleet &&
          myFleet.map((ship) => {
            const firstCell = ship.cells[0];
            const r = Math.floor(firstCell / 8);
            const c = firstCell % 8;
            const isHorizontal =
              ship.cells.length > 1 && ship.cells[1] === firstCell + 1;
            return (
              <div
                key={ship.id}
                className="pointer-events-none absolute z-20 p-[1px]"
                style={{
                  left: `${(c / 8) * 100}%`,
                  top: `${(r / 8) * 100}%`,
                  width: isHorizontal ? `${(ship.length / 8) * 100}%` : "12.5%",
                  height: isHorizontal ? "12.5%" : `${(ship.length / 8) * 100}%`,
                }}
                title={ship.name}
              >
                <ShipSilhouette id={ship.id} horizontal={isHorizontal} />
              </div>
            );
          })}

        {hideFleet && (
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-lg">
            <div className="absolute inset-0 bg-[#0B3B4A]/85" />
            <div className="animate-radar-sweep absolute inset-[-25%] origin-center">
              <div className="h-full w-full bg-[conic-gradient(from_0deg,rgba(6,214,160,0.55),rgba(6,214,160,0)_35%)]" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <CompassRose />
            </div>
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded border-2 border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[9px] font-extrabold text-[#1E1E24]">
              FLEET HIDDEN
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const stage = isSetup ? (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2">
      <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24]">
        {me?.isReady
          ? "Fleet locked. Waiting for the opponent."
          : activeSpec
            ? `Place ${activeSpec.name}: ${activeSpec.length} cells`
            : "All 4 ships placed. Hit Ready for Battle."}
      </span>
      <div className="w-full max-w-[min(420px,44dvh)]">{renderOwnGrid(true)}</div>
      <p className="text-[10px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
        Tap a placed ship to remove it. Use Rotate in the left rail.
      </p>
    </div>
  ) : (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 lg:flex-row lg:gap-3">
      {/* Segmented board switch for phones and tablets */}
      <div className="flex w-full max-w-[420px] gap-1 rounded-xl border-2 border-[#1E1E24] bg-white p-0.5 lg:hidden dark:bg-[#171A26]">
        {(
          [
            { id: "enemy", label: "Target Radar" },
            { id: "mine", label: "My Fleet" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={mobileBoard === tab.id}
            onClick={() => {
              playSound("penClick");
              setMobileBoard(tab.id);
            }}
            className={`min-h-10 flex-1 cursor-pointer rounded-lg px-2 py-1 text-[11px] font-extrabold ${
              mobileBoard === tab.id
                ? "bg-[#FFD166] text-[#1E1E24]"
                : "text-[#4A4A55] dark:text-[#B8C0D4]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        className={`w-full max-w-[min(520px,46dvh)] lg:max-w-[min(360px,44dvh)] ${
          mobileBoard === "enemy" ? "block" : "hidden"
        } lg:block`}
      >
        <div className="mb-1 flex items-center justify-between">
          <span className="font-display text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            Enemy Waters
          </span>
          <span
            className={`rounded border-2 border-[#1E1E24] px-1.5 py-0.5 text-[9px] font-extrabold text-[#1E1E24] ${
              isMyTurn ? "bg-[#06D6A0]" : "bg-[#FFD166]"
            }`}
          >
            {isFinished
              ? "Over"
              : isMyTurn
                ? "Fire!"
                : `${bs.opponentDisplayName ?? "Opponent"}'s turn`}
          </span>
        </div>
        {enemyGrid}
      </div>

      <div
        className={`w-full max-w-[min(520px,46dvh)] lg:max-w-[min(360px,44dvh)] ${
          mobileBoard === "mine" ? "block" : "hidden"
        } lg:block`}
      >
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className="font-display text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
            Your Fleet ({Math.max(0, 4 - bs.mySunkShips.length)}/4)
          </span>
          <button
            type="button"
            aria-pressed={hideFleet}
            onClick={() => {
              playSound("penClick");
              setHideFleet((prev) => !prev);
            }}
            className={`nb-btn-sm inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-extrabold text-[#1E1E24] ${
              hideFleet ? "bg-[#06D6A0]" : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-3 w-3" aria-hidden="true">
              {hideFleet ? (
                <>
                  <path d="M2 12c4-6 16-6 20 0-4 6-16 6-20 0Z" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="12" r="3" fill="currentColor" />
                </>
              ) : (
                <>
                  <path d="M2 12c4-6 16-6 20 0-4 6-16 6-20 0Z" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M4 20 L20 4" stroke="currentColor" strokeWidth="2" />
                </>
              )}
            </svg>
            {hideFleet ? "Hidden" : "Hide Fleet"}
          </button>
        </div>
        {renderOwnGrid(false)}
      </div>
    </div>
  );

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="battleship"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      onPlayAgain={onPlayAgain}
      onSetBotDifficulty={onSetBotDifficulty}
      turnPlayerId={bs.currentTurnPlayerId}
      stage={stage}
      log={log}
      logTitle="Shot Log"
      scoreRows={room.players.map((p) => ({
        playerId: p.playerId,
        label: `${p.displayName} ships afloat`,
        value: `${p.battleshipRemainingShips ?? 4}/4`,
      }))}
      utilities={
        isSetup ? (
          <>
            <button
              type="button"
              disabled={me?.isReady}
              onClick={() => {
                playSound("penClick");
                setHorizontal((h) => !h);
              }}
              className="nb-btn-sm w-full cursor-pointer rounded-lg bg-[#FFD166] px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24] disabled:opacity-50"
            >
              Rotate: {horizontal ? "Horizontal" : "Vertical"}
            </button>

            <ul className="space-y-1">
              {FLEET_SPECS.map((spec) => {
                const placed = placedIds.has(spec.id);
                const selected = activeSpec?.id === spec.id;
                return (
                  <li key={spec.id}>
                    <button
                      type="button"
                      disabled={me?.isReady}
                      onClick={() => {
                        playSound("penClick");
                        setSelectedShipId(spec.id);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg border-2 border-[#1E1E24] px-2 py-1 text-[10px] font-extrabold ${
                        placed
                          ? "bg-[#06D6A0] text-[#1E1E24]"
                          : selected
                            ? "bg-[#FFD166] text-[#1E1E24]"
                            : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                      }`}
                    >
                      <span>{spec.name}</span>
                      <span>{placed ? "Placed" : `${spec.length} cells`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={me?.isReady}
                onClick={() => {
                  playSound("ding");
                  onSetFleet(generateRandomFleetClient());
                }}
                className="nb-btn-sm flex-1 cursor-pointer rounded-lg bg-white px-1.5 py-1.5 text-[10px] font-extrabold text-[#1E1E24] disabled:opacity-50 dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                Randomize
              </button>
              <button
                type="button"
                disabled={me?.isReady || myFleet.length === 0}
                onClick={() => onSetFleet([])}
                className="nb-btn-sm flex-1 cursor-pointer rounded-lg bg-white px-1.5 py-1.5 text-[10px] font-extrabold text-[#1E1E24] disabled:opacity-50 dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                Clear
              </button>
            </div>

            <button
              type="button"
              disabled={myFleet.length !== 4}
              onClick={() => {
                playSound("penClick");
                onToggleReady();
              }}
              className={`nb-btn inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-extrabold text-[#1E1E24] disabled:opacity-50 ${
                me?.isReady ? "bg-[#06D6A0]" : "bg-[#FF6B6B]"
              }`}
            >
              {me?.isReady && <CheckDoodleIcon className="h-3.5 w-3.5" />}
              {me?.isReady ? "Ready (Unlock)" : "Ready for Battle"}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-pressed={hideFleet}
              onClick={() => {
                playSound("penClick");
                setHideFleet((prev) => !prev);
              }}
              className={`nb-btn-sm w-full cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-extrabold text-[#1E1E24] ${
                hideFleet ? "bg-[#06D6A0]" : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
              }`}
            >
              {hideFleet ? "Hide My Ships: ON" : "Hide My Ships: OFF"}
            </button>
            <p className="text-[10px] leading-snug font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
              Turn the radar cover on so nobody can peek at your fleet.
            </p>
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
              <span className="opacity-70">Enemy ships sunk</span>
              <span>{bs.enemySunkShips.length}/4</span>
            </div>
          </>
        )
      }
    />
  );
}
