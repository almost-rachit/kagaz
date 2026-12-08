import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Fredoka, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fredokaDisplay = Fredoka({
  variable: "--font-fredoka",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kagaz: Tabletop Paper Party Games",
  description:
    "Playful multiplayer pen-and-paper mini-game hub for 5x5 Bingo, Name Place Animal Thing, Scribble, and Dots & Boxes.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${fredokaDisplay.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col overflow-x-clip bg-[#FAF8F5] text-[#1E1E24] font-sans selection:bg-[#FFD166] selection:text-[#1E1E24]">
        {children}
      </body>
    </html>
  );
}
