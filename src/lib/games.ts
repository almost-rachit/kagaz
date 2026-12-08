import type { SpotlightAccent } from "@/components/SpotlightCard";
import type { GameId } from "@/types/kagaz";

export interface GameSpec {
  id: GameId;
  title: string;
  subtitle: string;
  meta: string;
  tagline: string;
  accent: SpotlightAccent;
  minPlayers: number;
  maxPlayers: number;
}

export const GAME_CATALOG: readonly GameSpec[] = [
  {
    id: "bingo",
    title: "5x5 Bingo",
    subtitle: "Classic Line Race",
    meta: "2 to 8 Players · 5x5 Grid",
    tagline:
      "Race across custom number sheets to complete five in a row before anyone else.",
    accent: "coral",
    minPlayers: 2,
    maxPlayers: 8,
  },
  {
    id: "npat",
    title: "Name Place Animal Thing",
    subtitle: "Category Blitz",
    meta: "2 to 8 Players · Speed Writing",
    tagline:
      "Spin a letter, fill every column fast, and outscore overlapping answers.",
    accent: "yellow",
    minPlayers: 2,
    maxPlayers: 8,
  },
  {
    id: "scribble",
    title: "Scribble",
    subtitle: "Sketch & Guess",
    meta: "2 to 8 Players · Live Canvas",
    tagline:
      "Take turns doodling paper prompts while friends race to type the word.",
    accent: "teal",
    minPlayers: 2,
    maxPlayers: 8,
  },
  {
    id: "dots",
    title: "Dots & Boxes",
    subtitle: "Territory Duel",
    meta: "2 to 4 Players · Strategy Grid",
    tagline:
      "Draw edges, close boxes, and chain bonus turns on classic ruled paper.",
    accent: "blue",
    minPlayers: 2,
    maxPlayers: 4,
  },
] as const;

export function getGameById(id: GameId): GameSpec {
  return GAME_CATALOG.find((game) => game.id === id) ?? GAME_CATALOG[0];
}
