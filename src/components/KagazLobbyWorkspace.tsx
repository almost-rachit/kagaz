"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BattleshipArena } from "@/components/BattleshipArena";
import { BingoGameArena } from "@/components/BingoGameArena";
import { ChessGameArena } from "@/components/ChessGameArena";
import { ContactGameArena } from "@/components/ContactGameArena";
import { DotsBoxesArena } from "@/components/DotsBoxesArena";
import { SessionLeaderboardStrip } from "@/components/GameRulesDrawer";
import {
  AVATAR_COUNT,
  AVATAR_INK_COLORS,
  BackArrowIcon,
  BotFaceIcon,
  CheckDoodleIcon,
  DOODLE_AVATAR_NAMES,
  GameArtwork,
  KagazBrandMark,
  PaperCrownIcon,
  PlayerAvatarBadge,
  RoomCopyIcon,
  SoundToggleIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
} from "@/components/KagazIllustrations";
import { JustChatArena } from "@/components/JustChatArena";
import { NpatGameArena } from "@/components/NpatGameArena";
import { ScribbleGameArena } from "@/components/ScribbleGameArena";
import { SpotlightCard } from "@/components/SpotlightCard";
import { TeacherPreviewModal } from "@/components/TeacherPreviewModal";
import { TruthDareArena } from "@/components/TruthDareArena";
import { UltimateTttArena } from "@/components/UltimateTttArena";
import { UnoGameArena } from "@/components/UnoGameArena";
import { WordBombArena } from "@/components/WordBombArena";
import { WordleArena } from "@/components/WordleArena";
import {
  refreshPreferenceStores,
  useAvatarPreference,
  useBotDifficultyPreference,
  useDisplayNamePreference,
  usePlayModePreference,
  useSoundPreference,
  useThemePreference,
} from "@/hooks/useKagazPreferences";
import { useKagazRoomSocket } from "@/hooks/useKagazRoomSocket";
import { GAME_CATALOG, getGameById } from "@/lib/games";
import { playSound } from "@/lib/soundEngine";
import {
  gameIdSchema,
  type BotDifficulty,
  type ChessTimeControl,
  type GameId,
} from "@/types/kagaz";

const ONBOARDED_KEY = "kagaz_onboarded";

const CHESS_CLOCK_PRESETS: readonly {
  id: ChessTimeControl;
  label: string;
}[] = [
  { id: "bullet", label: "Bullet (1+0)" },
  { id: "blitz", label: "Blitz (3+2)" },
  { id: "rapid", label: "Rapid (10+0)" },
  { id: "untimed", label: "No Timer" },
] as const;

const DEFAULT_DOODLE_NAMES = [
  "DoodleFox",
  "SketchOwl",
  "InkPanda",
  "PaperTiger",
  "NotebookCat",
] as const;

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
  const { isDark, toggleTheme } = useThemePreference();
  const { soundEnabled, toggleSound } = useSoundPreference();
  const { savedDisplayName, persistDisplayName } = useDisplayNamePreference();
  const { avatarId, avatarColor, setAvatar, cycleAvatar } =
    useAvatarPreference();
  const { playMode, setPlayMode, togglePlayMode } = usePlayModePreference();
  const { botDifficulty, setBotDifficulty } = useBotDifficultyPreference();
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const {
    playerId,
    room,
    error,
    clearError,
    createRoom,
    joinRoom,
    updateProfile,
    toggleReady,
    selectGame,
    startMatch,
    setBotOpponent,
    setUnoBotCount,
    setTttVariant,
    setChessTimeControl,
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
    wordbombSubmit,
    wordbombPlayAgain,
    utttPlayMove,
    utttPlayAgain,
    battleshipSetFleet,
    battleshipFire,
    battleshipPlayAgain,
    justchatSend,
    justchatReact,
    justchatTyping,
    wordleGuess,
    wordleHint,
    wordlePlayAgain,
    truthdareSetVibe,
    truthdareSetParticipants,
    truthdareSpin,
    truthdarePickCard,
    truthdareAddCustom,
    truthdareNextTurn,
    contactSetWord,
    contactSubmitClue,
    contactTrigger,
    contactWordmasterGuess,
    contactCrackSecret,
    contactSurrender,
    contactPlayAgain,
    unoPlayCard,
    unoDrawCard,
    unoCallUno,
    unoCatch,
    unoPlayAgain,
    chessMove,
    chessOfferDraw,
    chessRespondDraw,
    chessResign,
    chessPlayAgain,
  } = useKagazRoomSocket({ autoConnect: playMode === "online" });

  const initialGameParam = searchParams.get("game");
  const initialRoomParam = (searchParams.get("room") ?? "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4);

  const parsedGame = gameIdSchema.safeParse(initialGameParam);
  const initialIsTeacherPreview =
    parsedGame.success && parsedGame.data === "guessteacher";
  const [selectedGame, setSelectedGame] = useState<GameId>(
    parsedGame.success && !initialIsTeacherPreview ? parsedGame.data : "bingo",
  );
  const [teacherModalOpen, setTeacherModalOpen] = useState(
    initialIsTeacherPreview,
  );
  // Start empty on both server and client, then fill from localStorage after
  // mount. This keeps the first client render identical to the server HTML.
  const [displayName, setDisplayName] = useState("");
  const [joinCode, setJoinCode] = useState(initialRoomParam);
  const [copiedState, setCopiedState] = useState<"none" | "code" | "link">(
    "none",
  );

  // Saved theme, mode, avatar and name live in localStorage only, so refresh the
  // stores once after hydration to show them without a reload.
  useEffect(() => {
    refreshPreferenceStores();
  }, []);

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

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 4200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const prevViewModeRef = useRef<string>("lobby");
  useEffect(() => {
    const viewMode = !room || room.status === "lobby" ? "lobby" : "arena";
    if (prevViewModeRef.current !== viewMode) {
      prevViewModeRef.current = viewMode;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [room]);

  const handleNameChange = (value: string) => {
    setDisplayName(value);
    persistDisplayName(value);
    if (error) clearError();
  };

  const handleCreateSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    playSound("penClick");
    createRoom(displayName, selectedGame, avatarId, avatarColor, {
      autoBot: playMode === "offline",
      botDifficulty,
      useLocalEngine: playMode === "offline",
    });
  };

  const resolvePlayerName = () => {
    if (displayName.trim()) return displayName.trim();
    const fallbackIdx =
      playerId.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
      DEFAULT_DOODLE_NAMES.length;
    const fallbackName = DEFAULT_DOODLE_NAMES[fallbackIdx];
    handleNameChange(fallbackName);
    return fallbackName;
  };

  // One click starts a bot match: no room code, no ready step, no second screen.
  // Wordle is pure Solo offline and Truth or Dare is local pass-and-play, so
  // neither one spawns a bot opponent.
  const startBotGame = (gameId: GameId) => {
    setSelectedGame(gameId);
    playSound("ding");
    const soloOnly = gameId === "wordle" || gameId === "truthdare";
    createRoom(resolvePlayerName(), gameId, avatarId, avatarColor, {
      autoBot: !soloOnly,
      botDifficulty,
      autoStart: true,
      useLocalEngine: true,
      tttVariant: "classic",
    });
  };

  const handleCardDoubleClick = (game: (typeof GAME_CATALOG)[number]) => {
    if (game.underConstruction) {
      playSound("penClick");
      setTeacherModalOpen(true);
      return;
    }

    if (playMode === "offline" && game.id === "justchat") {
      playSound("miss");
      setToastMsg(
        "Switch to Online (Friends) mode in the top bar to open Just Chat with friends!",
      );
      return;
    }

    if (playMode === "offline") {
      startBotGame(game.id);
      return;
    }

    setSelectedGame(game.id);
    playSound("ding");
    createRoom(resolvePlayerName(), game.id, avatarId, avatarColor);
  };

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    playSound("penClick");
    joinRoom(joinCode, displayName, avatarId, avatarColor);
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedState("code");
      playSound("ding");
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
      playSound("ding");
    } catch {
      setCopiedState("none");
    }
  };

  const handleGoHome = () => {
    playSound("penClick");
    clearError();
    setToastMsg(null);
    setAvatarPickerOpen(false);
    setTeacherModalOpen(false);
    leaveRoom();
    if (searchParams.toString().length > 0) {
      router.replace("/lobby");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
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
  const inArena = Boolean(
    room && room.status !== "lobby" && room.status !== "staging",
  );
  const minReq = activeGame.minPlayers;
  const allReady = Boolean(
    room &&
      room.players.length >= minReq &&
      (readyCount === room.players.length ||
        isSoloBotRoom ||
        (minReq === 1 && room.players.length === 1)),
  );

  return (
    <div className="kagaz-notebook-grid flex min-h-dvh flex-col overflow-x-clip text-[#1E1E24] dark:text-[#F8F9FA]">
      {/* Playful Ink-Bordered Header */}
      <header className="safe-top sticky top-0 z-30 w-full border-b-[2.5px] border-[#1E1E24] bg-white/95 dark:border-[#F8F9FA]/25 dark:bg-[#1E2230]/95">
        <div className="mx-auto flex min-h-16 w-full max-w-[1600px] items-center justify-between gap-2 px-3 py-1.5 sm:px-6">
        <button
          type="button"
          onClick={handleGoHome}
          aria-label="Return to Kagaz Game Hub home"
          title="Return to Game Hub"
          className="group flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-1.5 py-1 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-rotate-1 hover:scale-[1.03] active:scale-[0.98]"
        >
          <KagazBrandMark className="h-9 w-9 transition-transform duration-200 group-hover:-rotate-6" />
          <div className="flex items-center gap-2.5">
            <span className="font-display text-2xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
              Kagaz
            </span>
            <span className="hidden rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-[#1E1E24] uppercase sm:inline-block">
              Game Hub
            </span>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {room && !room.bot?.enabled && (
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1.5 font-display text-xs font-bold tracking-wider text-[#1E1E24] shadow-[2px_2px_0px_#1E1E24]">
              <span>ROOM:</span>
              <span>{room.code}</span>
            </div>
          )}

          {/* Interactive Online (Friends) / Offline (Bot) Global Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = togglePlayMode();
                setToastMsg(null);
                if (room && room.status === "lobby" && me?.isHost) {
                  setBotOpponent(next === "offline", botDifficulty);
                }
              }}
              aria-pressed={playMode === "offline"}
              title="Click to switch between Friends and Bot mode"
              className={`nb-btn-sm inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#1E1E24] sm:px-3 ${
                playMode === "offline" ? "bg-[#FF6B6B]" : "bg-[#06D6A0]"
              }`}
            >
              {playMode === "offline" ? (
                <BotFaceIcon difficulty={botDifficulty} className="h-4 w-4" />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 animate-pulse rounded-full border border-[#1E1E24] bg-[#10B981]"
                />
              )}
              <span className="hidden sm:inline">
                {playMode === "offline" ? "Offline (Bot)" : "Online (Friends)"}
              </span>
              <span className="sm:hidden">
                {playMode === "offline" ? "Bot" : "Friends"}
              </span>
            </button>

            {playMode === "offline" && (
              <div
                role="group"
                aria-label="Global bot difficulty"
                className="hidden items-center gap-1 rounded-xl border-2 border-[#1E1E24] bg-white p-0.5 shadow-[2px_2px_0px_#1E1E24] md:inline-flex dark:bg-[#171A26]"
              >
                {BOT_TIERS.map((tier) => {
                  const active = botDifficulty === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playSound("penClick");
                        setBotDifficulty(tier.id);
                        if (room && room.status === "lobby" && me?.isHost) {
                          setBotOpponent(true, tier.id);
                        }
                      }}
                      className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors duration-150 ${
                        active
                          ? `${tier.bgActive} border border-[#1E1E24] text-[#1E1E24]`
                          : "text-[#4A4A55] hover:bg-[#FAF8F5] dark:text-[#B8C0D4] dark:hover:bg-[#1E2230]"
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sun / Moon Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-[#FFD166] px-3 py-1.5 text-xs font-extrabold text-[#1E1E24]"
          >
            {isDark ? (
              <ThemeSunIcon className="h-4 w-4" />
            ) : (
              <ThemeMoonIcon className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isDark ? "Light" : "Dark"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={
              soundEnabled ? "Mute sound effects" : "Enable sound effects"
            }
            className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
          >
            <SoundToggleIcon enabled={soundEnabled} className="h-4 w-4" />
            <span className="hidden sm:inline">
              {soundEnabled ? "Sound On" : "Muted"}
            </span>
          </button>
        </div>
        </div>

        {/* Compact bot tier row for phones and small tablets */}
        {playMode === "offline" && (
          <div className="mx-auto flex w-full max-w-[1600px] items-center gap-1 px-3 pb-1.5 md:hidden">
            <span className="text-[10px] font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
              Bot
            </span>
            {BOT_TIERS.map((tier) => {
              const active = botDifficulty === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    playSound("penClick");
                    setBotDifficulty(tier.id);
                    if (room && room.status === "lobby" && me?.isHost) {
                      setBotOpponent(true, tier.id);
                    }
                  }}
                  className={`flex-1 cursor-pointer rounded-lg border-2 border-[#1E1E24] px-1 py-1 text-[10px] font-extrabold text-[#1E1E24] ${
                    active
                      ? tier.bgActive
                      : "bg-white dark:bg-[#171A26] dark:text-[#F8F9FA]"
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main
        className={
          inArena
            ? "w-full flex-1 px-2 py-2 sm:px-3 sm:py-3"
            : "safe-bottom mx-auto w-full max-w-[1600px] flex-1 px-3 py-6 sm:px-6 sm:py-8"
        }
      >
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

        {/* Helpful Mode Toast Alert (e.g. Just Chat offline reminder) */}
        {toastMsg && (
          <div
            role="status"
            className="nb-card animate-kagaz-in mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFD166] px-5 py-3.5 text-sm font-bold text-[#1E1E24]"
          >
            <p>{toastMsg}</p>
            <div className="flex flex-wrap items-center gap-2">
              {playMode === "offline" && (
                <button
                  type="button"
                  onClick={() => {
                    playSound("penClick");
                    setPlayMode("online");
                    setToastMsg(null);
                  }}
                  className="nb-btn-sm rounded-xl bg-[#06D6A0] px-3 py-1 text-xs font-extrabold text-[#1E1E24]"
                >
                  Switch to Online
                </button>
              )}
              <button
                type="button"
                onClick={() => setToastMsg(null)}
                className="nb-btn-sm rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-[#1E1E24]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!room ? (
          /* ================= DASHBOARD: CREATE / JOIN + 7 GAMES ================= */
          <div className="space-y-8">
            <section
              aria-label="Create or join a game room"
              className="nb-card-lg animate-kagaz-in rounded-3xl p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 border-b-[2.5px] border-[#1E1E24] pb-5 dark:border-[#F8F9FA]/25">
                <div>
                  <span className="inline-block rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    {playMode === "offline" ? "Bot Practice" : "Multiplayer Lobby"}
                  </span>
                  <h1 className="text-fluid-title font-display mt-2 font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                    {playMode === "offline"
                      ? "Pick a game and play vs the bot"
                      : "Pick a paper game, or enter a room code"}
                  </h1>
                </div>

                {/* Display Name & Quick Doodle Avatar Picker */}
                <div className="w-full sm:w-auto sm:min-w-[300px]">
                  <label
                    htmlFor="kagaz-display-name"
                    className="block text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase dark:text-[#F8F9FA]"
                  >
                    Avatar &amp; Display Name
                  </label>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSound("penClick");
                        setAvatarPickerOpen((prev) => !prev);
                      }}
                      aria-expanded={avatarPickerOpen}
                      aria-label="Pick doodle avatar and ink color"
                      title="Click to choose your doodle avatar and ink border color"
                      className="nb-btn-sm relative inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1.5 dark:bg-[#11131B]"
                    >
                      <PlayerAvatarBadge
                        seed={playerId}
                        avatarId={avatarId}
                        avatarColor={avatarColor}
                        className="h-9 w-9"
                      />
                    </button>
                    <input
                      id="kagaz-display-name"
                      type="text"
                      maxLength={24}
                      value={displayName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Rachit"
                      className="nb-input w-full rounded-xl px-3.5 py-2.5 text-sm font-bold placeholder:text-[#7A7A86] dark:placeholder:text-[#94A3B8]"
                    />
                  </div>
                </div>
              </div>

              {/* Inline Doodle Avatar (8) & Ink Border Color (5) Picker */}
              {avatarPickerOpen && (
                <div
                  aria-label="Quick doodle avatar picker"
                  className="nb-panel animate-kagaz-drawer mt-4 rounded-2xl p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold tracking-wide text-[#1E1E24] uppercase dark:text-[#F8F9FA]">
                      Pick Your Doodle Buddy ({DOODLE_AVATAR_NAMES[avatarId]})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAvatarPickerOpen(false)}
                      className="nb-btn-sm rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                    >
                      Done
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {Array.from({ length: AVATAR_COUNT }, (_, idx) => {
                      const active = avatarId === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            playSound("penClick");
                            setAvatar(idx, avatarColor);
                          }}
                          aria-pressed={active}
                          aria-label={`Select ${DOODLE_AVATAR_NAMES[idx]} avatar`}
                          className={`nb-tile rounded-xl border-2 border-[#1E1E24] p-1 ${
                            active
                              ? "bg-[#FFD166] shadow-[3px_3px_0px_#1E1E24]"
                              : "bg-white dark:bg-[#171A26]"
                          }`}
                        >
                          <PlayerAvatarBadge
                            seed={playerId}
                            avatarId={idx}
                            avatarColor={avatarColor}
                            className="h-9 w-9"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#1E1E24]/20 pt-3 dark:border-[#F8F9FA]/20">
                    <span className="text-[11px] font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                      Ink Border:
                    </span>
                    {AVATAR_INK_COLORS.map((swatch, cIdx) => {
                      const active = avatarColor === cIdx;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => {
                            playSound("penClick");
                            setAvatar(avatarId, cIdx);
                          }}
                          aria-pressed={active}
                          aria-label={`Select ${swatch.label}`}
                          title={swatch.label}
                          className={`nb-tile h-7 w-7 rounded-full border-[2.5px] border-[#1E1E24] ${
                            active
                              ? "scale-110 ring-2 ring-[#FFD166] ring-offset-2"
                              : ""
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {playMode === "online" ? (
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                {/* Create Room Card */}
                <form
                  onSubmit={handleCreateSubmit}
                  className="nb-panel flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <p className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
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
                        <p className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                          {activeGame.title}
                        </p>
                        <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                          {activeGame.meta}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="nb-btn mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF6B6B] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                  >
                    <span>Create Room</span>
                    <span aria-hidden="true">-&gt;</span>
                  </button>
                </form>

                {/* Join Room Card */}
                <form
                  onSubmit={handleJoinSubmit}
                  className="nb-panel flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <label
                      htmlFor="kagaz-join-code"
                      className="block font-display text-xs font-bold tracking-[0.14em] text-[#1E1E24] uppercase dark:text-[#F8F9FA]"
                    >
                      4-LETTER CODE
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
                      placeholder="Enter room code..."
                      className="mt-2.5 w-full rounded-xl border-[2.5px] border-[#1E1E24] bg-[#FFFFFF] px-4 py-3 font-mono text-lg font-extrabold tracking-[0.26em] text-[#1E1E24] uppercase caret-[#D94E2A] shadow-[3px_3px_0px_#1E1E24] transition placeholder:text-sm placeholder:font-bold placeholder:tracking-normal placeholder:normal-case placeholder:text-[#64748B] focus:ring-4 focus:ring-[#118AB2]/30 focus:outline-none dark:border-[#94A3B8] dark:bg-[#11131B] dark:text-[#F8F9FA] dark:caret-[#FFD166] dark:shadow-[3px_3px_0px_#090A0F] dark:placeholder:text-[#94A3B8] dark:focus:border-[#06D6A0] dark:focus:ring-[#06D6A0]/35"
                    />
                  </div>

                  <button
                    type="submit"
                    className="nb-btn mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#06D6A0] px-4 py-3 text-sm font-extrabold text-[#1E1E24]"
                  >
                    <span>Join Room</span>
                  </button>
                </form>
                </div>
              ) : (
                <div className="mt-6 nb-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
                  <div className="flex items-center gap-3.5">
                    <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-1.5">
                      <GameArtwork gameId={selectedGame} className="h-12 w-12" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                        {activeGame.title}
                      </p>
                      <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                        {selectedGame === "wordle"
                          ? "Solo puzzle: your secret word, streaks and hints."
                          : selectedGame === "truthdare"
                            ? "Local pass-and-play: add friend names and spin together."
                            : `Vs ${botDifficulty} bot. Starts at once, no room code.`}
                      </p>
                    </div>
                  </div>

                  {selectedGame === "justchat" ? (
                    <p className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                      Just Chat needs Friends mode. Pick another game.
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startBotGame(selectedGame)}
                      className="nb-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF6B6B] px-6 py-3 text-sm font-extrabold text-[#1E1E24]"
                    >
                      <span>
                        {selectedGame === "wordle"
                          ? "Play Solo Wordle"
                          : selectedGame === "truthdare"
                            ? "Start Pass-and-Play"
                            : `Play ${activeGame.title} vs Bot`}
                      </span>
                      <span aria-hidden="true">-&gt;</span>
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* All Spotlight Game Cards */}
            <section aria-label="Game catalog">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                  {playMode === "offline"
                    ? "Click any game to play the bot"
                    : "Select Mode for New Room"}{" "}
                  ({GAME_CATALOG.length})
                </h2>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-3 py-1 text-xs font-extrabold text-[#1E1E24]">
                  Active pick: {activeGame.title}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                {GAME_CATALOG.map((game, idx) => {
                  return (
                    <SpotlightCard
                      key={game.id}
                      title={game.title}
                      subtitle={game.tagline}
                      meta={game.meta}
                      accent={game.accent}
                      staggerIndex={idx}
                      selected={selectedGame === game.id}
                      dimmed={selectedGame !== game.id && !game.underConstruction}
                      underConstruction={Boolean(game.underConstruction)}
                      mascot={
                        <GameArtwork gameId={game.id} className="h-18 w-18" />
                      }
                      onClick={() => {
                        playSound("penClick");
                        if (game.underConstruction) {
                          setTeacherModalOpen(true);
                        } else if (
                          playMode === "offline" &&
                          game.id !== "justchat"
                        ) {
                          startBotGame(game.id);
                        } else {
                          setSelectedGame(game.id);
                        }
                      }}
                      onDoubleClick={() => handleCardDoubleClick(game)}
                    />
                  );
                })}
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
        ) : room.status === "wordbomb_playing" ||
          room.status === "wordbomb_finished" ? (
          <WordBombArena
            room={room}
            playerId={playerId}
            onSubmitWord={wordbombSubmit}
            onPlayAgain={wordbombPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "uttt_playing" ||
          room.status === "uttt_finished" ? (
          <UltimateTttArena
            room={room}
            playerId={playerId}
            onPlayMove={utttPlayMove}
            onSetVariant={setTttVariant}
            onSetBotDifficulty={setBotDifficulty}
            onPlayAgain={utttPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "battleship_setup" ||
          room.status === "battleship_playing" ||
          room.status === "battleship_finished" ? (
          <BattleshipArena
            room={room}
            playerId={playerId}
            onSetFleet={battleshipSetFleet}
            onToggleReady={toggleReady}
            onFireShot={battleshipFire}
            onSetBotDifficulty={setBotDifficulty}
            onPlayAgain={battleshipPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "justchat_active" ? (
          <JustChatArena
            room={room}
            playerId={playerId}
            onSendMessage={justchatSend}
            onReactMessage={justchatReact}
            onTypingChange={justchatTyping}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "wordle_playing" ||
          room.status === "wordle_finished" ? (
          <WordleArena
            room={room}
            playerId={playerId}
            onSubmitGuess={wordleGuess}
            onUseHint={wordleHint}
            onPlayAgain={wordlePlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "truthdare_active" ? (
          <TruthDareArena
            room={room}
            playerId={playerId}
            onSetVibe={truthdareSetVibe}
            onSetParticipants={truthdareSetParticipants}
            onSpin={truthdareSpin}
            onPickCard={truthdarePickCard}
            onAddCustom={truthdareAddCustom}
            onNextTurn={truthdareNextTurn}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "contact_playing" ||
          room.status === "contact_finished" ? (
          <ContactGameArena
            room={room}
            playerId={playerId}
            onSetWord={contactSetWord}
            onSubmitClue={contactSubmitClue}
            onTriggerContact={contactTrigger}
            onWordmasterGuess={contactWordmasterGuess}
            onCrackSecret={contactCrackSecret}
            onSurrender={contactSurrender}
            onPlayAgain={contactPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "uno_playing" || room.status === "uno_finished" ? (
          <UnoGameArena
            room={room}
            playerId={playerId}
            onPlayCard={unoPlayCard}
            onDrawCard={unoDrawCard}
            onCallUno={unoCallUno}
            onCatchPlayer={unoCatch}
            onSetBotDifficulty={setBotDifficulty}
            onPlayAgain={unoPlayAgain}
            onBackToLobby={returnToLobby}
            onLeaveRoom={leaveRoom}
          />
        ) : room.status === "chess_playing" ||
          room.status === "chess_finished" ? (
          <ChessGameArena
            room={room}
            playerId={playerId}
            onSetBotDifficulty={setBotDifficulty}
            onSetTimeControl={setChessTimeControl}
            onMove={chessMove}
            onOfferDraw={chessOfferDraw}
            onRespondDraw={chessRespondDraw}
            onResign={chessResign}
            onPlayAgain={chessPlayAgain}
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
            <section className="nb-card-lg animate-kagaz-in rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl border-2 border-[#1E1E24] bg-[#FFD166] p-2">
                    <GameArtwork gameId={room.gameId} className="h-14 w-14" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                        {isSoloBotRoom ? "Bot Match" : "Room Code"}
                      </span>
                      {!isSoloBotRoom && (
                        <span className="rounded-lg border-2 border-[#1E1E24] bg-[#06D6A0] px-2 py-0.5 text-[11px] font-extrabold text-[#1E1E24]">
                          {readyCount}/{room.players.length} Ready
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-3">
                      <h1
                        className={`font-display font-bold text-[#1E1E24] dark:text-[#F8F9FA] ${
                          isSoloBotRoom
                            ? "text-2xl sm:text-3xl"
                            : "text-3xl tracking-[0.18em] sm:text-4xl"
                        }`}
                      >
                        {isSoloBotRoom ? activeGame.title : room.code}
                      </h1>
                      {!isSoloBotRoom && (
                        <span className="rounded-lg border-2 border-[#1E1E24] bg-[#118AB2] px-2.5 py-0.5 text-xs font-extrabold text-white">
                          {activeGame.title}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {me?.isHost && !isSoloBotRoom && (
                    <button
                      type="button"
                      aria-pressed={Boolean(room.bot?.enabled)}
                      onClick={() => {
                        playSound("penClick");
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
                  {!isSoloBotRoom && (
                    <>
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
                          {copiedState === "code"
                            ? "Copied Code"
                            : "Copy Code"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyInviteLink}
                        className="nb-btn-sm inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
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
                    </>
                  )}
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
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-[2.5px] border-[#1E1E24] pt-4 dark:border-[#F8F9FA]/25">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                      Bot Difficulty:
                    </span>
                    <span className="text-xs font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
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
                            playSound("penClick");
                            setBotOpponent(true, tier.id);
                          }}
                          className={`nb-btn-sm inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                            active
                              ? `${tier.bgActive} text-[#1E1E24]`
                              : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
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

              {/* UNO Bot Count Selector (1 to 3 Opponents) */}
              {room.gameId === "uno" && room.bot?.enabled && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#1E1E24]/25 pt-4 dark:border-[#F8F9FA]/20">
                  <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                    UNO Bot Opponents:
                  </span>
                  <div
                    role="group"
                    aria-label="UNO bot count"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {([1, 2, 3] as const).map((cnt) => {
                      const active = (room.unoBotCount ?? 1) === cnt;
                      const humanCount = room.players.filter(
                        (p) => !p.isBot,
                      ).length;
                      const capped = humanCount + cnt > 4;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          aria-pressed={active}
                          disabled={!me?.isHost || capped}
                          onClick={() => {
                            playSound("penClick");
                            setUnoBotCount(cnt);
                          }}
                          className={`nb-btn-sm rounded-xl px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-45 ${
                            active
                              ? "bg-[#FFD166] text-[#1E1E24]"
                              : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                          }`}
                        >
                          {cnt} {cnt === 1 ? "Bot" : "Bots"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chess Clock Pre-Match Time Control Selector */}
              {room.gameId === "chess" && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#1E1E24]/25 pt-4 dark:border-[#F8F9FA]/20">
                  <span className="text-xs font-extrabold tracking-wide text-[#4A4A55] uppercase dark:text-[#B8C0D4]">
                    Chess Time Control:
                  </span>
                  <div
                    role="group"
                    aria-label="Chess time control"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {CHESS_CLOCK_PRESETS.map((preset) => {
                      const active =
                        (room.chessTimeControl ?? "blitz") === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          disabled={!me?.isHost}
                          onClick={() => {
                            playSound("penClick");
                            setChessTimeControl(preset.id);
                          }}
                          className={`nb-btn-sm rounded-xl px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-60 ${
                            active
                              ? "bg-[#06D6A0] text-[#1E1E24]"
                              : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Session Score Leaderboard & Paper Crown */}
              <SessionLeaderboardStrip room={room} playerId={playerId} />
            </section>

            {/* Match action bar: Ready and Start sit at the top, no scrolling needed */}
            <section
              aria-label="Match actions"
              className="nb-panel animate-kagaz-in flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
            >
              <p className="text-sm font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
                {isSoloBotRoom
                  ? "Solo bot match. Start when you are ready."
                  : allReady
                    ? "Everyone is ready. Start the game."
                    : "Press Ready so the host can start."}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {!isSoloBotRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("penClick");
                      toggleReady();
                    }}
                    className={`nb-btn-sm inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#1E1E24] ${
                      me?.isReady ? "bg-[#06D6A0]" : "bg-[#FFD166]"
                    }`}
                  >
                    {me?.isReady && <CheckDoodleIcon className="h-4 w-4" />}
                    <span>{me?.isReady ? "Ready" : "Ready Up"}</span>
                  </button>
                )}

                {me?.isHost &&
                  (room.gameId === "bingo" ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSound("ding");
                        enterBingoSetup();
                      }}
                      disabled={room.players.length < 2}
                      className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24] disabled:opacity-55"
                    >
                      {room.players.length < 2
                        ? "Need 1 more player"
                        : "Start Bingo Setup ->"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playSound("ding");
                        startMatch();
                      }}
                      disabled={!allReady}
                      className="nb-btn-sm rounded-xl bg-[#FF6B6B] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24] disabled:opacity-55"
                    >
                      {allReady
                        ? `Start ${activeGame.title} ->`
                        : room.players.length < minReq
                          ? "Need 1 more player"
                          : "Waiting for ready"}
                    </button>
                  ))}
              </div>
            </section>

            {/* Two-Column Room Body: Player Roster + Game Switcher */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Connected Players Roster */}
              <section
                aria-label="Players in room"
                className="nb-card animate-kagaz-in flex flex-col justify-between self-start rounded-3xl p-6 lg:col-span-5"
              >
                <div>
                  <div className="flex items-center justify-between border-b-[2.5px] border-[#1E1E24] pb-3 dark:border-[#F8F9FA]/25">
                    <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                      Players ({room.players.length}/{activeGame.maxPlayers})
                    </h2>
                    <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                      Min {activeGame.minPlayers} to start
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    {room.players.map((player) => {
                      const isMe = player.playerId === playerId;
                      const isCrownHolder = room.sessionLeaderId === player.playerId;
                      return (
                        <li
                          key={player.playerId}
                          className="nb-panel flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {player.isBot && room.bot ? (
                              <BotFaceIcon
                                difficulty={room.bot.difficulty}
                                className="h-7 w-7 shrink-0"
                              />
                            ) : isMe ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextId = (avatarId + 1) % AVATAR_COUNT;
                                  cycleAvatar();
                                  updateProfile({
                                    avatarId: nextId,
                                    avatarColor,
                                  });
                                }}
                                title="Click to cycle your doodle avatar"
                                aria-label="Cycle your doodle avatar"
                                className="nb-tile shrink-0 rounded-lg"
                              >
                                <PlayerAvatarBadge
                                  seed={player.playerId}
                                  avatarId={avatarId}
                                  avatarColor={avatarColor}
                                  className="h-7 w-7"
                                />
                              </button>
                            ) : (
                              <PlayerAvatarBadge
                                seed={player.playerId}
                                avatarId={player.avatarId}
                                avatarColor={player.avatarColor}
                                className="h-7 w-7 shrink-0"
                              />
                            )}
                            {isCrownHolder && (
                              <span
                                title="Room Paper Crown Leader"
                                className="animate-kagaz-crown shrink-0"
                              >
                                <PaperCrownIcon className="h-4 w-4" />
                              </span>
                            )}
                            <span className="truncate text-sm font-extrabold text-[#1E1E24] dark:text-[#F8F9FA]">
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

            </section>

              {/* Host Game Picker / Room Game Cards */}
              <section
                aria-label="Room game selection"
                className="space-y-3 lg:col-span-7"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                    {me?.isHost
                      ? "Switch Game (Host Control)"
                      : "Selected Room Game"}
                  </h2>
                  {!me?.isHost && (
                    <span className="rounded-lg border-2 border-[#1E1E24] bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#4A4A55] dark:bg-[#171A26] dark:text-[#B8C0D4]">
                      Synced by host
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {GAME_CATALOG.map((game, idx) => (
                    <SpotlightCard
                      key={game.id}
                      title={game.title}
                      subtitle={game.subtitle}
                      meta={game.meta}
                      accent={game.accent}
                      staggerIndex={idx}
                      selected={room.gameId === game.id}
                      dimmed={room.gameId !== game.id && !game.underConstruction}
                      underConstruction={Boolean(game.underConstruction)}
                      mascot={
                        <GameArtwork gameId={game.id} className="h-16 w-16" />
                      }
                      onClick={() => {
                        if (game.underConstruction) {
                          setTeacherModalOpen(true);
                        } else if (me?.isHost) {
                          playSound("penClick");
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

      <TeacherPreviewModal
        open={teacherModalOpen}
        onClose={() => setTeacherModalOpen(false)}
      />

      {/* Tabletop Footer with Onboarding Reset */}
      <footer className="mt-auto border-t-[2.5px] border-[#1E1E24] bg-white/95 dark:border-[#F8F9FA]/25 dark:bg-[#1E2230]/95">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-[#4A4A55] sm:px-8 dark:text-[#B8C0D4]">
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
