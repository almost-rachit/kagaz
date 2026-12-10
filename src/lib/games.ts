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
  underConstruction?: boolean;
  rules: readonly [string, string, string];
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
    rules: [
      "Place numbers 1 to 25 onto your 5x5 sheet manually or hit Randomize Grid, then click Ready.",
      "Take turns calling any uncalled number; matching squares cross off across every player board.",
      "Complete 5 horizontal, vertical, or diagonal lines first to light B-I-N-G-O and win.",
    ],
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
    rules: [
      "The Stopper hits STOP! on the A to Z roulette to lock the round letter and start the 45s clock.",
      "Press Enter to hop across Name, Place, Animal, and Thing; each box stamps its own completion time.",
      "Unique valid words score 10 points; if two players match, only the faster timestamp earns +10.",
    ],
  },
  {
    id: "wordle",
    title: "Wordle",
    subtitle: "5-Letter Puzzle",
    meta: "Solo Offline or Online Race · 6 Tries",
    tagline:
      "Crack the 5-letter word in 6 tries. Play pure solo, or race friends online.",
    accent: "teal",
    minPlayers: 1,
    maxPlayers: 8,
    rules: [
      "Type or tap any everyday 5-letter English word and press Enter across up to 6 rows.",
      "Green means exact letter and spot; yellow means in the word elsewhere; gray means absent.",
      "In Online Race, watch every rival's live block silhouette and solve the same word first.",
    ],
  },
  {
    id: "truthdare",
    title: "Truth or Dare",
    subtitle: "Spin the Pencil",
    meta: "Local Pass-and-Play or Online Room · 2 Vibes",
    tagline:
      "Spin the pencil, flip 3D Truth or Dare cards in Chill or Chaotic mode, or write custom dares.",
    accent: "coral",
    minPlayers: 1,
    maxPlayers: 8,
    rules: [
      "Use connected room players or add local Pass-and-Play names, then switch between Chill and Chaotic.",
      "Spin the Pencil wheel to pick whose turn it is, then click TRUTH or DARE to flip the 3D card.",
      "Use Write Custom Prompt anytime to queue your own hilarious questions or challenges live.",
    ],
  },
  {
    id: "justchat",
    title: "Just Chat",
    subtitle: "Zero-Trace Room",
    meta: "1 to 8 Players · Ephemeral Only",
    tagline:
      "Clean distraction-free paper chatroom with live typing and reactions that wipe on refresh.",
    accent: "blue",
    minPlayers: 1,
    maxPlayers: 8,
    rules: [
      "Create or join a 4-letter room to open an uncluttered notebook paper chat space with friends.",
      "Messages exist strictly in live server memory: refreshing or leaving wipes your feed immediately.",
      "React with quick doodle stamps and watch live typing banners as friends write back.",
    ],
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
    rules: [
      "Each turn, the active drawer picks 1 of 3 secret words and sketches using ink swatches and brushes.",
      "Guessers type answers into live side-chat; faster guesses earn higher speed bonus points.",
      "Once everyone has drawn twice, the highest total sketch-and-guess score takes the Paper Crown.",
    ],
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
    rules: [
      "Click any dashed line between adjacent dots to draw your colored ink border on the 4x4 box grid.",
      "Closing the 4th edge of any box claims it with your initial and grants an immediate bonus turn.",
      "When all 16 boxes are claimed, the player holding the most boxes wins the match.",
    ],
  },
  {
    id: "wordbomb",
    title: "Word Bomb",
    subtitle: "Fuse Panic",
    meta: "2 to 8 Players · 3 Hearts",
    tagline:
      "Type a real word matching the 2 or 3 letter bomb prompt before your fuse pops.",
    accent: "orange",
    minPlayers: 2,
    maxPlayers: 8,
    rules: [
      "On your turn, type a valid English word containing the exact highlighted 2 or 3 letter chunk.",
      "Defuse the bomb within 12 seconds without repeating previously played words to pass the fuse.",
      "Every timeout costs 1 of your 3 hearts; the last survivor standing wins the round.",
    ],
  },
  {
    id: "uttt",
    title: "Tic-Tac-Toe",
    subtitle: "Classic + Ultimate",
    meta: "2 Players · 3x3 or 9 Boards",
    tagline:
      "Play classic 3x3, or switch to Ultimate where every move routes your rival.",
    accent: "purple",
    minPlayers: 2,
    maxPlayers: 2,
    rules: [
      "Classic mode uses one 3x3 board. Line up 3 marks in a row to win.",
      "Ultimate mode uses 9 mini-boards: your cell choice sends your rival to that matching mini-board.",
      "In Ultimate, if the routed mini-board is won or full, the next player gets a free choice anywhere. Claim 3 mini-boards in a line to win.",
    ],
  },
  {
    id: "battleship",
    title: "Grid Battleship",
    subtitle: "Naval Radar",
    meta: "2 Players · 8x8 Ocean",
    tagline:
      "Hide 4 ships across an 8x8 notebook sea and sink the enemy fleet first.",
    accent: "pink",
    minPlayers: 2,
    maxPlayers: 2,
    rules: [
      "Place your 4 ships (sizes 4, 3, 3, 2) horizontally or vertically, or tap Randomize Fleet, then Ready.",
      "Take turns firing shots onto Enemy Waters (A1 to H8) to uncover hits and sink hidden hulls.",
      "Sink all 4 enemy vessels (12 total ship cells) before your fleet goes under to claim victory.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    subtitle: "Word Deduction",
    meta: "1 to 8 Players · Clue Race",
    tagline:
      "Give clever prefix clues and trigger CONTACT! before the Wordmaster blocks you.",
    accent: "yellow",
    minPlayers: 1,
    maxPlayers: 8,
    rules: [
      "The Wordmaster locks a secret word with only the first letter revealed to all Guessers.",
      "Submit a clue matching the current prefix; another Guesser hits CONTACT! to start a 10s race.",
      "If the Wordmaster fails to block in time and both Guessers match, the next letter reveals.",
    ],
  },
  {
    id: "uno",
    title: "UNO",
    subtitle: "108-Card Deck",
    meta: "2 to 4 Players · Action Cards",
    tagline:
      "Match colors or numbers, flip direction with Reverses, drop +4 Wilds, and shout UNO!",
    accent: "coral",
    minPlayers: 2,
    maxPlayers: 4,
    rules: [
      "Play a card matching the active color, symbol, or drop a Wild card and choose the next color.",
      "Skip, Reverse, Draw +2, and Wild +4 disrupt the next player's turn immediately.",
      "Tap CALL UNO! when dropping to 1 card before an opponent catches you for a +2 card penalty.",
    ],
  },
  {
    id: "chess",
    title: "Chess",
    subtitle: "FIDE + Clocks",
    meta: "2 Players · Bullet, Blitz, Rapid",
    tagline:
      "Classic 8x8 notebook chess with legal move highlights, promotion, and live ticking clocks.",
    accent: "blue",
    minPlayers: 2,
    maxPlayers: 2,
    rules: [
      "Choose Bullet (1+0), Blitz (3+2), Rapid (10+0), or No Timer in the left rail or room lobby.",
      "Full FIDE rules apply including castling, en passant, promotion, check alerts, and draw rules.",
      "Checkmate your rival or win on time when the opponent's active clock hits 0:00.",
    ],
  },
  {
    id: "guessteacher",
    title: "Guess the Teacher",
    subtitle: "Faculty Edition",
    meta: "Coming Soon · Custom JSON Pack",
    tagline:
      "Identify beloved professors from quirky catchphrases, chalk doodles, and mystery clues.",
    accent: "yellow",
    minPlayers: 1,
    maxPlayers: 8,
    underConstruction: true,
    rules: [
      "Read progressive clues about a faculty member's catchphrase, lab habits, and chalkboard style.",
      "Custom campus profiles live in src/data/teachersData.json so your batch can plug in real teachers.",
      "Guess the right name in the fewest revealed clues once your custom pack is loaded.",
    ],
  },
] as const;

export function getGameById(id: GameId): GameSpec {
  return GAME_CATALOG.find((game) => game.id === id) ?? GAME_CATALOG[0];
}
