export const WORDBOMB_STARTING_LIVES = 3;
export const WORDBOMB_TURN_SECONDS = 12;

export const WORDBOMB_PROMPTS = [
  "CH",
  "AR",
  "ST",
  "ON",
  "TR",
  "ING",
  "ER",
  "PL",
  "EX",
  "BR",
  "SH",
  "TH",
  "AN",
  "OR",
  "AL",
  "RE",
  "CL",
  "FL",
  "GR",
  "SP",
  "PR",
  "CO",
  "IN",
  "AT",
];

// Curated built-in English vocabulary spanning short, medium, and long words across every prompt
export const WORDBOMB_WORDS = [
  "CHAT", "CHAIR", "CHART", "CHASE", "CHEAP", "CHECK", "CHEEK", "CHEER", "CHESS", "CHEST",
  "CHICK", "CHIEF", "CHILD", "CHILL", "CHIME", "CHIMP", "CHIPS", "CHOIR", "CHOKE", "CHORD",
  "CHORE", "CHUCK", "CHURN", "CHAMPION", "CHALLENGE", "CHARACTER", "CHOCOLATE", "CHECKPOINT",
  "CHANDELIER", "CHRONICLE", "CHIMPANZEE", "STAR", "START", "STONE", "STORM", "STORE", "STORY",
  "STAMP", "STAND", "STACK", "STAGE", "STAIN", "STAIR", "STALK", "STALL", "STARE", "STARK",
  "STEAK", "STEAM", "STEEL", "STEEP", "STEER", "STICK", "STIFF", "STILL", "STING", "STOCK",
  "STOMP", "STOOD", "STOOL", "STORK", "STRAP", "STRAW", "STRAY", "STRIP", "STRUT", "STUCK",
  "STUDY", "STUMP", "STUNT", "STYLE", "STRATEGY", "STRUCTURE", "STRAWBERRY", "STRENGTHEN",
  "STATIONERY", "CARD", "CARE", "CART", "DARK", "FARM", "HARM", "MARK", "PARK", "PART",
  "WARM", "YARD", "ALARM", "ARMOR", "ARROW", "ARTIST", "CARGO", "CARPET", "CARROT", "CHARGE",
  "CHARM", "MARKET", "MARBLE", "MARCH", "GARDEN", "GUITAR", "HARBOR", "HARVEST", "PARADE",
  "PARCEL", "PARDON", "PARENT", "PARROT", "PARTNER", "QUARTZ", "REWARD", "SCARF", "SPARK",
  "TARGET", "AARDVARK", "AQUARIUM", "ARCHITECT", "CARNIVAL", "BONE", "CONE", "DONE", "GONE",
  "LONE", "NONE", "TONE", "ZONE", "ALONG", "AMONG", "ALONE", "ONION", "HONEY", "MONEY",
  "MONTH", "STONE", "PHONE", "THRONE", "CARBON", "CARTOON", "CANYON", "DRAGON", "FALCON",
  "GALLON", "LEMON", "MELON", "NEON", "PISTON", "RIBBON", "SEASON", "SECOND", "SIGNAL",
  "PERSON", "MONSTER", "WONDERFUL", "ASTRONOMY", "CHAMPIONSHIP", "HORIZONTAL", "TREE", "TRIP",
  "TRUE", "TRAY", "TRACK", "TRADE", "TRAIN", "TRAIT", "TRAMP", "TRASH", "TREAT", "TREND",
  "TRIAL", "TRIBE", "TRICK", "TRUCK", "TRULY", "TRUMP", "TRUNK", "TRUST", "TRUTH", "EXTRA",
  "ULTRA", "TRAVEL", "TREASURE", "TRIANGLE", "TROPICAL", "TRAMPOLINE", "ORCHESTRA", "ASTRONAUT",
  "KING", "RING", "SING", "WING", "BRING", "CLING", "FLING", "SLING", "STING", "SWING",
  "THING", "WRING", "SPRING", "STRING", "ACTING", "BAKING", "COMING", "DINING", "FLYING",
  "GIVING", "HIKING", "JOKING", "LIVING", "MAKING", "MOVING", "RACING", "RIDING", "RISING",
  "SAVING", "DRAWING", "PLAYING", "SKATING", "SMILING", "MORNING", "EVENING", "LIGHTNING",
  "PAINTING", "EVERYTHING", "BUTTER", "LETTER", "BETTER", "WATER", "PAPER", "TIGER", "RIVER",
  "SILVER", "WINTER", "SUMMER", "DINNER", "FINGER", "HAMMER", "LADDER", "MASTER", "MONSTER",
  "MOTHER", "FATHER", "SISTER", "BROTHER", "SPIDER", "WEATHER", "FEATHER", "TEACHER",
  "LANTERN", "PATTERN", "COMPUTER", "CALENDAR", "REMEMBER", "ADVENTURE", "PLAN", "PLAY",
  "PLOT", "PLUG", "PLUS", "PLACE", "PLAIN", "PLANE", "PLANK", "PLANT", "PLATE", "PLAZA",
  "PLEAD", "PLUCK", "PLUMB", "PLUME", "PLUMP", "PLANET", "PLASTIC", "PLAYER", "PLAYFUL",
  "PLATFORM", "PLATYPUS", "PLAYGROUND", "PINEAPPLE", "CATERPILLAR", "EXIT", "EXAM", "APEX",
  "NEXT", "TEXT", "FLEX", "EXACT", "EXCEL", "EXIST", "EXILE", "EXPEL", "EXTRA", "EXPERT",
  "EXPORT", "EXPOSE", "EXTEND", "EXTENT", "EXAMPLE", "EXCITED", "EXPLORE", "EXPRESS",
  "EXPLAIN", "EXCHANGE", "EXERCISE", "EXCELLENT", "EXPERIMENT", "BRAG", "BRAIN", "BRAKE",
  "BRAND", "BRASS", "BRAVE", "BREAD", "BREAK", "BREED", "BRICK", "BRIDE", "BRIEF", "BRING",
  "BRISK", "BROAD", "BROKE", "BROOK", "BROOM", "BROWN", "BRUSH", "BRIDGE", "BRIGHT", "BRONZE",
  "BRACELET", "BREAKFAST", "UMBRELLA", "CELEBRATE", "SHIP", "SHOP", "SHOE", "SHOW", "SHUT",
  "SHADE", "SHAKE", "SHALL", "SHAME", "SHAPE", "SHARE", "SHARK", "SHARP", "SHAVE", "SHEEP",
  "SHEER", "SHEET", "SHELF", "SHELL", "SHIFT", "SHINE", "SHIRT", "SHOCK", "SHOOT", "SHORE",
  "SHORT", "SHOUT", "SHOVE", "SHOWN", "SHADOW", "SHOWER", "SHRIMP", "FLASHLIGHT", "SPACESHIP",
  "WORKSHOP", "THAT", "THEM", "THEN", "THEY", "THIN", "THIS", "THUS", "THANK", "THEFT",
  "THEME", "THERE", "THESE", "THICK", "THIEF", "THING", "THINK", "THIRD", "THORN", "THOSE",
  "THREE", "THREW", "THROW", "THUMB", "THUMP", "THERMOS", "THUNDER", "FEATHER", "LEATHER",
  "PANTHER", "MARATHON", "THERMOMETER", "HAND", "LAND", "BAND", "SAND", "BANK", "PLAN",
  "SCAN", "SPAN", "SWAN", "TANK", "WANT", "DANCE", "FANCY", "GIANT", "GRANT", "PLANT",
  "STAND", "THANK", "ANIMAL", "ANCHOR", "BANANA", "BRANCH", "CANDLE", "CANVAS", "ORANGE",
  "PANCAKE", "SANDWICH", "ELEPHANT", "KANGAROO", "LANTERN", "TORNADO", "VOLCANO", "CORN",
  "DOOR", "FORK", "FORM", "FORT", "FOUR", "HORN", "MORE", "PORK", "PORT", "SORT", "TORN",
  "WORD", "WORK", "WORM", "WORN", "ACORN", "ACTOR", "ANCHOR", "AUTHOR", "BORROW", "CARROT",
  "DOCTOR", "FACTOR", "FOREST", "FORGET", "MIRROR", "ORANGE", "PARROT", "RECORD", "SAILOR",
  "HORIZON", "EXPLORER", "DINOSAUR", "METEORITE", "BALL", "CALL", "FALL", "HALL", "TALL",
  "WALL", "CALM", "HALF", "PALM", "SALT", "WALK", "TALK", "ALIVE", "APPLE", "CAMEL",
  "CANAL", "CHALK", "CORAL", "EQUAL", "FINAL", "LOCAL", "MEDAL", "METAL", "MORAL", "NOVEL",
  "PEDAL", "PETAL", "ROYAL", "SMALL", "STALL", "TOTAL", "WHALE", "ANIMAL", "BALLOON",
  "CRYSTAL", "FESTIVAL", "HOSPITAL", "TERMINAL", "UMBRELLA", "WATERFALL", "READ", "REAL",
  "REAP", "REAR", "REED", "REEF", "REEL", "RELY", "RENT", "REST", "AREA", "BREAD", "BREAK",
  "CREAM", "DREAM", "GREAT", "GREEN", "GREET", "FRESH", "PRESS", "REACH", "REACT", "READY",
  "RELAX", "REPLY", "REWARD", "ROCKET", "STREET", "STREAM", "FOREST", "PRESENT", "TREASURE",
  "CRESCENT", "FIREWORK", "CREATURE", "QUIT", "QUIZ", "AQUA", "QUAD", "QUAIL", "QUAKE",
  "QUART", "QUEEN", "QUERY", "QUEST", "QUEUE", "QUICK", "QUIET", "QUILL", "QUILT", "QUITE",
  "QUOTA", "QUOTE", "QUARTZ", "QUIVER", "QUOKKA", "SQUARE", "SQUASH", "SQUIRREL",
  "AQUARIUM", "TURQUOISE", "EQUATOR", "CLAP", "CLAW", "CLAY", "CLIP", "CLUB", "CLUE",
  "CLAIM", "CLAMP", "CLANG", "CLASH", "CLASS", "CLEAN", "CLEAR", "CLERK", "CLICK", "CLIFF",
  "CLIMB", "CLING", "CLOCK", "CLOSE", "CLOTH", "CLOUD", "CLOWN", "CIRCLE", "CLASSIC",
  "CLIMATE", "CLUSTER", "BICYCLE", "CHOCOLATE", "VOLCANIC", "FLAG", "FLAP", "FLAT", "FLAW",
  "FLEE", "FLEW", "FLIP", "FLOW", "FLAIR", "FLAME", "FLANK", "FLARE", "FLASH", "FLASK",
  "FLEET", "FLESH", "FLICK", "FLING", "FLINT", "FLOAT", "FLOCK", "FLOOD", "FLOOR", "FLORA",
  "FLOUR", "FLUID", "FLUKE", "FLUNG", "FLUSH", "FLUTE", "FLOWER", "FLAMINGO", "BUTTERFLY",
  "SUNFLOWER", "SNOWFLAKE", "WATERFALL", "GRAB", "GRAM", "GRAY", "GREW", "GRID", "GRIM",
  "GRIN", "GRIP", "GRIT", "GROW", "GRACE", "GRADE", "GRAIN", "GRAND", "GRANT", "GRAPE",
  "GRAPH", "GRASP", "GRASS", "GRATE", "GRAVE", "GRAVY", "GRAZE", "GREAT", "GREED", "GREEN",
  "GREET", "GRIEF", "GRILL", "GRIND", "GROAN", "GROOM", "GROOVE", "GROSS", "GROUP", "GROVE",
  "GROWL", "GROWN", "GIRAFFE", "GRANITE", "GRAVITY", "DIAGRAM", "PLAYGROUND", "TELEGRAM",
  "SPIN", "SPOT", "SPUN", "SPACE", "SPADE", "SPANK", "SPARE", "SPARK", "SPAWN", "SPEAK",
  "SPEAR", "SPECK", "SPEED", "SPELL", "SPEND", "SPENT", "SPICE", "SPICY", "SPIDER", "SPIKE",
  "SPILL", "SPINE", "SPITE", "SPLIT", "SPOIL", "SPOKE", "SPOON", "SPORT", "SPOUT", "SPRAY",
  "SPREAD", "SPRING", "SPRINT", "SPARROW", "SPECIAL", "SPECTER", "WHISPER", "PASSPORT",
  "PRAY", "PREP", "PREY", "PROD", "PROM", "PROP", "PROW", "PRICE", "PRIDE", "PRIME", "PRINT",
  "PRIOR", "PRIZE", "PROBE", "PRONE", "PROOF", "PROUD", "PROVE", "PROWL", "PRANK", "PRAWN",
  "APRON", "APRIL", "PRESS", "PRIMARY", "PRINTER", "PROBLEM", "PROGRAM", "PROJECT", "PROMISE",
  "PROTECT", "COMPASS", "PRACTICE", "COAL", "COAT", "CODE", "COIN", "COKE", "COLD", "COLT",
  "COMB", "COME", "CONE", "COOK", "COOL", "COPE", "COPY", "CORD", "CORE", "CORK", "CORN",
  "COST", "COZY", "COACH", "COAST", "COBRA", "COCOA", "COLOR", "COMET", "COMIC", "CORAL",
  "COUCH", "COUGH", "COUNT", "COURT", "COVER", "COOKIE", "COPPER", "CORNER", "COSMOS",
  "COTTAGE", "ACCOUNT", "BALLOON", "CARTOON", "COMPACT", "POPCORN", "VOLCANO", "RACCOON",
  "CHOCOLATE", "DINOSAUR", "TELESCOPE", "HELICOPTER", "MICROPHONE", "INCH", "INTO", "COIN",
  "FIND", "FINE", "JOIN", "KIND", "LINE", "LINK", "MIND", "MINE", "MINT", "NINE", "PINT",
  "RAIN", "RING", "SKIN", "SPIN", "THIN", "TWIN", "VINE", "WIND", "WINE", "WING", "BRAIN",
  "CABIN", "CHAIN", "CHINA", "CLIMB", "DOLPHIN", "PENGUIN", "RAINBOW", "VIOLIN", "WINTER",
  "PUMPKIN", "SUBMARINE", "MOUNTAIN", "FOUNTAIN", "ATOM", "BOAT", "CHAT", "COAT", "DATA",
  "DATE", "FATE", "GATE", "GOAT", "HATE", "LATE", "MATE", "NEAT", "OATH", "RATE", "SEAT",
  "THAT", "WHAT", "CHATEAU", "PIRATE", "SKATEBOARD", "WATERMELON", "ALLIGATOR", "ELEVATOR",
  "CROCODILE", "SKETCHBOOK", "NOTEBOOK", "PAPERCLIP", "BACKPACK", "SUITCASE", "SNOWMAN",
  "SANDCASTLE", "SUNSHINE", "FIREPLACE", "BUTTERCUP", "MOONLIGHT", "STARLIGHT", "PINECONE",
];

// Build runtime dictionary set augmented on Node with /usr/share/dict/words if present
const WORDBOMB_DICT_SET = new Set(WORDBOMB_WORDS.map((w) => w.toUpperCase()));
if (typeof process !== "undefined" && process.versions?.node) {
  import("node:fs")
    .then(({ default: fs }) => {
      if (fs.existsSync("/usr/share/dict/words")) {
        const raw = fs.readFileSync("/usr/share/dict/words", "utf8");
        for (const line of raw.split(/\r?\n/)) {
          const clean = line.trim();
          if (/^[a-zA-Z]{3,20}$/.test(clean)) {
            WORDBOMB_DICT_SET.add(clean.toUpperCase());
          }
        }
      }
    })
    .catch(() => {
      // Built-in dictionary remains active as standalone fallback
    });
}

export function pickNextWordBombPrompt(excludePrompt = null) {
  const pool = excludePrompt
    ? WORDBOMB_PROMPTS.filter((p) => p !== excludePrompt)
    : WORDBOMB_PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Validates a typed Word Bomb submission against the active syllable prompt,
 * used-word list, and English dictionary.
 */
export function validateWordBombSubmission(rawWord, prompt, usedWords = []) {
  const clean = String(rawWord ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3,24}$/.test(clean)) {
    return { ok: false, reason: "Type a single English word (letters only)." };
  }
  const upperPrompt = String(prompt ?? "").toUpperCase();
  if (!clean.includes(upperPrompt)) {
    return { ok: false, reason: `Word must contain "${upperPrompt}".` };
  }
  if (usedWords.includes(clean)) {
    return { ok: false, reason: `"${clean}" has already been used this match.` };
  }
  if (!WORDBOMB_DICT_SET.has(clean)) {
    return { ok: false, reason: `"${clean}" was not recognized in dictionary.` };
  }
  return { ok: true, word: clean };
}

/**
 * Finds candidate words from the built-in curated dictionary matching a prompt.
 */
export function findWordBombCandidates(prompt, usedWords = []) {
  const upperPrompt = String(prompt ?? "").toUpperCase();
  const usedSet = new Set(usedWords.map((w) => w.toUpperCase()));
  return WORDBOMB_WORDS.filter(
    (w) => !usedSet.has(w) && w.includes(upperPrompt),
  );
}
