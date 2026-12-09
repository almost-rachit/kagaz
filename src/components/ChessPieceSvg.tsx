"use client";

export type ChessPieceType = "p" | "n" | "b" | "r" | "q" | "k";
export type ChessPieceColor = "w" | "b";

interface ChessPieceSvgProps {
  type: ChessPieceType;
  color: ChessPieceColor;
  className?: string;
}

/**
 * Custom hand-crafted notebook Chess Piece SVGs designed for crisp legibility
 * across both Light and Dark chessboard squares.
 */
export function ChessPieceSvg({
  type,
  color,
  className = "h-9 w-9",
}: ChessPieceSvgProps) {
  const isWhite = color === "w";
  const fill = isWhite ? "#FFFDF7" : "#242838";
  const stroke = isWhite ? "#1E1E24" : "#11131B";
  const accentStroke = isWhite ? "#1E1E24" : "#F8F9FA";

  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {type === "p" && (
        <>
          <circle
            cx="22"
            cy="14"
            r="6.2"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <path
            d="M15 24C15 21.5 17.8 20 22 20C26.2 20 29 21.5 29 24L27.5 31H16.5L15 24Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="12"
            y="31.5"
            width="20"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
          {!isWhite && (
            <circle cx="22" cy="14" r="3" stroke={accentStroke} strokeWidth="1.2" opacity="0.65" />
          )}
        </>
      )}

      {type === "r" && (
        <>
          <path
            d="M12 10H16.5V13.5H19.8V10H24.2V13.5H27.5V10H32V17.5L28.5 20V31H15.5V20L12 17.5V10Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="11.5"
            y="31.5"
            width="21"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <path
            d="M17.5 22.5H26.5"
            stroke={accentStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      )}

      {type === "n" && (
        <>
          <path
            d="M15 31.5L16 23L11.5 20L13 13L18.5 8.5L22.5 11C28 11.5 32 16.5 31 24.5L29 31.5H15Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="11.5"
            y="31.5"
            width="21"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle cx="17.5" cy="15" r="1.6" fill={accentStroke} />
          <path
            d="M23 15.5C25.5 17 26.5 20.5 26 24.5"
            stroke={accentStroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.75"
          />
        </>
      )}

      {type === "b" && (
        <>
          <circle
            cx="22"
            cy="7.8"
            r="2.6"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <path
            d="M22 10.5C16.5 14 14.5 21 17 27.5H27C29.5 21 27.5 14 22 10.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 17L24.5 22M24.5 17L19.5 22"
            stroke={accentStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect
            x="15"
            y="27.5"
            width="14"
            height="4"
            rx="1.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <rect
            x="11.5"
            y="31.5"
            width="21"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
        </>
      )}

      {type === "q" && (
        <>
          <circle cx="9.5" cy="12" r="2.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <circle cx="16" cy="9" r="2.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <circle cx="22" cy="8" r="2.4" fill={fill} stroke={stroke} strokeWidth="2" />
          <circle cx="28" cy="9" r="2.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <circle cx="34.5" cy="12" r="2.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <path
            d="M10.5 14.5L14.5 31.5H29.5L33.5 14.5L27 21.5L22 11.5L17 21.5L10.5 14.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="11.5"
            y="31.5"
            width="21"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
          <circle cx="22" cy="25" r="2.2" fill="#FFD166" stroke={stroke} strokeWidth="1.5" />
        </>
      )}

      {type === "k" && (
        <>
          <path
            d="M22 5.5V12.5M18.5 9H25.5"
            stroke={accentStroke}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M11.5 18C11.5 14.2 15.5 12.5 22 15C28.5 12.5 32.5 14.2 32.5 18L29.5 31.5H14.5L11.5 18Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M22 15V31.5"
            stroke={accentStroke}
            strokeWidth="1.7"
            opacity="0.7"
          />
          <rect
            x="11.5"
            y="31.5"
            width="21"
            height="6.5"
            rx="2.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="2.4"
          />
        </>
      )}
    </svg>
  );
}
