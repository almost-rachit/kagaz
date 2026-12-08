"use client";

import type { BotDifficulty, GameId } from "@/types/kagaz";

interface SvgProps {
  className?: string;
}

/**
 * Brand Logo Mark: Folded sticky note in bright yellow with hand-drawn "K".
 */
export function KagazBrandMark({ className = "h-10 w-10" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="7"
        y="7"
        width="36"
        height="36"
        rx="8"
        fill="#1E1E24"
      />
      <path
        d="M6 12C6 8.68629 8.68629 6 12 6H34L42 14V36C42 39.3137 39.3137 42 36 42H12C8.68629 42 6 39.3137 6 36V12Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M33 6V14C33 15.1046 33.8954 16 35 16H42"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M16 16V33M28 16L18 25L29 33"
        stroke="#1E1E24"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Hero Composition: Overlapping tabletop stationery with doodle crown,
 * crossed-out bingo sticky note, markers, and playful ink squiggles.
 */
export function HeroStationeryIllustration({
  className = "w-full max-w-[380px]",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 380 230"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Background ink squiggle & playful stars */}
      <path
        d="M22 142C36 122 50 156 64 132C78 108 92 140 105 124"
        stroke="#118AB2"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M294 64C312 46 326 80 344 58C354 46 362 60 366 66"
        stroke="#FF6B6B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M46 48L51 58L62 60L53 67L55 78L46 72L37 78L39 67L30 60L41 58Z"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="332"
        cy="176"
        r="8"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />

      {/* Tilted Coral Sticky Note (Back Layer) */}
      <g transform="rotate(-8 115 110)">
        <rect
          x="64"
          y="48"
          width="118"
          height="122"
          rx="12"
          fill="#1E1E24"
          transform="translate(5 5)"
        />
        <rect
          x="64"
          y="48"
          width="118"
          height="122"
          rx="12"
          fill="#FF6B6B"
          stroke="#1E1E24"
          strokeWidth="3"
        />
        {/* Hand-drawn doodle crown on coral card */}
        <path
          d="M89 96L83 68L105 83L123 62L141 83L163 68L157 96H89Z"
          fill="#FFD166"
          stroke="#1E1E24"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <rect
          x="89"
          y="96"
          width="68"
          height="12"
          rx="4"
          fill="#FFFFFF"
          stroke="#1E1E24"
          strokeWidth="2.8"
        />
        <circle cx="105" cy="102" r="2.5" fill="#1E1E24" />
        <circle cx="123" cy="102" r="2.5" fill="#1E1E24" />
        <circle cx="141" cy="102" r="2.5" fill="#1E1E24" />
        <path
          d="M84 128H154M84 144H132"
          stroke="#1E1E24"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Main Cream Bingo Sheet (Front Center) */}
      <g transform="rotate(4 210 118)">
        <rect
          x="148"
          y="38"
          width="148"
          height="156"
          rx="14"
          fill="#1E1E24"
          transform="translate(5 5)"
        />
        <rect
          x="148"
          y="38"
          width="148"
          height="156"
          rx="14"
          fill="#FFFFFF"
          stroke="#1E1E24"
          strokeWidth="3"
        />
        {/* Yellow Header Tape */}
        <rect
          x="148"
          y="38"
          width="148"
          height="32"
          rx="12"
          fill="#FFD166"
          stroke="#1E1E24"
          strokeWidth="3"
        />
        <text
          x="222"
          y="60"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="15"
          fontWeight="800"
          fontFamily="sans-serif"
          letterSpacing="3"
        >
          BINGO
        </text>
        {/* 3x3 Mini Grid */}
        <path
          d="M196 82V178M246 82V178M162 114H282M162 146H282"
          stroke="#1E1E24"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <text
          x="178"
          y="104"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          7
        </text>
        <text
          x="221"
          y="104"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          14
        </text>
        <text
          x="264"
          y="104"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          21
        </text>
        <text
          x="178"
          y="136"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          3
        </text>
        <text
          x="221"
          y="136"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          19
        </text>
        <text
          x="264"
          y="168"
          textAnchor="middle"
          fill="#1E1E24"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          25
        </text>
        {/* Bold Red Marker X-Marks */}
        <path
          d="M167 88L189 108M189 88L167 108"
          stroke="#FF6B6B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M210 120L232 140M232 120L210 140"
          stroke="#FF6B6B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M253 152L275 172M275 152L253 172"
          stroke="#FF6B6B"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>

      {/* Teal Marker Pen Overlapping Top-Right */}
      <g transform="rotate(28 312 118)">
        <rect
          x="292"
          y="54"
          width="24"
          height="108"
          rx="6"
          fill="#1E1E24"
          transform="translate(4 4)"
        />
        <rect
          x="292"
          y="54"
          width="24"
          height="108"
          rx="6"
          fill="#06D6A0"
          stroke="#1E1E24"
          strokeWidth="2.8"
        />
        <path
          d="M292 84H316"
          stroke="#1E1E24"
          strokeWidth="2.8"
        />
        <path
          d="M296 54L304 34L312 54Z"
          fill="#118AB2"
          stroke="#1E1E24"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </g>

      {/* Cobalt Blue Paper Clip & Squiggle Accent Bottom-Left */}
      <path
        d="M44 180C56 170 72 192 88 182C104 172 118 190 132 180"
        stroke="#1E1E24"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle
        cx="318"
        cy="34"
        r="5"
        fill="#118AB2"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
    </svg>
  );
}

/**
 * 1. 5x5 Bingo Card Art: Tilted bingo card with bold red marker X-marks
 * and a celebratory star burst.
 */
export function BingoCardIllustration({
  className = "h-20 w-20",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Celebratory Star Burst */}
      <path
        d="M78 14L81 21L89 22L83 27L84 35L78 31L72 35L73 27L67 22L75 21Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M14 22L18 18M12 31H17"
        stroke="#118AB2"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Tilted Bingo Card */}
      <g transform="rotate(-7 46 52)">
        <rect
          x="18"
          y="20"
          width="54"
          height="62"
          rx="8"
          fill="#1E1E24"
          transform="translate(3 3)"
        />
        <rect
          x="18"
          y="20"
          width="54"
          height="62"
          rx="8"
          fill="#FFFFFF"
          stroke="#1E1E24"
          strokeWidth="2.6"
        />
        <rect
          x="18"
          y="20"
          width="54"
          height="16"
          rx="7"
          fill="#FFD166"
          stroke="#1E1E24"
          strokeWidth="2.6"
        />
        <path
          d="M36 38V78M54 38V78M21 52H69M21 66H69"
          stroke="#1E1E24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Red Marker X Marks */}
        <path
          d="M23 41L32 49M32 41L23 49"
          stroke="#FF6B6B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M41 55L50 63M50 55L41 63"
          stroke="#FF6B6B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M58 69L67 76M67 69L58 76"
          stroke="#FF6B6B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * 2. Name, Place, Animal, Thing Art: 4 playful mini-doodles arranged in a quadrant
 * (nametag, map pin, cute cat, lightbulb) with a stopwatch.
 */
export function NpatQuadrantIllustration({
  className = "h-20 w-20",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Quadrant Backing Badge */}
      <rect
        x="11"
        y="17"
        width="66"
        height="66"
        rx="14"
        fill="#1E1E24"
        transform="translate(3 3)"
      />
      <rect
        x="11"
        y="17"
        width="66"
        height="66"
        rx="14"
        fill="#FFFFFF"
        stroke="#1E1E24"
        strokeWidth="2.6"
      />
      {/* Divider Cross */}
      <path
        d="M44 19V81M13 50H75"
        stroke="#1E1E24"
        strokeWidth="2.2"
      />

      {/* Q1: Nametag (Top-Left) */}
      <rect
        x="17"
        y="26"
        width="21"
        height="15"
        rx="4"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.2"
      />
      <path
        d="M21 33H34"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Q2: Map Pin (Top-Right) */}
      <path
        d="M60 41C60 41 67 34.5 67 29.5C67 25.9101 63.866 23 60 23C56.134 23 53 25.9101 53 29.5C53 34.5 60 41 60 41Z"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="29.5" r="2.2" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="1.6" />

      {/* Q3: Cute Cat Head (Bottom-Left) */}
      <path
        d="M19 63L21 56L26 60H30L35 56L37 63V71C37 73.7614 34.7614 76 32 76H24C21.2386 76 19 73.7614 19 71V63Z"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="66.5" r="1.4" fill="#1E1E24" />
      <circle cx="31.5" cy="66.5" r="1.4" fill="#1E1E24" />
      <path d="M26.5 70.5H29.5" stroke="#1E1E24" strokeWidth="1.8" strokeLinecap="round" />

      {/* Q4: Lightbulb (Bottom-Right) */}
      <path
        d="M60 56C56.134 56 53 59.134 53 63C53 65.5 54.4 67.6 56.5 68.8V72H63.5V68.8C65.6 67.6 67 65.5 67 63C67 59.134 63.866 56 60 56Z"
        fill="#118AB2"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M57 76H63" stroke="#1E1E24" strokeWidth="2.2" strokeLinecap="round" />

      {/* Stopwatch Accent Top-Right */}
      <circle
        cx="76"
        cy="24"
        r="12"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
      <path
        d="M73 10H79M76 10V12M76 19V24L80 26"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 3. Scribble Art: Wooden pencil mid-stroke drawing a looping colorful squiggle line.
 */
export function ScribblePencilIllustration({
  className = "h-20 w-20",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Looping Multi-Color Squiggle Line */}
      <path
        d="M14 70C26 84 44 68 38 56C32 46 20 58 32 70C46 82 64 70 68 62"
        stroke="#FF6B6B"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M36 62C46 52 54 78 72 68C80 63 84 56 84 56"
        stroke="#06D6A0"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M16 40C24 28 38 42 48 30"
        stroke="#118AB2"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Tilted Wooden Pencil Mid-Stroke */}
      <g transform="rotate(36 58 40)">
        <rect
          x="49"
          y="12"
          width="16"
          height="46"
          rx="3"
          fill="#1E1E24"
          transform="translate(2.5 2.5)"
        />
        {/* Eraser Top */}
        <rect
          x="49"
          y="10"
          width="16"
          height="10"
          rx="3"
          fill="#FF6B6B"
          stroke="#1E1E24"
          strokeWidth="2.5"
        />
        {/* Metal Collar */}
        <rect
          x="49"
          y="19"
          width="16"
          height="6"
          fill="#FFFFFF"
          stroke="#1E1E24"
          strokeWidth="2.4"
        />
        {/* Yellow Pencil Barrel */}
        <rect
          x="49"
          y="25"
          width="16"
          height="32"
          fill="#FFD166"
          stroke="#1E1E24"
          strokeWidth="2.5"
        />
        <path d="M57 25V57" stroke="#1E1E24" strokeWidth="2" />
        {/* Wood Cone + Graphite Tip */}
        <path
          d="M49 57L57 73L65 57Z"
          fill="#FAF8F5"
          stroke="#1E1E24"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M54.5 67L57 73L59.5 67Z" fill="#1E1E24" />
      </g>
    </svg>
  );
}

/**
 * 4. Dots & Boxes Art: Connected 3x3 dot grid with one completed square
 * shaded in highlighter teal with a player initial inside.
 */
export function DotsBoxesIllustration({
  className = "h-20 w-20",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="12"
        y="12"
        width="72"
        height="72"
        rx="14"
        fill="#1E1E24"
        transform="translate(3 3)"
      />
      <rect
        x="12"
        y="12"
        width="72"
        height="72"
        rx="14"
        fill="#FFFFFF"
        stroke="#1E1E24"
        strokeWidth="2.6"
      />

      {/* Completed Box Shaded in Highlighter Teal */}
      <rect
        x="48"
        y="24"
        width="24"
        height="24"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.8"
      />
      <text
        x="60"
        y="41"
        textAnchor="middle"
        fill="#1E1E24"
        fontSize="14"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        K
      </text>

      {/* Extra Connected Ink Lines */}
      <path
        d="M24 24H48M24 24V48M24 48H48M48 48V72"
        stroke="#118AB2"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M24 72H48"
        stroke="#FF6B6B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* 3x3 Chunky Dots */}
      {[24, 48, 72].map((cy) =>
        [24, 48, 72].map((cx) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="4.2"
            fill="#1E1E24"
          />
        )),
      )}
    </svg>
  );
}

/**
 * Dispatcher for the 4 hand-crafted Game Artwork Illustrations.
 */
export function GameArtwork({
  gameId,
  className = "h-20 w-20",
}: {
  gameId: GameId;
  className?: string;
}) {
  switch (gameId) {
    case "bingo":
      return <BingoCardIllustration className={className} />;
    case "npat":
      return <NpatQuadrantIllustration className={className} />;
    case "scribble":
      return <ScribblePencilIllustration className={className} />;
    case "dots":
      return <DotsBoxesIllustration className={className} />;
  }
}

/**
 * Thick-stroke, hand-drawn Sound Toggle Icon.
 */
export function SoundToggleIcon({
  enabled,
  className = "h-4 w-4",
}: {
  enabled: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M11 5L6 9H3V15H6L11 19V5Z"
        fill={enabled ? "#FFD166" : "#FAF8F5"}
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {enabled ? (
        <>
          <path
            d="M15.5 8.5C16.7 9.7 16.7 14.3 15.5 15.5"
            stroke="#06D6A0"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M18.5 6C21 8.8 21 15.2 18.5 18"
            stroke="#1E1E24"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      ) : (
        <path
          d="M15.5 9.5L20.5 14.5M20.5 9.5L15.5 14.5"
          stroke="#FF6B6B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/**
 * Hand-drawn Room Copy Icon.
 */
export function RoomCopyIcon({
  copied = false,
  className = "h-4 w-4",
}: {
  copied?: boolean;
  className?: string;
}) {
  if (copied) {
    return <CheckDoodleIcon className={className} />;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="8"
        y="4"
        width="12"
        height="13"
        rx="3"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.3"
      />
      <rect
        x="4"
        y="8"
        width="12"
        height="13"
        rx="3"
        fill="#FFFFFF"
        stroke="#1E1E24"
        strokeWidth="2.3"
      />
      <path
        d="M7.5 13H12.5M7.5 16.5H11"
        stroke="#1E1E24"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Thick-stroke hand-drawn Back Button Arrow Icon.
 */
export function BackArrowIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M19 12H6M11 6L5 12L11 18"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Hand-drawn Trophy / Leaderboard Icon.
 */
export function TrophyDoodleIcon({ className = "h-5 w-5" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7 4H17V10C17 12.7614 14.7614 15 12 15C9.23858 15 7 12.7614 7 10V4Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H4.5C4.5 9.5 5.5 11 7 11M17 6H19.5C19.5 9.5 18.5 11 17 11"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 15V19M8.5 20H15.5"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Hand-drawn Checkmark, Cross, and Pencil Icons.
 */
export function CheckDoodleIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M5 13L10 18L19 7"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CrossDoodleIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 6L18 18M18 6L6 18"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PencilDoodleIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M15.5 4.5L19.5 8.5L8.5 19.5L4 20L4.5 15.5L15.5 4.5Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M13 7L17 11" stroke="#1E1E24" strokeWidth="2.2" />
    </svg>
  );
}

const AVATAR_BG = ["#FFD166", "#FF6B6B", "#06D6A0", "#118AB2"] as const;

/**
 * Playful hand-drawn Player Avatar Buddy with deterministic ink doodle face.
 */
export function PlayerAvatarBadge({
  seed,
  className = "h-7 w-7",
}: {
  seed: string;
  className?: string;
}) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const bg = AVATAR_BG[hash % AVATAR_BG.length];
  const variant = hash % 3;

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2.5"
        y="2.5"
        width="23"
        height="23"
        rx="7"
        fill={bg}
        stroke="#1E1E24"
        strokeWidth="2.3"
      />
      <circle cx="9.5" cy="11.5" r="1.6" fill="#1E1E24" />
      {variant === 1 ? (
        <path
          d="M16.5 11.5H19.5"
          stroke="#1E1E24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <circle cx="18.5" cy="11.5" r="1.6" fill="#1E1E24" />
      )}
      {variant === 2 ? (
        <path
          d="M9.5 17C11 19 17 19 18.5 17"
          stroke="#1E1E24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M10 17.5H18"
          stroke="#1E1E24"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/**
 * Beginner Bot Face: Friendly smiley bot with teal chassis and bobble antenna.
 */
export function BeginnerBotFaceIcon({ className = "h-7 w-7" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 4V9" stroke="#1E1E24" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="18" cy="4" r="2.2" fill="#FFD166" stroke="#1E1E24" strokeWidth="2" />
      <rect
        x="5"
        y="9"
        width="26"
        height="22"
        rx="7"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
      <rect
        x="2"
        y="16"
        width="3"
        height="7"
        rx="1.5"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2"
      />
      <rect
        x="31"
        y="16"
        width="3"
        height="7"
        rx="1.5"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2"
      />
      <circle cx="13" cy="18" r="2" fill="#1E1E24" />
      <circle cx="23" cy="18" r="2" fill="#1E1E24" />
      <path
        d="M12.5 24C14.5 26.5 21.5 26.5 23.5 24"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Medium Bot Face: Focused visor bot with sticky-yellow head and cobalt visor.
 */
export function MediumBotFaceIcon({ className = "h-7 w-7" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 5L18 9L22 5"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="5"
        y="9"
        width="26"
        height="22"
        rx="6"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
      <rect
        x="9"
        y="14"
        width="18"
        height="7"
        rx="3.5"
        fill="#118AB2"
        stroke="#1E1E24"
        strokeWidth="2.2"
      />
      <path
        d="M12.5 17.5H15.5M20.5 17.5H23.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13 25.5H23"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Pro Bot Face: Crowned boss bot in highlighter coral with golden crown.
 */
export function ProBotFaceIcon({ className = "h-7 w-7" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10 11L9 4L14.5 7.5L18 3L21.5 7.5L27 4L26 11H10Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <rect
        x="5"
        y="11"
        width="26"
        height="21"
        rx="6"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
      <path
        d="M11 17L15 19M25 17L21 19"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="13" cy="20" r="1.8" fill="#1E1E24" />
      <circle cx="23" cy="20" r="1.8" fill="#1E1E24" />
      <path
        d="M12 26.5H24"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M15 24.5V28.5M18 24.5V28.5M21 24.5V28.5"
        stroke="#1E1E24"
        strokeWidth="1.9"
      />
    </svg>
  );
}

/**
 * Dispatches custom Bot Face SVG icon based on difficulty tier.
 */
export function BotFaceIcon({
  difficulty,
  className = "h-7 w-7",
}: {
  difficulty: BotDifficulty;
  className?: string;
}) {
  switch (difficulty) {
    case "beginner":
      return <BeginnerBotFaceIcon className={className} />;
    case "medium":
      return <MediumBotFaceIcon className={className} />;
    case "pro":
      return <ProBotFaceIcon className={className} />;
  }
}
