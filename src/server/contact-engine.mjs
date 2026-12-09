export const CONTACT_SECRET_WORDS = [
  "SHARK",
  "PLANET",
  "ROCKET",
  "GUITAR",
  "LANTERN",
  "COMPASS",
  "DOLPHIN",
  "PYRAMID",
  "BALLOON",
  "VOLCANO",
  "TORNADO",
  "CAPTAIN",
  "DIAMOND",
  "FOUNTAIN",
  "BACKPACK",
  "RAINBOW",
  "TREASURE",
  "PENGUIN",
  "MONSTER",
  "JOURNAL",
  "SANDWICH",
  "TELESCOPE",
  "FIREFLY",
  "WATERFALL",
];

export const CONTACT_MAX_ROUNDS = 12;
export const CONTACT_COUNTDOWN_SECONDS = 10;

const CLUE_ENTRIES = [
  { clue: "Fruit that keeps the doctor away", word: "APPLE" },
  { clue: "Insect with strong jaws living in colonies", word: "ANT" },
  { clue: "Bow and weapon fired at a target", word: "ARROW" },
  { clue: "Sandy shore beside crashing waves", word: "BEACH" },
  { clue: "Breakfast baked loaf you slice for toast", word: "BREAD" },
  { clue: "Tall wooden tower or chess rook castle", word: "BRICK" },
  { clue: "Fluffy white float high in the sky", word: "CLOUD" },
  { clue: "Sweet brown chocolate drink or bean", word: "COCOA" },
  { clue: "Warm golden monarch headpiece", word: "CROWN" },
  { clue: "Bright ocean swimmer that clicks and leaps", word: "DOLPHIN" },
  { clue: "Hard sparkling gem used in rings", word: "DIAMOND" },
  { clue: "Musical rhythm moving your feet", word: "DANCE" },
  { clue: "Fierce soaring bird with sharp talons", word: "EAGLE" },
  { clue: "Third rocky world from our sun", word: "EARTH" },
  { clue: "Hot glowing tongue of a campfire", word: "FLAME" },
  { clue: "Dense woods filled with tall trees", word: "FOREST" },
  { clue: "Sweet orchard berry or grape harvest", word: "FRUIT" },
  { clue: "Six-stringed instrument you strum", word: "GUITAR" },
  { clue: "White spooky sheet figure on Halloween", word: "GHOST" },
  { clue: "Sweet purple vineyard cluster", word: "GRAPE" },
  { clue: "Warm golden jar made by bees", word: "HONEY" },
  { clue: "Cozy home with walls and roof", word: "HOUSE" },
  { clue: "Pumping muscle inside your chest", word: "HEART" },
  { clue: "Frozen dome built from snow blocks", word: "IGLOO" },
  { clue: "Tropical rain-filled woodland", word: "JUNGLE" },
  { clue: "Notebook diary where you write daily thoughts", word: "JOURNAL" },
  { clue: "Small flat citrus fruit rich in vitamin C", word: "KIWI" },
  { clue: "Australian pouch marsupial that leaps", word: "KANGAROO" },
  { clue: "Glowing handheld lamp carried on hikes", word: "LANTERN" },
  { clue: "Sour yellow citrus wedge for iced tea", word: "LEMON" },
  { clue: "Red leaf tree famous for sweet syrup", word: "MAPLE" },
  { clue: "Tiny cheese-loving rodent with whiskers", word: "MOUSE" },
  { clue: "Melody sung or played on instruments", word: "MUSIC" },
  { clue: "Dark starry half of every 24 hours", word: "NIGHT" },
  { clue: "Stealthy black-masked Japanese warrior", word: "NINJA" },
  { clue: "Deep salty expanse covering Earth", word: "OCEAN" },
  { clue: "Tiny coastal swimmer sleeping on its back", word: "OTTER" },
  { clue: "Black-and-white bamboo-eating bear", word: "PANDA" },
  { clue: "Round Italian pie topped with mozzarella", word: "PIZZA" },
  { clue: "World orbiting around a bright star", word: "PLANET" },
  { clue: "Royal ruler wearing a jeweled tiara", word: "QUEEN" },
  { clue: "Stitched cozy blanket square pattern", word: "QUILT" },
  { clue: "Tall spacecraft blasting into orbit", word: "ROCKET" },
  { clue: "Colorful arc appearing after rain showers", word: "RAINBOW" },
  { clue: "Flowing freshwater winding to the sea", word: "RIVER" },
  { clue: "Ocean predator with sharp triangular fins", word: "SHARK" },
  { clue: "White fluffy farm animal with wool", word: "SHEEP" },
  { clue: "Fast-food lunch packed between bread slices", word: "SANDWICH" },
  { clue: "Striped jungle cat with orange fur", word: "TIGER" },
  { clue: "Spinning funnel storm touching down", word: "TORNADO" },
  { clue: "Long-range tube for viewing distant stars", word: "TELESCOPE" },
  { clue: "Protective dome carried open in rain", word: "UMBRELLA" },
  { clue: "Fiery mountain erupting hot lava", word: "VOLCANO" },
  { clue: "Clear liquid pouring from taps and rivers", word: "WATER" },
  { clue: "Giant ocean mammal singing underwater", word: "WHALE" },
  { clue: "Wooden instrument struck with mallets", word: "XYLOPHONE" },
  { clue: "Frozen creamy dessert topped with fruit", word: "YOGURT" },
  { clue: "Black-and-white striped African horse", word: "ZEBRA" },
  { clue: "Two-wheeled human-powered street ride", word: "BICYCLE" },
  { clue: "Navigation needle pointing always north", word: "COMPASS" },
  { clue: "Magnetic ship leader steering the crew", word: "CAPTAIN" },
  { clue: "Stone Egyptian desert tomb monument", word: "PYRAMID" },
  { clue: "School bag strapped onto both shoulders", word: "BACKPACK" },
  { clue: "Glowing summer beetle flashing at dusk", word: "FIREFLY" },
  { clue: "Cascading cliff plunge of rushing river", word: "WATERFALL" },
  { clue: "Flightless tuxedo bird swimming in ice", word: "PENGUIN" },
  { clue: "Sparkling stone chest buried by pirates", word: "TREASURE" },
  { clue: "Rubber party orb floating with helium", word: "BALLOON" },
];

export function pickRandomContactSecret() {
  return CONTACT_SECRET_WORDS[
    Math.floor(Math.random() * CONTACT_SECRET_WORDS.length)
  ];
}

export function normalizeContactWord(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

/**
 * Picks a clue + word starting with `prefix` for a Bot Guesser teammate.
 */
export function pickContactBotClue(prefix, excludeWords = []) {
  const upperPrefix = normalizeContactWord(prefix);
  const used = new Set(excludeWords.map((w) => normalizeContactWord(w)));

  const exactMatches = CLUE_ENTRIES.filter(
    (entry) =>
      entry.word.startsWith(upperPrefix) &&
      entry.word !== upperPrefix &&
      !used.has(entry.word),
  );
  if (exactMatches.length > 0) {
    return exactMatches[Math.floor(Math.random() * exactMatches.length)];
  }

  // Fallback to first-letter match if prefix is long and no exact longer word exists in small clue bank
  const firstLetter = upperPrefix[0] ?? "S";
  const letterMatches = CLUE_ENTRIES.filter(
    (entry) => entry.word.startsWith(firstLetter) && !used.has(entry.word),
  );
  if (letterMatches.length > 0) {
    const picked = letterMatches[Math.floor(Math.random() * letterMatches.length)];
    return { clue: picked.clue, word: `${upperPrefix}${picked.word.slice(upperPrefix.length)}` };
  }

  return { clue: `A secret word starting with ${upperPrefix}`, word: `${upperPrefix}STAR` };
}

/**
 * Decides what a Bot Guesser enters when hitting CONTACT! on a human's clue,
 * or what a Bot Wordmaster enters to try to BLOCK an active Contact countdown.
 */
export function pickContactBotActionWord({
  clueText,
  trueTarget,
  prefix,
  difficulty = "medium",
  role = "guesser",
}) {
  const upperPrefix = normalizeContactWord(prefix);
  const cleanTarget = normalizeContactWord(trueTarget);

  const successRate =
    role === "wordmaster"
      ? difficulty === "beginner"
        ? 0.22
        : difficulty === "medium"
          ? 0.48
          : 0.72
      : difficulty === "beginner"
        ? 0.45
        : difficulty === "medium"
          ? 0.75
          : 0.92;

  // Also check if clue keywords match our built-in dictionary strongly
  const clueLower = String(clueText || "").toLowerCase();
  const matchingDict = CLUE_ENTRIES.find(
    (e) =>
      e.word.startsWith(upperPrefix) &&
      e.word === cleanTarget &&
      clueLower.split(/\W+/).some((tok) => tok.length >= 4 && e.clue.toLowerCase().includes(tok)),
  );

  const effectiveChance = matchingDict ? Math.min(0.95, successRate + 0.12) : successRate;
  if (Math.random() < effectiveChance) {
    return cleanTarget;
  }

  const alt = CLUE_ENTRIES.filter(
    (e) => e.word.startsWith(upperPrefix) && e.word !== cleanTarget,
  );
  if (alt.length > 0) {
    return alt[Math.floor(Math.random() * alt.length)].word;
  }
  return `${upperPrefix}STONE`;
}
