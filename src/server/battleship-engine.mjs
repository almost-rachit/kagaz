export const BATTLESHIP_GRID_SIZE = 8;
export const BATTLESHIP_CELL_COUNT = BATTLESHIP_GRID_SIZE * BATTLESHIP_GRID_SIZE;

export const BATTLESHIP_FLEET = [
  { id: "cruiser", name: "Cruiser", length: 4 },
  { id: "submarine", name: "Submarine", length: 3 },
  { id: "destroyer", name: "Destroyer", length: 3 },
  { id: "patrol", name: "Patrol Boat", length: 2 },
];

export const BATTLESHIP_TOTAL_SHIP_CELLS = BATTLESHIP_FLEET.reduce(
  (acc, s) => acc + s.length,
  0,
);

/**
 * Validates that a player submitted all 4 ships as straight, non-overlapping,
 * in-bounds segments on the 8x8 coordinate grid.
 */
export function isValidFleetPlacement(ships) {
  if (!Array.isArray(ships) || ships.length !== BATTLESHIP_FLEET.length) {
    return false;
  }

  const seenCells = new Set();
  const expectedById = new Map(BATTLESHIP_FLEET.map((s) => [s.id, s]));
  const seenIds = new Set();

  for (const ship of ships) {
    const spec = expectedById.get(ship?.id);
    if (!spec || seenIds.has(spec.id)) return false;
    seenIds.add(spec.id);

    if (!Array.isArray(ship.cells) || ship.cells.length !== spec.length) {
      return false;
    }

    const coords = [];
    for (const cell of ship.cells) {
      if (
        !Number.isInteger(cell) ||
        cell < 0 ||
        cell >= BATTLESHIP_CELL_COUNT ||
        seenCells.has(cell)
      ) {
        return false;
      }
      seenCells.add(cell);
      coords.push({
        r: Math.floor(cell / BATTLESHIP_GRID_SIZE),
        c: cell % BATTLESHIP_GRID_SIZE,
      });
    }

    const sameRow = coords.every((pt) => pt.r === coords[0].r);
    const sameCol = coords.every((pt) => pt.c === coords[0].c);
    if (!sameRow && !sameCol) return false;

    if (sameRow) {
      const cols = coords.map((pt) => pt.c).sort((a, b) => a - b);
      for (let i = 1; i < cols.length; i++) {
        if (cols[i] !== cols[i - 1] + 1) return false;
      }
    } else {
      const rows = coords.map((pt) => pt.r).sort((a, b) => a - b);
      for (let i = 1; i < rows.length; i++) {
        if (rows[i] !== rows[i - 1] + 1) return false;
      }
    }
  }

  return seenIds.size === BATTLESHIP_FLEET.length;
}

/**
 * Generates a legal randomized 4-ship fleet on the 8x8 grid.
 */
export function generateRandomFleet() {
  const occupied = new Set();
  const fleet = [];

  for (const spec of BATTLESHIP_FLEET) {
    let placed = false;
    for (let attempt = 0; attempt < 250; attempt++) {
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(
        Math.random() *
          (horizontal ? BATTLESHIP_GRID_SIZE : BATTLESHIP_GRID_SIZE - spec.length + 1),
      );
      const c = Math.floor(
        Math.random() *
          (horizontal ? BATTLESHIP_GRID_SIZE - spec.length + 1 : BATTLESHIP_GRID_SIZE),
      );

      const cells = [];
      let conflict = false;
      for (let step = 0; step < spec.length; step++) {
        const cell =
          (r + (horizontal ? 0 : step)) * BATTLESHIP_GRID_SIZE +
          (c + (horizontal ? step : 0));
        if (occupied.has(cell)) {
          conflict = true;
          break;
        }
        cells.push(cell);
      }

      if (!conflict) {
        for (const cell of cells) occupied.add(cell);
        fleet.push({
          id: spec.id,
          name: spec.name,
          length: spec.length,
          cells,
        });
        placed = true;
        break;
      }
    }
    if (!placed) {
      return generateRandomFleet();
    }
  }

  return fleet;
}

/**
 * Computes hits, misses, and sunk ships from a defender's fleet and attacker's fired shots.
 */
export function analyzeBattleshipBoard(fleet, shotsFired) {
  const firedSet = new Set(shotsFired ?? []);
  const shipCellSet = new Set();
  const sunkShips = [];

  for (const ship of fleet ?? []) {
    for (const c of ship.cells) shipCellSet.add(c);
    if (ship.cells.every((c) => firedSet.has(c))) {
      sunkShips.push({
        id: ship.id,
        name: ship.name,
        length: ship.length,
        cells: ship.cells,
      });
    }
  }

  const hits = [];
  const misses = [];
  for (const shot of firedSet) {
    if (shipCellSet.has(shot)) hits.push(shot);
    else misses.push(shot);
  }

  return {
    hits,
    misses,
    sunkShips,
    allSunk:
      (fleet?.length ?? 0) === BATTLESHIP_FLEET.length &&
      sunkShips.length === BATTLESHIP_FLEET.length,
  };
}

export function formatCoordLabel(cellIdx) {
  const r = Math.floor(cellIdx / BATTLESHIP_GRID_SIZE) + 1;
  const colChar = String.fromCharCode(65 + (cellIdx % BATTLESHIP_GRID_SIZE));
  return `${colChar}${r}`;
}
