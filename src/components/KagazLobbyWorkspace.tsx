"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BingoGameArena } from "@/components/BingoGameArena";
import { DotsBoxesArena } from "@/components/DotsBoxesArena";
import {
  BackArrowIcon,
  BotFaceIcon,
  CheckDoodleIcon,
  GameArtwork,
  KagazBrandMark,
  PlayerAvatarBadge,
  RoomCopyIcon,
  SoundToggleIcon,
} from "@/components/KagazIllustrations";
import { NpatGameArena } from "@/components/NpatGameArena";
import { ScribbleGameArena } from "@/components/ScribbleGameArena";
import { SpotlightCard } from "@/components/SpotlightCard";
import {
  playPlayfulChime,
  useDisplayNamePreference,
  useSoundPreference,
} from "@/hooks/useKagazPreferences";
import { useKagazRoomSocket } from "@/hooks/useKagazRoomSocket";
import { GAME_CATALOG, getGameById } from "@/lib/games";
import {
  gameIdSchema,
  type BotDifficulty,
  type GameId,
} from "@/types/kagaz";

const ONBOARDED_KEY = "kagaz_onboarded";

const BOT_TIERS: readonly {
  id: BotDifficulty;
  label: string;
  botName: string;
  bgActive: string;
}[] = [
  { id: "beginner", label: "Beginner", botName: "DoodleBot", bgActive: "bg-[#06D6A0]" },
  { id: "medium", label: "Medium", botName: "Sketchy", bgActive: "bg-[#FFD166]" },
  { id: "pro", label: "Pro", botName: "PaperChamp", bgActive: "bg-[#FF6B6B]" },
] as const;

/**
 * Main Game Lobby & Real-Time Room Workspace for Kagaz.
 */
export function KagazLobbyWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { savedDisplayName, persistDisplayName } = useDisplayNamePreference();
  const {
    playerId,
    connectionState,
    room,
    error,
    clearError,
    createRoom,
    joinRoom,
    toggleReady,
    selectGame,
    startMatch,
    setBotOpponent,
    returnToLobby,
    leaveRoom,
    enterBingoSetup,
    setBingoBoard,
    callBingoNumber,
    bingoPlayAgain,
    npatStopLetter,
    npatUpdateAnswers,
    npatFinishEarly,
    npatToggleApproval,
    npatNextRound,
    npatPlayAgain,
    subscribeScribbleCanvas,
    scribblePickWord,
    scribbleSendStroke,
    scribbleClearCanvas,
    scribbleSendChat,
    scribbleNextTurn,
    scribblePlayAgain,
    dotsDrawEdge,
    dotsPlayAgain,
  } = useKagazRoomSocket();

  const initialGameParam = searchParams.get("game");
  const initialRoomParam = (searchParams.get("room") ?? "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4);

  const parsedGame = gameIdSchema.safeParse(initialGameParam);
  const [selectedGame, setSelectedGame] = useState<GameId>(
    parsedGame.success ? parsedGame.data : "bingo",
  );
  const [displayName, setDisplayName] = useState(savedDisplayName);
  const [joinCode, setJoinCode] = useState(initialRoomParam);
  const [copiedState, setCopiedState] = useState<"none" | "code" | "link">(
    "none",
  );

  // Sync saved displayName cleanly after hydration if local input is still empty
  useEffect(() => {
    if (savedDisplayName && !displayName) {
      queueMicrotask(() => setDisplayName(savedDisplayName));
    }
  }, [savedDisplayName, displayName]);

  useEffect(() => {
    if (copiedState === "none") return;
    const timer = window.setTimeout(() => setCopiedState("none"), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedState]);

  const handleNameChange = (value: string) => {
    setDisplayName(value);
    persistDisplayName(value);
    if (error) clearError();
  };

  const handleCreateSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    playPlayfulChime("pop");
    createRoom(displayName, selectedGame);
  };

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    playPlayfulChime("pop");
    joinRoom(joinCode, displayName);
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedState("code");
      playPlayfulChime("ding");
    } catch {
      setCopiedState("none");
    }
  };

  const handleCopyInviteLink = async () => {
    if (!room) return;
    try {
      const inviteUrl = `${window.location.origin}/lobby?room=${room.code}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedState("link");
      playPlayfulChime("ding");
    } catch {
      setCopiedState("none");
    }
  };

  const handleResetOnboarding = () => {
    leaveRoom();
    try {
      window.localStorage.removeItem(ONBOARDED_KEY);
    } catch {
      // Ignore storage access issues
    }
    router.push("/");
  };

  const me = room?.players.find((p) => p.playerId === playerId) ?? null;
  const activeGame = getGameById(room ? room.gameId : selectedGame);
  const readyCount = room?.players.filter((p) => p.isReady).length ?? 0;
  const isSoloBotRoom = Boolean(
    room?.bot?.enabled && room.players.filter((p) => !p.isBot).length === 1,
  );
  const allReady = Boolean(
    room &&
      room.players.length >= 2 &&
      (readyCount === room.players.length || isSoloBotRoom),
  );

  return (
    <div className="kagaz-notebook-grid flex min-h-dvh flex-col overflow-x-clip text-[#1E1E24]">
      {/* Playful Ink-Bordered Header */}
      <header className="sticky top-0 z-30 flex min-h-18 w-full flex-wrap items-center justify-between gap-4 border-b-[2.5px] border-[#1E1E24] bg-white/95 px-4 py-2.5 sm:px-8">
        <div className="flex shrink-0 items-center gap-3">
          <KagazBrandMark className="h-9 w-9" />
          <div className="flex items-center gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-[#1E1E24]">
              Kagaz
            </span>
            <span className="hidden rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-[#1E1E24] uppercase sm:inline-block">
              Game Hub
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {room && (
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1.5 font-display text-xs font-bold tracking-wider text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]">
              <span>ROOM:</span>
              <span>{room.code}</span>
            </div>
          )}

          {/* Live WebSocket Status */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E1E24] px-3 py-1.5 text-xs font-extrabold shadow-[2px_2px_0px_#1E1E24] ${
              connectionState === "connected"
                ? "bg-[#06D6A0] text-[#1E1E24]"
                : "bg-[#FFD166] text-[#1E1E24]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full bg-[#1E1E24] ${
                connectionState === "connected" ? "" : "animate-pulse"
              }`}
            />
            <span>
              {connectionState === "connected"
                ? "Live Sync"
                : connectionState === "reconnecting"
                  ? "Reconnecting..."
                  : "Connecting..."}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={
              soundEnabled ? "Mute sound effects" : "Enable sound effects"
            }
            className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
          >
            <SoundToggleIcon enabled={soundEnabled} className="h-4 w-4" />
            <span className="hidden sm:inline">
              {soundEnabled ? "Sound On" : "Muted"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="nb-card animate-kagaz-in mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FF6B6B] px-5 py-3.5 text-sm font-bold text-[#1E1E24]"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={clearError}
              className="nb-btn-sm rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#1E1E24]"
            >
              Dismiss
            </button>
          </div>
        )}

        {!room ? (
          /* ================= DASHBOARD: CREATE / JOIN + 4 GAMES ================= */
          <div className="space-y-8">
            <section
              aria-label="Create or join a game room"
              className="nb-card-lg animate-kagaz-in rounded-3xl bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 border-b-[2.5px] border-[#1E1E24] pb-5">
                <div>
                  <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    Multiplayer Lobby
                  </span>
                  <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#1E1E24] sm:text-3xl">
                    Pick a paper game, or enter a room code
                  </h1>
                </div>

                {/* Display Name Field */}
                <div className="w-full sm:w-64">
                  <label
                    htmlFor="kagaz-display-name"
                    className="block text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase"
                  >
                    Display Name
                  </label>
                  <input
                    id="kagaz-display-name"
                    type="text"
                    maxLength={24}
                    value={displayName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Rachit"
                    className="nb-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm font-bold placeholder:text-[#7A7A86]"
                  />
                </div>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {/* Create Room Card */}
                <form
                  onSubmit={handleCreateSubmit}
                  className="nb-panel flex flex-col justify-between rounded-2xl bg-[#FFFDF7] p-5"
                >
                  <div>
                    <p className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
                      Create New Room
                    </p>
                    <div className="mt-3 flex items-center gap-3.5">
                      <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-1.5">
                        <GameArtwork
                          gameId={selectedGame}
                          className="h-12 w-12"
                        />
                      </div>
                      <div>
                        <p className="font-display text-lg font-bold text-[#1E1E24]">
                          {activeGame.title}
                        </p>
                        <p className="text-xs font-bold text-[#4A4A55]">
                          {activeGame.meta}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={connectionState !== "connected"}
                    className="nb-btn mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B6B] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                  >
                    <span>Create Room</span>
                    <span aria-hidden="true">-&gt;</span>
                  </button>
                </form>

                {/* Join Room Card */}
                <form
                  onSubmit={handleJoinSubmit}
                  className="nb-panel flex flex-col justify-between rounded-2xl bg-[#FFFDF7] p-5"
                >
                  <div>
                    <label
                      htmlFor="kagaz-join-code"
                      className="block text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase"
                    >
                      Join with 4-Letter Code
                    </label>
                    <input
                      id="kagaz-join-code"
                      type="text"
                      maxLength={4}
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(
                          e.target.value.toUpperCase().replace(/[^A-Z]/g, ""),
                        );
                        if (error) clearError();
                      }}
                      placeholder="ABCD"
                      className="nb-input font-display mt-3 w-full rounded-xl px-4 py-2 text-xl font-bold tracking-[0.35em] uppercase placeholder:tracking-[0.25em] placeholder:text-[#9A9AA6]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={connectionState !== "connected"}
                    className="nb-btn mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#06D6A0] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                  >
                    <span>Join Room</span>
                  </button>
                </form>
              </div>
            </section>

            {/* 4-Game Spotlight Dashboard */}
            <section aria-label="Game catalog">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#1E1E24]">
                  Select Game for New Room
                </h2>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1 text-xs font-extrabold text-[#1E1E24]">
                  Active pick: {activeGame.title}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {GAME_CATALOG.map((game) => (
                  <SpotlightCard
                    key={game.id}
                    title={game.title}
                    subtitle={game.tagline}
                    meta={game.meta}
                    accent={game.accent}
                    selected={selectedGame === game.id}
                    mascot={
                      <GameArtwork gameId={game.id} className="h-18 w-18" />
                    }
                    onClick={() => {
                      playPlayfulChime("pop");
                      setSelectedGame(game.id);
                    }}
                  />
                ))}
              </div>
            </section>
          </div>
        ) : room.status === "bingo_setup" ||
          room.status === "bingo_playing" ||
          room.status === "bingo_finished" ? (
          <BingoGameArena
            room={room}
            playerId={playerId}
            onSetBoard={setBingoBoard}
            onToggleReady={toggleReady}
            onCallNumber={callBingoNumber}
            onPlayAgain={bingoPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "npat_letter" ||
          room.status === "npat_writing" ||
          room.status === "npat_scoring" ||
          room.status === "npat_finished" ? (
          <NpatGameArena
            room={room}
            playerId={playerId}
            onStopLetter={npatStopLetter}
            onUpdateAnswers={npatUpdateAnswers}
            onFinishEarly={npatFinishEarly}
            onToggleApproval={npatToggleApproval}
            onNextRound={npatNextRound}
            onPlayAgain={npatPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "scribble_choosing" ||
          room.status === "scribble_drawing" ||
          room.status === "scribble_turn_end" ||
          room.status === "scribble_finished" ? (
          <ScribbleGameArena
            room={room}
            playerId={playerId}
            subscribeCanvas={subscribeScribbleCanvas}
            onPickWord={scribblePickWord}
            onSendStroke={scribbleSendStroke}
            onClearCanvas={scribbleClearCanvas}
            onSendChat={scribbleSendChat}
            onNextTurn={scribbleNextTurn}
            onPlayAgain={scribblePlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "dots_playing" ||
          room.status === "dots_finished" ? (
          <DotsBoxesArena
            room={room}
            playerId={playerId}
            onDrawEdge={dotsDrawEdge}
            onPlayAgain={dotsPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "staging" ? (
          /* ================= MATCH STAGING SHELL (DOTS & BOXES COMING SOON) ================= */
          <section
            aria-label="Match staging shell"
            className="nb-card-lg animate-kagaz-in mx-auto max-w-2xl rounded-3xl bg-white p-6 text-center sm:p-8"
          >
            <div className="mx-auto inline-flex rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-3">
              <GameArtwork gameId={room.gameId} className="h-16 w-16" />
            </div>
            <p className="mt-4 inline-block rounded-full border-2 border-[#1E1E24] bg-[#06D6A0] px-3 py-1 text-xs font-extrabold text-[#1E1E24] uppercase">
              Room {room.code} · All {room.players.length} Players Ready
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-[#1E1E24]">
              {activeGame.title} Arena
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed font-medium text-[#3F3F46]">
              Multiplayer lobby sync is verified for all connected players. Game
              rules for {activeGame.title} are queued up next.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              {room.players.map((p) => (
                <span
                  key={p.playerId}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#1E1E24]"
                >
                  <PlayerAvatarBadge seed={p.playerId} className="h-5 w-5" />
                  <span>
                    {p.displayName}
                    {p.isHost ? " (Host)" : ""}
                  </span>
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {me?.isHost ? (
                <button
                  type="button"
                  onClick={returnToLobby}
                  className="nb-btn inline-flex items-center gap-2 rounded-xl bg-[#FFD166] px-5 py-2.5 text-sm font-extrabold text-[#1E1E24]"
                >
                  <BackArrowIcon className="h-4 w-4" />
                  <span>Back to Room Lobby</span>
                </button>
              ) : (
                <p className="text-xs font-bold text-[#4A4A55]">
                  Waiting for host to return to lobby...
                </p>
              )}
              <button
                type="button"
                onClick={leaveRoom}
                className="nb-btn rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-[#1E1E24]"
              >
                Leave Room
              </button>
            </div>
          </section>
        ) : (
          /* ================= ACTIVE ROOM WAITING LOBBY ================= */
          <div className="space-y-6">
            {/* Room Code & Invite Strip */}
            <section className="nb-card-lg animate-kagaz-in rounded-3xl bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-2">
                    <GameArtwork gameId={room.gameId} className="h-14 w-14" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
                        Room Code
                      </span>
                      <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
                        {readyCount}/{room.players.length} Ready
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-3">
                      <h1 className="font-display text-3xl font-bold tracking-[0.18em] text-[#1E1E24] sm:text-4xl">
                        {room.code}
                      </h1>
                      <span className="rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-xs font-extrabold text-white">
                        {activeGame.title}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {me?.isHost && (
                    <button
                      type="button"
                      aria-pressed={Boolean(room.bot?.enabled)}
                      onClick={() => {
                        playPlayfulChime("pop");
                        setBotOpponent(
                          !room.bot?.enabled,
                          room.bot?.difficulty ?? "medium",
                        );
                      }}
                      className={`nb-btn-sm inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold text-[#1E1E24] ${
                        room.bot?.enabled ? "bg-[#06D6A0]" : "bg-[#FAF8F5]"
                      }`}
                    >
                      <BotFaceIcon
                        difficulty={room.bot?.difficulty ?? "medium"}
                        className="h-4 w-4"
                      />
                      <span>
                        {room.bot?.enabled ? "Play vs Bot: ON" : "Play vs Bot"}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-[#FFD166] px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    <RoomCopyIcon
                      copied={copiedState === "code"}
                      className="h-4 w-4"
                    />
                    <span>
                      {copiedState === "code" ? "Copied Code" : "Copy Code"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    <RoomCopyIcon
                      copied={copiedState === "link"}
                      className="h-4 w-4"
                    />
                    <span>
                      {copiedState === "link"
                        ? "Copied Invite"
                        : "Copy Invite Link"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={leaveRoom}
                    className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-3.5 py-2 text-xs font-extrabold text-[#1E1E24]"
                  >
                    Leave Room
                  </button>
                </div>
              </div>

              {/* Bot Difficulty Selector Pills */}
              {room.bot?.enabled && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-[2.5px] border-[#1E1E24] pt-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase">
                      Bot Difficulty:
                    </span>
                    <span className="text-xs font-extrabold text-[#1E1E24]">
                      {room.bot.name}
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Bot difficulty tier"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {BOT_TIERS.map((tier) => {
                      const active = room.bot?.difficulty === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          aria-pressed={active}
                          disabled={!me?.isHost}
                          onClick={() => {
                            playPlayfulChime("pop");
                            setBotOpponent(true, tier.id);
                          }}
                          className={`nb-btn-sm inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-[#1E1E24] ${
                            active ? tier.bgActive : "bg-white"
                          }`}
                        >
                          <BotFaceIcon
                            difficulty={tier.id}
                            className="h-5 w-5"
                          />
                          <span>
                            {tier.label} ({tier.botName})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Two-Column Room Body: Player Roster + Game Switcher */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Connected Players Roster */}
              <section
                aria-label="Players in room"
                className="nb-card animate-kagaz-in flex flex-col justify-between rounded-3xl bg-white p-6 lg:col-span-5"
              >
                <div>
                  <div className="flex items-center justify-between border-b-[2.5px] border-[#1E1E24] pb-3">
                    <h2 className="font-display text-lg font-bold text-[#1E1E24]">
                      Players ({room.players.length}/{activeGame.maxPlayers})
                    </h2>
                    <span className="text-xs font-bold text-[#4A4A55]">
                      Min {activeGame.minPlayers} to start
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    {room.players.map((player) => {
                      const isMe = player.playerId === playerId;
                      return (
                        <li
                          key={player.playerId}
                          className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#1E1E24] bg-[#FAF8F5] px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {player.isBot && room.bot ? (
                              <BotFaceIcon
                                difficulty={room.bot.difficulty}
                                className="h-7 w-7 shrink-0"
                              />
                            ) : (
                              <PlayerAvatarBadge
                                seed={player.playerId}
                                className="h-7 w-7 shrink-0"
                              />
                            )}
                            <span className="truncate text-sm font-extrabold text-[#1E1E24]">
                              {player.displayName}
                            </span>
                            {isMe && (
                              <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                                You
                              </span>
                            )}
                            {player.isHost && (
                              <span className="rounded-md border border-[#1E1E24] bg-[#118AB2] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                Host
                              </span>
                            )}
                            {player.isBot && (
                              <span className="rounded-md border border-[#1E1E24] bg-[#06D6A0] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E1E24]">
                                Bot
                              </span>
                            )}
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#1E1E24] px-2.5 py-0.5 text-[11px] font-extrabold ${
                              player.isReady
                                ? "bg-[#06D6A0] text-[#1E1E24]"
                                : "bg-white text-[#4A4A55]"
                            }`}
                          >
                            {player.isReady && (
                              <CheckDoodleIcon className="h-3.5 w-3.5" />
                            )}
                            <span>{player.isReady ? "Ready" : "Waiting"}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Ready & Launch Actions */}
                <div className="mt-6 space-y-3 border-t-[2.5px] border-[#1E1E24] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      playPlayfulChime("pop");
                      toggleReady();
                    }}
                    className={`nb-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-[#1E1E24] ${
                      me?.isReady ? "bg-[#06D6A0]" : "bg-[#FFD166]"
                    }`}
                  >
                    {me?.isReady && <CheckDoodleIcon className="h-4 w-4" />}
                    <span>
                      {me?.isReady ? "Ready (Click to Unready)" : "Ready Up"}
                    </span>
                  </button>

                  {me?.isHost ? (
                    room.gameId === "bingo" ? (
                      <button
                        type="button"
                        onClick={() => {
                          playPlayfulChime("ding");
                          enterBingoSetup();
                        }}
                        disabled={room.players.length < 2}
                        className="nb-btn w-full rounded-xl bg-[#FF6B6B] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                      >
                        {room.players.length < 2
                          ? "Waiting for 1 more player..."
                          : "Start 5x5 Bingo Setup ->"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playPlayfulChime("ding");
                          startMatch();
                        }}
                        disabled={!allReady}
                        className="nb-btn w-full rounded-xl bg-[#FF6B6B] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                      >
                        {allReady
                          ? `Launch ${activeGame.title} ->`
                          : room.players.length < 2
                            ? "Waiting for 1 more player..."
                            : "Waiting for all players to ready up..."}
                      </button>
                    )
                  ) : (
                    <p className="text-center text-xs font-bold text-[#4A4A55]">
                      {room.gameId === "bingo"
                        ? "Host can start 5x5 Bingo setup once 2 or more players join."
                        : "Host can launch once 2 or more players are ready."}
                    </p>
                  )}
                </div>
              </section>

              {/* Host Game Picker / Room Game Cards */}
              <section
                aria-label="Room game selection"
                className="space-y-3 lg:col-span-7"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#1E1E24]">
                    {me?.isHost
                      ? "Switch Game (Host Control)"
                      : "Selected Room Game"}
                  </h2>
                  {!me?.isHost && (
                    <span className="rounded-lg border-2 border-[#1E1E24] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#4A4A55]">
                      Synced by host
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {GAME_CATALOG.map((game) => (
                    <SpotlightCard
                      key={game.id}
                      title={game.title}
                      subtitle={game.subtitle}
                      meta={game.meta}
                      accent={game.accent}
                      selected={room.gameId === game.id}
                      mascot={
                        <GameArtwork gameId={game.id} className="h-16 w-16" />
                      }
                      onClick={() => {
                        if (me?.isHost) {
                          playPlayfulChime("pop");
                          selectGame(game.id);
                        }
                      }}
                    />
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Tabletop Footer with Onboarding Reset */}
      <footer className="mt-auto border-t-[2.5px] border-[#1E1E24] bg-white/95">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-[#4A4A55] sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span>Kagaz Multiplayer Party Hub</span>
            <span aria-hidden="true">|</span>
            <span>Real-Time WebSocket Rooms</span>
          </div>

          <button
            type="button"
            onClick={handleResetOnboarding}
            className="nb-btn-sm rounded-xl bg-[#FFD166] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
          >
            Reset Intro / Onboarding
          </button>
        </div>
      </footer>
    </div>
  );
}
