import fs from "node:fs";

const DECK_DATA = JSON.parse(
  fs.readFileSync(new URL("../data/truthdare-deck.json", import.meta.url), "utf8"),
);

export const TRUTHDARE_VIBES = ["chill", "chaotic"];

export function pickTruthOrDarePrompt({
  vibe = "chill",
  kind = "truth",
  usedPrompts = [],
  customQueue = [],
}) {
  // Prioritize matching custom prompts submitted live in the room
  const customMatchIdx = customQueue.findIndex((item) => item.kind === kind);
  if (customMatchIdx !== -1) {
    const [pickedCustom] = customQueue.splice(customMatchIdx, 1);
    return {
      text: pickedCustom.text,
      authorName: pickedCustom.authorName,
      isCustom: true,
    };
  }

  const normalizedVibe = vibe === "chaotic" ? "chaotic" : "chill";
  const list =
    kind === "dare"
      ? DECK_DATA[normalizedVibe].dares
      : DECK_DATA[normalizedVibe].truths;

  const usedSet = new Set(usedPrompts);
  const fresh = list.filter((p) => !usedSet.has(p));
  const pool = fresh.length > 0 ? fresh : list;
  const text = pool[Math.floor(Math.random() * pool.length)] ?? list[0];

  return {
    text,
    authorName: null,
    isCustom: false,
  };
}
