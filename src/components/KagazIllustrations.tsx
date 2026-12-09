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
 * 5. Word Bomb Art: Ticking cartoon bomb with fuse sparks and "CH" prompt badge.
 */
export function WordBombIllustration({
  className = "h-20 w-20",
}: SvgProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Spark Burst at Fuse Tip */}
      <path
        d="M72 14L75 21L82 22L76 27L78 34L72 30L66 34L68 27L62 22L69 21Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M52 28C56 18 65 18 70 23"
        stroke="#FF6B6B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Bomb Cap */}
      <rect
        x="38"
        y="25"
        width="18"
        height="10"
        rx="3"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.6"
      />
      {/* Bomb Body + Hard Shadow */}
      <circle cx="48" cy="59" r="27" fill="#1E1E24" transform="translate(3 3)" />
      <circle
        cx="46"
        cy="58"
        r="27"
        fill="#2B2D3A"
        stroke="#1E1E24"
        strokeWidth="2.8"
      />
      {/* Glossy Highlight */}
      <path
        d="M28 46C31 40 36 37 42 36"
        stroke="#F8F9FA"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Prompt Sticker on Bomb */}
      <rect
        x="28"
        y="48"
        width="36"
        height="21"
        rx="6"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.5"
      />
      <text
        x="46"
        y="63.5"
        textAnchor="middle"
        fill="#1E1E24"
        fontSize="14"
        fontWeight="900"
        fontFamily="sans-serif"
      >
        CH
      </text>
    </svg>
  );
}

/**
 * 6. Ultimate Tic-Tac-Toe Art: 3x3 macro grid containing mini X/O cells & glowing center win.
 */
export function UltimateTttIllustration({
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
      {/* Active Highlighted Center Mini-Board */}
      <rect
        x="38"
        y="38"
        width="20"
        height="20"
        rx="4"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2"
      />
      {/* Macro 3x3 Dividers */}
      <path
        d="M36 18V78M60 18V78M18 36H78M18 60H78"
        stroke="#1E1E24"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Bold X Top-Left */}
      <path
        d="M21 21L31 31M31 21L21 31"
        stroke="#FF6B6B"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Bold O Top-Right */}
      <circle
        cx="70"
        cy="26"
        r="5.5"
        stroke="#06D6A0"
        strokeWidth="3.4"
      />
      {/* Center Bold X */}
      <path
        d="M43 43L53 53M53 43L43 53"
        stroke="#1E1E24"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Bold O Bottom-Right */}
      <circle
        cx="70"
        cy="70"
        r="5.5"
        stroke="#118AB2"
        strokeWidth="3.4"
      />
    </svg>
  );
}

/**
 * 7. Grid Battleship Art: 8x8 sea radar sheet with ship hull & hit starburst.
 */
export function BattleshipIllustration({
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
        fill="#E0F2FE"
        stroke="#1E1E24"
        strokeWidth="2.6"
      />
      {/* Grid Lines */}
      <path
        d="M36 14V82M60 14V82M14 36H82M14 60H82"
        stroke="#118AB2"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      {/* Naval Ship Pill */}
      <rect
        x="21"
        y="40"
        width="54"
        height="16"
        rx="8"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.6"
      />
      {/* Hit Starburst on Ship */}
      <path
        d="M48 35L51 43L59 44L53 49L55 57L48 52L41 57L43 49L37 44L45 43Z"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Splash Dots */}
      <circle cx="25" cy="25" r="3.5" fill="#118AB2" stroke="#1E1E24" strokeWidth="1.8" />
      <circle cx="70" cy="70" r="3.5" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="1.8" />
    </svg>
  );
}

/**
 * Bouncy "SELECTED" SVG stamp badge for active game cards.
 */
export function SelectedStampBadge({ className = "h-7 w-24" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 112 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="3"
        width="108"
        height="26"
        rx="8"
        fill="#1E1E24"
      />
      <rect
        x="0"
        y="1"
        width="108"
        height="26"
        rx="8"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.4"
      />
      <circle cx="14" cy="14" r="7" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="1.8" />
      <path
        d="M10.5 14L13 16.5L17.8 11.5"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="26"
        y="18.2"
        fill="#1E1E24"
        fontSize="12"
        fontWeight="900"
        letterSpacing="0.8"
      >
        SELECTED
      </text>
    </svg>
  );
}

/**
 * Custom Artwork 8: Just Chat (Overlapping doodle speech bubbles on lined paper)
 */
export function JustChatIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <rect
        x="14"
        y="14"
        width="48"
        height="34"
        rx="11"
        fill="#1E1E24"
        transform="translate(3 3)"
      />
      <path
        d="M14 25C14 18.9249 18.9249 14 25 14H51C57.0751 14 62 18.9249 62 25V37C62 43.0751 57.0751 48 51 48H28L18 55V48C15.5 46.8 14 42.5 14 37V25Z"
        fill="#06D6A0"
        stroke="#1E1E24"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <circle cx="29" cy="31" r="3" fill="#1E1E24" />
      <circle cx="38" cy="31" r="3" fill="#1E1E24" />
      <circle cx="47" cy="31" r="3" fill="#1E1E24" />

      <rect
        x="30"
        y="40"
        width="44"
        height="30"
        rx="10"
        fill="#1E1E24"
        transform="translate(3 3)"
      />
      <path
        d="M30 50C30 44.4772 34.4772 40 40 40H64C69.5228 40 74 44.4772 74 50V60C74 65.5228 69.5228 70 64 70H66L70 76L59 70H40C34.4772 70 30 65.5228 30 60V50Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M40 52H64M40 60H57" stroke="#1E1E24" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Custom Artwork 9: Wordle (3x3 crisp paper grid with green, yellow, neutral tiles)
 */
export function WordleGridIllustration({ className = "h-20 w-20" }: SvgProps) {
  const tiles = [
    { bg: "#FAF8F5", ch: "K", text: "#1E1E24" },
    { bg: "#FFD166", ch: "A", text: "#1E1E24" },
    { bg: "#06D6A0", ch: "G", text: "#1E1E24" },
    { bg: "#06D6A0", ch: "W", text: "#1E1E24" },
    { bg: "#94A3B8", ch: "O", text: "#1E1E24" },
    { bg: "#FFD166", ch: "R", text: "#1E1E24" },
    { bg: "#06D6A0", ch: "D", text: "#1E1E24" },
    { bg: "#06D6A0", ch: "L", text: "#1E1E24" },
    { bg: "#06D6A0", ch: "E", text: "#1E1E24" },
  ];
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <rect x="13" y="13" width="64" height="64" rx="12" fill="#1E1E24" />
      <rect x="10" y="10" width="64" height="64" rx="12" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2.8" />
      {tiles.map((t, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        const x = 16 + c * 18;
        const y = 16 + r * 18;
        return (
          <g key={idx}>
            <rect
              x={x}
              y={y}
              width="16"
              height="16"
              rx="3.5"
              fill={t.bg}
              stroke="#1E1E24"
              strokeWidth="2"
            />
            <text
              x={x + 8}
              y={y + 11.5}
              textAnchor="middle"
              fill={t.text}
              fontSize="9.5"
              fontWeight="900"
            >
              {t.ch}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Custom Artwork 10: Truth or Dare (Dual flipped coral & cobalt paper cards)
 */
export function TruthDareIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <g transform="rotate(-10 34 44)">
        <rect x="14" y="18" width="38" height="52" rx="9" fill="#1E1E24" transform="translate(3 3)" />
        <rect x="14" y="18" width="38" height="52" rx="9" fill="#118AB2" stroke="#1E1E24" strokeWidth="2.8" />
        <text x="33" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">?</text>
        <text x="33" y="61" textAnchor="middle" fill="#FFD166" fontSize="8" fontWeight="900">TRUTH</text>
      </g>
      <g transform="rotate(9 55 46)">
        <rect x="37" y="20" width="38" height="52" rx="9" fill="#1E1E24" transform="translate(3 3)" />
        <rect x="37" y="20" width="38" height="52" rx="9" fill="#FF6B6B" stroke="#1E1E24" strokeWidth="2.8" />
        <text x="56" y="47" textAnchor="middle" fill="#1E1E24" fontSize="22" fontWeight="900">!</text>
        <text x="56" y="63" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">DARE</text>
      </g>
    </svg>
  );
}

/**
 * Custom Artwork 11: Guess the Teacher (Chalkboard, glasses, chalk, coffee mug)
 */
export function GuessTeacherIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      {/* Chalkboard */}
      <rect x="11" y="13" width="66" height="44" rx="7" fill="#1E1E24" transform="translate(3 3)" />
      <rect x="11" y="13" width="66" height="44" rx="7" fill="#1E5F4E" stroke="#1E1E24" strokeWidth="2.8" />
      <path d="M19 25H44M19 34H37" stroke="#F8F9FA" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="4 3" />
      {/* Chalk sticks on tray */}
      <rect x="15" y="54" width="58" height="5" rx="2" fill="#FFD166" stroke="#1E1E24" strokeWidth="2" />
      <rect x="22" y="50" width="12" height="4" rx="1.5" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="1.6" />
      {/* Glasses */}
      <circle cx="31" cy="69" r="8" fill="#BAE6FD" stroke="#1E1E24" strokeWidth="2.5" />
      <circle cx="51" cy="69" r="8" fill="#BAE6FD" stroke="#1E1E24" strokeWidth="2.5" />
      <path d="M39 68H43" stroke="#1E1E24" strokeWidth="2.6" strokeLinecap="round" />
      {/* Coffee mug */}
      <rect x="61" y="61" width="16" height="16" rx="4" fill="#FF6B6B" stroke="#1E1E24" strokeWidth="2.3" />
      <path d="M77 65C80 65 80 73 77 73" stroke="#1E1E24" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M66 57C65 55 68 54 67 52M71 57C70 55 73 54 72 52" stroke="#1E1E24" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Custom Artwork 12: Contact (Two doodle lightning bolts meeting over letters)
 */
export function ContactIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      {/* Background Letter Tiles */}
      <rect x="12" y="42" width="26" height="30" rx="7" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2.6" />
      <rect x="50" y="42" width="26" height="30" rx="7" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2.6" />
      <text x="25" y="63" textAnchor="middle" fill="#1E1E24" fontSize="16" fontWeight="900">S</text>
      <text x="63" y="63" textAnchor="middle" fill="#1E1E24" fontSize="16" fontWeight="900">T</text>
      {/* Left Lightning Bolt */}
      <path
        d="M20 14L35 14L29 26L41 26L23 43L27 30L15 30L20 14Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Right Lightning Bolt */}
      <path
        d="M68 14L53 14L59 26L47 26L65 43L61 30L73 30L68 14Z"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Spark Burst */}
      <circle cx="44" cy="34" r="4.5" fill="#06D6A0" stroke="#1E1E24" strokeWidth="2" />
    </svg>
  );
}

/**
 * Custom Artwork 13: UNO (Fanned Red, Yellow, Blue, Green & Black Wild notebook cards)
 */
export function UnoCardIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <g transform="rotate(-14 32 48)">
        <rect x="14" y="20" width="32" height="46" rx="7" fill="#118AB2" stroke="#1E1E24" strokeWidth="2.6" />
        <ellipse cx="30" cy="43" rx="11" ry="15" transform="rotate(20 30 43)" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2" />
        <text x="30" y="48" textAnchor="middle" fill="#118AB2" fontSize="13" fontWeight="900">+2</text>
      </g>
      <g transform="rotate(2 44 45)">
        <rect x="28" y="18" width="32" height="46" rx="7" fill="#FF6B6B" stroke="#1E1E24" strokeWidth="2.6" />
        <ellipse cx="44" cy="41" rx="11" ry="15" transform="rotate(20 44 41)" fill="#FFD166" stroke="#1E1E24" strokeWidth="2" />
        <text x="44" y="46" textAnchor="middle" fill="#1E1E24" fontSize="14" fontWeight="900">7</text>
      </g>
      <g transform="rotate(16 58 48)">
        <rect x="42" y="22" width="32" height="46" rx="7" fill="#1E1E24" stroke="#1E1E24" strokeWidth="2.6" />
        <path d="M47 44C47 37 52 32 58 32V44H47Z" fill="#FF6B6B" />
        <path d="M58 32C64 32 69 37 69 44H58V32Z" fill="#118AB2" />
        <path d="M47 44H58V56C52 56 47 51 47 44Z" fill="#FFD166" />
        <path d="M58 44H69C69 51 64 56 58 56V44Z" fill="#06D6A0" />
        <circle cx="58" cy="44" r="11" stroke="#FFFFFF" strokeWidth="2" />
      </g>
    </svg>
  );
}

/**
 * Custom Artwork 14: Chess with Timers (Notebook 4x4 grid corners + King & Stopwatch)
 */
export function ChessBoardIllustration({ className = "h-20 w-20" }: SvgProps) {
  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <rect x="12" y="16" width="52" height="52" rx="8" fill="#1E1E24" transform="translate(3 3)" />
      <rect x="12" y="16" width="52" height="52" rx="8" fill="#FAF8F5" stroke="#1E1E24" strokeWidth="2.6" />
      <rect x="14" y="18" width="24" height="24" fill="#CBD5E1" />
      <rect x="38" y="42" width="24" height="24" fill="#CBD5E1" />
      {/* Mini White King silhouette */}
      <path d="M38 24V30M35 27H41" stroke="#1E1E24" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M29 36C29 32 33 30 38 33C43 30 47 32 47 36L44 48H32L29 36Z" fill="#FFD166" stroke="#1E1E24" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="29" y="48" width="18" height="5.5" rx="2" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2.2" />
      {/* Mini Chess Clock */}
      <circle cx="67" cy="61" r="14" fill="#06D6A0" stroke="#1E1E24" strokeWidth="2.5" />
      <path d="M67 45V48M63 44H71" stroke="#1E1E24" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M67 61V54M67 61L72 64" stroke="#1E1E24" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Dispatcher for all hand-crafted Game Artwork Illustrations.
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
    case "wordbomb":
      return <WordBombIllustration className={className} />;
    case "uttt":
      return <UltimateTttIllustration className={className} />;
    case "battleship":
      return <BattleshipIllustration className={className} />;
    case "justchat":
      return <JustChatIllustration className={className} />;
    case "wordle":
      return <WordleGridIllustration className={className} />;
    case "truthdare":
      return <TruthDareIllustration className={className} />;
    case "guessteacher":
      return <GuessTeacherIllustration className={className} />;
    case "contact":
      return <ContactIllustration className={className} />;
    case "uno":
      return <UnoCardIllustration className={className} />;
    case "chess":
      return <ChessBoardIllustration className={className} />;
  }
}

/**
 * Hand-drawn Sun & Moon Theme Icons.
 */
export function ThemeSunIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle
        cx="12"
        cy="12"
        r="5"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.4"
      />
      <path
        d="M12 2V4.5M12 19.5V22M2 12H4.5M19.5 12H22M4.9 4.9L6.8 6.8M17.2 17.2L19.1 19.1M19.1 4.9L17.2 6.8M6.8 17.2L4.9 19.1"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ThemeMoonIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Hand-drawn Heart Life Icon for Word Bomb.
 */
export function HeartDoodleIcon({
  alive = true,
  className = "h-4 w-4",
}: {
  alive?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 20.5C12 20.5 4 14.8 4 9.2C4 6.5 6.1 4.5 8.6 4.5C10.2 4.5 11.4 5.4 12 6.6C12.6 5.4 13.8 4.5 15.4 4.5C17.9 4.5 20 6.5 20 9.2C20 14.8 12 20.5 12 20.5Z"
        fill={alive ? "#FF6B6B" : "#CBD5E1"}
        stroke="#1E1E24"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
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

export const AVATAR_COUNT = 8;

export const AVATAR_INK_COLORS = [
  { hex: "#1E1E24", label: "Charcoal Ink" },
  { hex: "#FF6B6B", label: "Coral Ink" },
  { hex: "#118AB2", label: "Cobalt Ink" },
  { hex: "#059669", label: "Emerald Ink" },
  { hex: "#9333EA", label: "Plum Ink" },
] as const;

export const DOODLE_AVATAR_NAMES = [
  "Smiley",
  "Shades",
  "Cat",
  "Frog",
  "Star",
  "Bear",
  "Goggles",
  "Blob",
] as const;

const AVATAR_STICKER_BG = [
  "#FFD166",
  "#FCA5A5",
  "#99F6E4",
  "#A7F3D0",
  "#FDE68A",
  "#FDBA74",
  "#BAE6FD",
  "#DDD6FE",
] as const;

/**
 * Floating Doodle Paper Crown icon awarded to the active room leaderboard leader.
 */
export function PaperCrownIcon({ className = "h-5 w-5" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3 18L2 6L9 11.5L14 3.5L19 11.5L26 6L25 18H3Z"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect
        x="3"
        y="18"
        width="22"
        height="4"
        rx="1.5"
        fill="#FF6B6B"
        stroke="#1E1E24"
        strokeWidth="2"
      />
      <circle cx="14" cy="13" r="1.4" fill="#118AB2" />
    </svg>
  );
}

/**
 * Hand-drawn Question Mark doodle badge for the How to Play rule drawer button.
 */
export function QuestionMarkDoodleIcon({ className = "h-4 w-4" }: SvgProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        fill="#FFD166"
        stroke="#1E1E24"
        strokeWidth="2.2"
      />
      <path
        d="M9.5 9.2C9.5 7.8 10.6 6.8 12 6.8C13.4 6.8 14.5 7.8 14.5 9.1C14.5 10.6 12.2 11 12 12.8"
        stroke="#1E1E24"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="12" cy="16.5" r="1.35" fill="#1E1E24" />
    </svg>
  );
}

/**
 * Playful hand-drawn Player Avatar Buddy supporting 8 distinct doodle faces and 5 ink border colors.
 */
export function PlayerAvatarBadge({
  seed,
  avatarId,
  avatarColor,
  className = "h-7 w-7",
}: {
  seed: string;
  avatarId?: number;
  avatarColor?: number;
  className?: string;
}) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const resolvedAvatar =
    typeof avatarId === "number"
      ? ((avatarId % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT
      : hash % AVATAR_COUNT;
  const resolvedColorIdx =
    typeof avatarColor === "number"
      ? ((avatarColor % AVATAR_INK_COLORS.length) + AVATAR_INK_COLORS.length) %
        AVATAR_INK_COLORS.length
      : hash % AVATAR_INK_COLORS.length;

  const borderStroke = AVATAR_INK_COLORS[resolvedColorIdx].hex;
  const stickerBg = AVATAR_STICKER_BG[resolvedAvatar];

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Crisp sticker backing so even dark ink rings pop in Dark Mode */}
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8.5"
        fill={stickerBg}
        stroke={borderStroke}
        strokeWidth="3.2"
      />

      {resolvedAvatar === 0 && (
        <>
          <circle cx="11" cy="13" r="1.8" fill="#1E1E24" />
          <circle cx="21" cy="13" r="1.8" fill="#1E1E24" />
          <path
            d="M10.5 18.5C12.5 21.5 19.5 21.5 21.5 18.5"
            stroke="#1E1E24"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="8" cy="16.5" r="1.3" fill="#FF6B6B" />
          <circle cx="24" cy="16.5" r="1.3" fill="#FF6B6B" />
        </>
      )}

      {resolvedAvatar === 1 && (
        <>
          <rect
            x="6.5"
            y="10"
            width="8.5"
            height="5.5"
            rx="2"
            fill="#1E1E24"
          />
          <rect
            x="17"
            y="10"
            width="8.5"
            height="5.5"
            rx="2"
            fill="#1E1E24"
          />
          <path d="M14.5 12.2H17.5" stroke="#1E1E24" strokeWidth="2.2" />
          <path
            d="M11 20C13.5 21.5 18.5 21 21 19"
            stroke="#1E1E24"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      )}

      {resolvedAvatar === 2 && (
        <>
          <path
            d="M7 10L9.5 6L12.5 9.5M19.5 9.5L22.5 6L25 10"
            stroke="#1E1E24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="11.5" cy="14" r="1.6" fill="#1E1E24" />
          <path
            d="M18.5 14H22"
            stroke="#1E1E24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M14 18.5L16 17L18 18.5"
            stroke="#1E1E24"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M6 16H9M23 16H26" stroke="#1E1E24" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

      {resolvedAvatar === 3 && (
        <>
          <circle cx="10.5" cy="10.5" r="3.4" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2" />
          <circle cx="21.5" cy="10.5" r="3.4" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2" />
          <circle cx="10.5" cy="10.5" r="1.5" fill="#1E1E24" />
          <circle cx="21.5" cy="10.5" r="1.5" fill="#1E1E24" />
          <path
            d="M9 18.5C12 22 20 22 23 18.5"
            stroke="#1E1E24"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {resolvedAvatar === 4 && (
        <>
          <path
            d="M16 6L18.5 11.2L24.2 12L20 16L21 21.8L16 19L11 21.8L12 16L7.8 12L13.5 11.2L16 6Z"
            fill="#FFFFFF"
            stroke="#1E1E24"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13.8" cy="14.5" r="1.2" fill="#1E1E24" />
          <circle cx="18.2" cy="14.5" r="1.2" fill="#1E1E24" />
        </>
      )}

      {resolvedAvatar === 5 && (
        <>
          <circle cx="9" cy="8.5" r="2.8" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2" />
          <circle cx="23" cy="8.5" r="2.8" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="2" />
          <path d="M9.5 14H12.5M19.5 14H22.5" stroke="#1E1E24" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="16" cy="18.5" rx="4.2" ry="3.2" fill="#FFFFFF" stroke="#1E1E24" strokeWidth="1.8" />
          <circle cx="16" cy="17.8" r="1.3" fill="#1E1E24" />
        </>
      )}

      {resolvedAvatar === 6 && (
        <>
          <rect x="6.5" y="10" width="19" height="7" rx="3.5" fill="#118AB2" stroke="#1E1E24" strokeWidth="2" />
          <path d="M10.5 13.5H13.5M18.5 13.5H21.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="16" cy="21" r="2.2" fill="#FF6B6B" stroke="#1E1E24" strokeWidth="1.8" />
        </>
      )}

      {resolvedAvatar === 7 && (
        <>
          <path
            d="M9 22V13C9 9.1 12.1 6.5 16 6.5C19.9 6.5 23 9.1 23 13V22L19.5 19.5L16 22L12.5 19.5L9 22Z"
            fill="#FFFFFF"
            stroke="#1E1E24"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="13" r="1.4" fill="#1E1E24" />
          <circle cx="18.5" cy="13" r="1.4" fill="#1E1E24" />
          <path d="M14 16.5H18" stroke="#FF6B6B" strokeWidth="2" strokeLinecap="round" />
        </>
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
