// 4x4 Boxes (5x5 Dot Grid = 25 dots, 40 edges, 16 boxes)
export const DOTS_GRID_SIZE = 4;
export const DOTS_TOTAL_BOXES = DOTS_GRID_SIZE * DOTS_GRID_SIZE;

function buildAllEdgeIds() {
  const edges = [];
  for (let r = 0; r <= DOTS_GRID_SIZE; r++) {
    for (let c = 0; c < DOTS_GRID_SIZE; c++) {
      edges.push(`h:${r}:${c}`);
    }
  }
  for (let r = 0; r < DOTS_GRID_SIZE; r++) {
    for (let c = 0; c <= DOTS_GRID_SIZE; c++) {
      edges.push(`v:${r}:${c}`);
    }
  }
  return edges;
}

export const ALL_DOTS_EDGES = buildAllEdgeIds();
const VALID_EDGE_SET = new Set(ALL_DOTS_EDGES);

export function isValidDotsEdge(edgeId) {
  return VALID_EDGE_SET.has(edgeId);
}

export function createEmptyBoxOwners() {
  return Array.from({ length: DOTS_TOTAL_BOXES }, () => null);
}

/**
 * Returns the 4 bounding edge IDs for a box index (0 to 15).
 */
export function getBoxEdges(boxIdx) {
  const r = Math.floor(boxIdx / DOTS_GRID_SIZE);
  const c = boxIdx % DOTS_GRID_SIZE;
  return [`h:${r}:${c}`, `h:${r + 1}:${c}`, `v:${r}:${c}`, `v:${r}:${c + 1}`];
}

/**
 * Returns the 1 or 2 box indices sharing the given edge ID.
 */
export function getAdjacentBoxes(edgeId) {
  const [dir, rStr, cStr] = String(edgeId).split(":");
  const r = Number(rStr);
  const c = Number(cStr);
  const boxes = [];

  if (dir === "h") {
    if (r > 0) boxes.push((r - 1) * DOTS_GRID_SIZE + c);
    if (r < DOTS_GRID_SIZE) boxes.push(r * DOTS_GRID_SIZE + c);
  } else if (dir === "v") {
    if (c > 0) boxes.push(r * DOTS_GRID_SIZE + (c - 1));
    if (c < DOTS_GRID_SIZE) boxes.push(r * DOTS_GRID_SIZE + c);
  }
  return boxes;
}

/**
 * Counts how many sides (0 to 4) of a box are currently drawn.
 */
export function countBoxSides(drawnEdgeSet, boxIdx) {
  let count = 0;
  for (const edgeId of getBoxEdges(boxIdx)) {
    if (drawnEdgeSet.has(edgeId)) count += 1;
  }
  return count;
}

/**
 * Applies a Dots & Boxes move mutating/returning newly completed boxes and scores.
 */
export function evaluateDotsMove(drawnEdges, boxOwners, edgeId, playerId) {
  const drawnSet = new Set(drawnEdges);
  const nextEdges = [...drawnEdges, edgeId];
  drawnSet.add(edgeId);

  const nextOwners = [...boxOwners];
  const completedBoxes = [];

  for (const boxIdx of getAdjacentBoxes(edgeId)) {
    if (nextOwners[boxIdx] === null && countBoxSides(drawnSet, boxIdx) === 4) {
      nextOwners[boxIdx] = playerId;
      completedBoxes.push(boxIdx);
    }
  }

  const allBoxesClaimed = nextOwners.every((owner) => owner !== null);
  return {
    nextEdges,
    nextOwners,
    completedBoxes,
    bonusTurn: completedBoxes.length > 0 && !allBoxesClaimed,
    isFinished: allBoxesClaimed,
  };
}
