export const UNO_COLORS = ["red", "blue", "green", "yellow"];

/**
 * Builds the complete official 108-card UNO deck:
 * - For each of 4 colors: one 0, two each of 1..9, two Skip, two Reverse, two Draw +2 (25 * 4 = 100)
 * - 4 Wild, 4 Wild Draw +4 (8)
 */
export function createUnoDeck() {
  const deck = [];
  let seq = 1;

  for (const color of UNO_COLORS) {
    deck.push({ id: `u_${seq++}_${color}_0`, color, value: "0" });

    for (let n = 1; n <= 9; n++) {
      const val = String(n);
      deck.push({ id: `u_${seq++}_${color}_${val}a`, color, value: val });
      deck.push({ id: `u_${seq++}_${color}_${val}b`, color, value: val });
    }

    for (const action of ["skip", "reverse", "draw2"]) {
      deck.push({ id: `u_${seq++}_${color}_${action}a`, color, value: action });
      deck.push({ id: `u_${seq++}_${color}_${action}b`, color, value: action });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `u_${seq++}_wild_${i}`, color: "wild", value: "wild" });
    deck.push({ id: `u_${seq++}_wild4_${i}`, color: "wild", value: "wild4" });
  }

  return shuffleCards(deck);
}

export function shuffleCards(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isPlayableUnoCard(card, topCard, activeColor) {
  if (!card || !topCard) return false;
  if (card.color === "wild") return true;
  if (card.color === activeColor) return true;
  return card.value === topCard.value;
}

export function drawFromUnoPile(uno, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (uno.drawPile.length === 0) {
      if (uno.discardPile.length <= 1) break;
      const top = uno.discardPile[uno.discardPile.length - 1];
      const recycled = uno.discardPile.slice(0, -1);
      uno.drawPile = shuffleCards(recycled);
      uno.discardPile = [top];
    }
    const popped = uno.drawPile.pop();
    if (popped) drawn.push(popped);
  }
  return drawn;
}

export function describeUnoCard(card, chosenColor = null) {
  if (!card) return "";
  const labelMap = {
    skip: "Skip",
    reverse: "Reverse",
    draw2: "Draw +2",
    wild: "Wild",
    wild4: "Wild +4",
  };
  const valName = labelMap[card.value] ?? card.value;
  if (card.color === "wild") {
    return chosenColor ? `${valName} (${chosenColor.toUpperCase()})` : valName;
  }
  return `${card.color.toUpperCase()} ${valName}`;
}
