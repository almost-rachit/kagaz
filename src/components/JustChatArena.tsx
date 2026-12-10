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
  AVATAR_INK_COLORS,
  BackArrowIcon,
  BotFaceIcon,
  JustChatIllustration,
  PlayerAvatarBadge,
} from "@/components/KagazIllustrations";
import { playSound } from "@/lib/soundEngine";
import type { RoomSnapshot } from "@/types/kagaz";

interface JustChatArenaProps {
  room: RoomSnapshot;
  playerId: string;
  onSendMessage: (text: string) => void;
  onReactMessage: (messageId: string, emoji: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

const DOODLE_REACTIONS = ["🔥", "😂", "👏", "❤️", "✨"] as const;

/**
 * Ephemeral distraction-free notebook chatroom ("Just Chat").
 * Strictly memory-only via live WebSocket broadcasts: zero localStorage or sessionStorage writes.
 */
export function JustChatArena({
  room,
  playerId,
  onSendMessage,
  onReactMessage,
  onTypingChange,
  onBackToLobby,
  onLeaveRoom,
}: JustChatArenaProps) {
  const chat = room.justchat;
  const me = room.players.find((p) => p.playerId === playerId) ?? null;

  const [rulesOpen, setRulesOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.messages.length]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current !== null) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      if (isTypingRef.current) {
        onTypingChange(false);
      }
    };
  }, [onTypingChange]);

  const handleInputChange = (nextVal: string) => {
    setDraft(nextVal);
    const hasText = nextVal.trim().length > 0;
    if (hasText && !isTypingRef.current) {
      isTypingRef.current = true;
      onTypingChange(true);
    } else if (!hasText && isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }

    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    if (hasText) {
      typingTimeoutRef.current = window.setTimeout(() => {
        if (isTypingRef.current) {
          isTypingRef.current = false;
          onTypingChange(false);
        }
      }, 2400);
    }
  };

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    playSound("penClick");
    onSendMessage(clean);
    setDraft("");
    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingChange(false);
    }
  };

  if (!chat) return null;

  return (
    <GameArenaShell
      room={room}
      playerId={playerId}
      gameId="justchat"
      onBackToLobby={onBackToLobby}
      onLeaveRoom={onLeaveRoom}
      stage={
        <div className="arena-scroll safe-bottom [&>section:first-of-type]:hidden flex h-full w-full flex-col items-stretch justify-start overflow-y-auto">
      {/* Top Status Bar */}
      <section className="nb-card animate-kagaz-in rounded-2xl p-4 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl border-2 border-[#1E1E24] bg-[#118AB2]/20 p-1">
              <JustChatIllustration className="h-11 w-11" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold tracking-tight text-[#1E1E24] dark:text-[#F8F9FA]">
                  Just Chat
                </h1>
                <span className="rounded-lg border-2 border-[#1E1E24] bg-[#FFD166] px-2.5 py-0.5 text-xs font-extrabold text-[#1E1E24]">
                  Room {room.code}
                </span>
                <span className="text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                  {room.players.length} Online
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
        gameId="justchat"
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
      />

      <BotStatusBanner bot={room.bot} />

      {/* Strict Ephemeral Rule Doodle Banner */}
      <div
        role="note"
        data-testid="justchat-ephemeral-banner"
        className="nb-panel animate-kagaz-in mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border-l-[6px] border-l-[#118AB2] bg-[#EFF8FF] px-4 py-2.5 text-xs font-extrabold text-[#1E1E24] dark:bg-[#192F3D] dark:text-[#F8F9FA]"
      >
        <span>No history saved. Messages disappear on refresh.</span>
        <span className="rounded-md border border-[#1E1E24] bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold text-[#1E1E24] uppercase">
          Live RAM Only
        </span>
      </div>

      {/* Main Ruled-Notebook Ephemeral Feed */}
      <section className="nb-card-lg animate-kagaz-in mx-auto flex max-w-3xl flex-col rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#1E1E24] pb-3 dark:border-[#F8F9FA]/25">
          <div className="flex flex-wrap items-center gap-2">
            {room.players.map((p) => (
              <span
                key={p.playerId}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E1E24] bg-[#FAF8F5] px-2.5 py-1 text-xs font-extrabold text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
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
                <span>{p.displayName}</span>
              </span>
            ))}
          </div>
          <span className="text-[11px] font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
            Room Code: <strong className="font-display">{room.code}</strong>
          </span>
        </div>

        {/* Live Messages Stream */}
        <div
          aria-label="Live ephemeral messages"
          className="my-4 h-[360px] space-y-3 overflow-y-auto pr-1"
        >
          {chat.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <JustChatIllustration className="h-16 w-16 opacity-75" />
              <p className="font-display mt-3 text-lg font-bold text-[#1E1E24] dark:text-[#F8F9FA]">
                Fresh sheet of paper!
              </p>
              <p className="mt-1 text-xs font-bold text-[#4A4A55] dark:text-[#B8C0D4]">
                Say hello below. Refreshing wipes the entire conversation.
              </p>
            </div>
          ) : (
            chat.messages.map((m) => {
              const isMine = m.playerId === playerId;
              const colorEntry =
                AVATAR_INK_COLORS[
                  (m.avatarColor ?? 0) % AVATAR_INK_COLORS.length
                ];
              const nameColor =
                colorEntry.hex === "#1E1E24" ? undefined : colorEntry.hex;

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl border-2 border-[#1E1E24] px-4 py-2.5 shadow-[3px_3px_0px_#1E1E24] ${
                      isMine
                        ? "bg-[#FFD166] text-[#1E1E24]"
                        : "bg-white text-[#1E1E24] dark:bg-[#171A26] dark:text-[#F8F9FA]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <PlayerAvatarBadge
                        seed={m.playerId}
                        avatarId={m.avatarId}
                        avatarColor={m.avatarColor}
                        className="h-5 w-5 shrink-0"
                      />
                      <span
                        className="text-xs font-extrabold"
                        style={
                          nameColor && !isMine ? { color: nameColor } : undefined
                        }
                      >
                        {m.displayName}
                        {isMine ? " (You)" : ""}
                      </span>
                    </div>

                    <p className="mt-1 text-sm leading-relaxed font-bold break-words">
                      {m.text}
                    </p>

                    {/* Doodle Reaction Bar */}
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {DOODLE_REACTIONS.map((emoji) => {
                        const reactors = m.reactions[emoji] ?? [];
                        const reacted = reactors.includes(playerId);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              playSound("penClick");
                              onReactMessage(m.id, emoji);
                            }}
                            className={`rounded-lg border px-1.5 py-0.5 text-[11px] font-bold transition-transform hover:scale-110 ${
                              reacted
                                ? "border-[#1E1E24] bg-[#06D6A0] text-[#1E1E24]"
                                : reactors.length > 0
                                  ? "border-[#1E1E24]/40 bg-[#FAF8F5] text-[#1E1E24]"
                                  : "border-transparent bg-black/5 opacity-60 hover:opacity-100 dark:bg-white/10"
                            }`}
                          >
                            {emoji}
                            {reactors.length > 0 ? ` ${reactors.length}` : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={feedEndRef} />
        </div>

        {/* Live Typing Indicator */}
        <div className="min-h-6 px-1 text-xs font-bold text-[#118AB2] dark:text-[#38BDF8]">
          {chat.typingNames.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 animate-ping rounded-full bg-[#06D6A0]" />
              <span>
                {chat.typingNames.join(", ")}{" "}
                {chat.typingNames.length === 1 ? "is" : "are"} doodling a
                message...
              </span>
            </span>
          )}
        </div>

        {/* Quick Reaction & Compose Bar */}
        <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-2.5">
          <input
            id="justchat-input"
            type="text"
            maxLength={400}
            value={draft}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Write a note on the paper..."
            autoComplete="off"
            className="nb-input min-w-0 flex-1 rounded-xl px-4 py-3 text-sm font-bold placeholder:text-[#7A7A86]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="nb-btn shrink-0 rounded-xl bg-[#06D6A0] px-5 py-3 text-sm font-extrabold text-[#1E1E24]"
          >
            Send
          </button>
        </form>
      </section>
        </div>
      }
    />
  );
}
