"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BotStatusBanner } from "@/components/BotStatusBanner";
import {
  GameRulesDrawer,
  HowToPlayButton,
  SessionLeaderboardStrip,
} from "@/components/GameRulesDrawer";
import {
  BackArrowIcon,
  BattleshipIllustration,
  BotFaceIcon,
  CheckDoodleIcon,
  PlayerAvatarBadge,
  TrophyDoodleIcon,
} from "@/components/KagazIllustrations";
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
}

const FLEET_SPECS: readonly {
  id: BattleshipShipPlacement["id"];
  name: string;
  length: number;
}[] = [
  { id: "cruiser", name: "Cruiser", length: 4 },
  { id: "submarine", name: "Submarine", length: 3 },
  { id: "destroyer", name: "Destroyer", length: 3 },
  { id: "patrol", name: "Patrol Boat", length: 2 },
] as const;

const GRID_COLS = ["A", "B", "C", "D", "E", "F", "G", "H"];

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
 * Interactive 8x8 Grid Battleship Arena covering:
 * - Fleet Setup Phase (manual horizontal/vertical ship placement + Randomize Fleet + Ready)
 * - Battle Phase (Enemy Radar firing grid vs Friendly Fleet view)
 * - 3-Tier Bot AI opponent support & Victory Modal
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
}: BattleshipArenaProps) {
  const bs = room.battleship;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const isSetup = room.status === "battleship_setup";
  const isPlaying = room.status === "battleship_playing";
  const isFinished = room.status === "battleship_finished";
  const isMyTurn = isPlaying && bs?.currentTurnPlayerId === playerId;

  const [horizontal, setHorizontal] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedShipId, setSelectedShipId] =
    useState<BattleshipShipPlacement["id"]>("cruiser");

  const lastShotKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const shot = bs?.lastShot;
    if (!shot) return;
    const key = `${shot.byPlayerId}:${shot.cellIdx}`;
    if (lastShotKeyRef.current === key) return;
    lastShotKeyRef.current = key;
    playSound(shot.hit ? "hit" : "miss");
  }, [bs?.lastShot]);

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

  const winners = room.players.filter((p) => bs.winnerIds.includes(p.playerId));
  const didIWin = bs.winnerIds.includes(playerId);

  return (
    <div className="space-y-5">
      {/* Top Status Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#F472B6]/25 p-1">
              <BattleshipIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Grid Battleship
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  {isSetup
                    ? `Setup: ${myFleet.length}/4 Ships Placed`
                    : `${bs.enemySunkShips.length}/4 Enemy Ships Sunk`}
                </span>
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
        gameId="battleship"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {isSetup ? (
        /* ================= SETUP PHASE: 8x8 FLEET PLACEMENT ================= */
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="nb-card-lg animate-kagaz-in rounded-3xl p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24]">
              <span>
                {me?.isReady
                  ? "Fleet locked! Waiting for opponent..."
                  : activeSpec
                    ? `Click 8x8 sea cell to place ${activeSpec.name} (${activeSpec.length} tiles)`
                    : "All 4 ships placed! Click Ready to begin battle."}
              </span>
              <button
                type="button"
                disabled={me?.isReady}
                onClick={() => setHorizontal((h) => !h)}
                className="nb-btn-sm rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24]"
              >
                Rotate: {horizontal ? "Horizontal" : "Vertical"}
              </button>
            </div>

            <div className="mx-auto max-w-[400px]">
              <div className="mb-1 grid grid-cols-9 gap-1 text-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                <span />
                {GRID_COLS.map((col) => (
                  <span key={col}>{col}</span>
                ))}
              </div>
              <div className="grid grid-cols-9 gap-1">
                {Array.from({ length: 8 }, (_, r) => (
                  <div key={r} className="contents">
                    <span className="flex items-center justify-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                      {r + 1}
                    </span>
                    {Array.from({ length: 8 }, (__, c) => {
                      const cellIdx = r * 8 + c;
                      const hasShip = myFleetCellMap.has(cellIdx);
                      return (
                        <button
                          key={cellIdx}
                          type="button"
                          disabled={me?.isReady}
                          onClick={() => handleSetupCellClick(cellIdx)}
                          aria-label={`Your sea ${GRID_COLS[c]}${r + 1}`}
                          className={`aspect-square rounded-md border-2 transition ${
                            hasShip
                              ? "border-[#1E1E24] bg-[#06D6A0]"
                              : "border-[#1E1E24]/25 bg-[#E0F2FE] hover:bg-[#BAE6FD] dark:border-[#F8F9FA]/20 dark:bg-[#192F3D] dark:hover:bg-[#1E4054]"
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <aside className="nb-card space-y-4 rounded-3xl p-5 lg:col-span-5">
            <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
              Your Fleet (4 Ships)
            </h2>
            <ul className="space-y-2">
              {FLEET_SPECS.map((spec) => {
                const placed = placedIds.has(spec.id);
                const selected = activeSpec?.id === spec.id;
                return (
                  <li key={spec.id}>
                    <button
                      type="button"
                      disabled={me?.isReady}
                      onClick={() => setSelectedShipId(spec.id)}
                      className={`flex w-full items-center justify-between rounded-xl border-2 border-[#1E1E24] px-3.5 py-2 text-xs font-extrabold ${
                        placed
                          ? "bg-[#06D6A0] text-[#1E1E24]"
                          : selected
                            ? "bg-[#FFD166] text-[#1E1E24]"
                            : "nb-panel"
                      }`}
                    >
                      <span>{spec.name}</span>
                      <span>
                        {spec.length} cells {placed ? "(Placed)" : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={me?.isReady}
                onClick={() => {
                  playSound("ding");
                  onSetFleet(generateRandomFleetClient());
                }}
                className="nb-btn-sm flex-1 rounded-xl bg-[#FFD166] px-3.5 py-2.5 text-xs font-extrabold text-[#1E1E24]"
              >
                Randomize Fleet
              </button>
              <button
                type="button"
                disabled={me?.isReady || myFleet.length === 0}
                onClick={() => onSetFleet([])}
                className="nb-btn-sm rounded-xl bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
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
              className={`nb-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-extrabold text-[#1E1E24] ${
                me?.isReady ? "bg-[#06D6A0]" : "bg-[#FF6B6B]"
              }`}
            >
              {me?.isReady && <CheckDoodleIcon className="h-4 w-4" />}
              <span>{me?.isReady ? "Ready (Unlock)" : "Ready for Battle"}</span>
            </button>
          </aside>
        </div>
      ) : (
        /* ================= BATTLE PHASE: DUAL 8x8 RADAR GRIDS ================= */
        <div className="space-y-4">
          {bs.lastShot && (
            <div
              className={`nb-panel rounded-xl px-4 py-2 text-center text-xs font-extrabold ${
                bs.lastShot.hit ? "bg-[#FF6B6B] text-[#1E1E24]" : ""
              }`}
            >
              {bs.lastShot.byDisplayName} fired at{" "}
              <span className="font-display">{bs.lastShot.coord}</span>:{" "}
              {bs.lastShot.sunkShipName
                ? `DIRECT HIT! Sunk ${bs.lastShot.sunkShipName}!`
                : bs.lastShot.hit
                  ? "HIT!"
                  : "Splash (Miss)"}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Enemy Waters (Fire Here) */}
            <section className="nb-card-lg rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  Enemy Waters (Fire Here)
                </h2>
                <span
                  className={`rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-xs font-extrabold ${
                    isMyTurn
                      ? "bg-[#06D6A0] text-[#1E1E24]"
                      : "bg-[#FFD166] text-[#1E1E24]"
                  }`}
                >
                  {isFinished
                    ? "Battle Over"
                    : isMyTurn
                      ? "Your Turn to Fire!"
                      : `${bs.opponentDisplayName ?? "Opponent"}'s Turn`}
                </span>
              </div>

              <div className="mx-auto max-w-[380px]">
                <div className="mb-1 grid grid-cols-9 gap-1 text-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  <span />
                  {GRID_COLS.map((col) => (
                    <span key={col}>{col}</span>
                  ))}
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {Array.from({ length: 8 }, (_, r) => (
                    <div key={r} className="contents">
                      <span className="flex items-center justify-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                        {r + 1}
                      </span>
                      {Array.from({ length: 8 }, (__, c) => {
                        const cellIdx = r * 8 + c;
                        const isHit = myHitsSet.has(cellIdx);
                        const isMiss = myMissesSet.has(cellIdx);
                        const isSunk = enemySunkSet.has(cellIdx);
                        const canFire = isMyTurn && !isHit && !isMiss;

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
                            className={`font-display flex aspect-square items-center justify-center rounded-md border-2 text-xs font-bold transition ${
                              isSunk
                                ? "border-[#1E1E24] bg-[#FF6B6B] text-[#1E1E24]"
                                : isHit
                                  ? "border-[#1E1E24] bg-[#FB923C] text-[#1E1E24]"
                                  : isMiss
                                    ? "border-[#1E1E24]/30 bg-white text-[#4A4A55] dark:bg-[#11131B] dark:text-[#94A3B8]"
                                    : canFire
                                      ? "border-[#1E1E24]/30 bg-[#E0F2FE] hover:bg-[#FFD166] dark:border-[#F8F9FA]/20 dark:bg-[#192F3D] dark:hover:bg-[#118AB2]"
                                      : "border-[#1E1E24]/20 bg-[#E0F2FE]/70 dark:border-[#F8F9FA]/15 dark:bg-[#192F3D]/70"
                            }`}
                          >
                            {isHit ? "X" : isMiss ? "o" : ""}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Your Fleet Grid */}
            <section className="nb-card rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  Your Fleet ({Math.max(0, 4 - bs.mySunkShips.length)}/4 Afloat)
                </h2>
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  {room.players.map((p) => (
                    <span
                      key={p.playerId}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1E1E24] bg-[#FAF8F5] px-2 py-0.5 text-[#1E1E24] dark:bg-[#14161F] dark:text-[#F8F9FA]"
                    >
                      {p.isBot && room.bot ? (
                        <BotFaceIcon
                          difficulty={room.bot.difficulty}
                          className="h-4 w-4"
                        />
                      ) : (
                        <PlayerAvatarBadge
                          seed={p.playerId}
                          avatarId={p.avatarId}
                          avatarColor={p.avatarColor}
                          className="h-4 w-4"
                        />
                      )}
                      <span>
                        {p.displayName}: {p.battleshipRemainingShips ?? 4}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="mx-auto max-w-[380px]">
                <div className="mb-1 grid grid-cols-9 gap-1 text-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  <span />
                  {GRID_COLS.map((col) => (
                    <span key={col}>{col}</span>
                  ))}
                </div>
                <div className="grid grid-cols-9 gap-1">
                  {Array.from({ length: 8 }, (_, r) => (
                    <div key={r} className="contents">
                      <span className="flex items-center justify-center font-display text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                        {r + 1}
                      </span>
                      {Array.from({ length: 8 }, (__, c) => {
                        const cellIdx = r * 8 + c;
                        const hasShip = myFleetCellMap.has(cellIdx);
                        const wasShot = enemyShotsSet.has(cellIdx);
                        return (
                          <div
                            key={cellIdx}
                            className={`font-display flex aspect-square items-center justify-center rounded-md border-2 text-xs font-bold ${
                              hasShip && wasShot
                                ? "border-[#1E1E24] bg-[#FF6B6B] text-[#1E1E24]"
                                : hasShip
                                  ? "border-[#1E1E24] bg-[#06D6A0] text-[#1E1E24]"
                                  : wasShot
                                    ? "border-[#1E1E24]/30 bg-white text-[#4A4A55] dark:bg-[#11131B] dark:text-[#94A3B8]"
                                    : "border-[#1E1E24]/20 bg-[#E0F2FE] dark:border-[#F8F9FA]/15 dark:bg-[#192F3D]"
                            }`}
                          >
                            {hasShip && wasShot ? "X" : wasShot ? "o" : ""}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {isFinished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Battleship Final Winner"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]/60 p-4"
        >
          <div className="nb-card-lg animate-kagaz-modal w-full max-w-md rounded-3xl p-6 text-center sm:p-7">
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <TrophyDoodleIcon className="h-10 w-10" />
            </div>
            <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              {didIWin
                ? "Victory at Sea!"
                : `${winners[0]?.displayName ?? "Opponent"} Sunk Your Fleet!`}
            </h2>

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
                className="nb-btn flex-1 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
