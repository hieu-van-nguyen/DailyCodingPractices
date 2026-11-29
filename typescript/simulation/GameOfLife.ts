/*
 * This problem was asked by Dropbox.
 *
 * Conway's Game of Life takes place on an infinite two-dimensional board of
 * square cells. Each cell is either dead or alive, and at each tick, the
 * following rules apply:
 *
 * Any live cell with less than two live neighbours dies.
 * Any live cell with two or three live neighbours remains living.
 * Any live cell with more than three live neighbours dies.
 * Any dead cell with exactly three live neighbours becomes a live cell.
 * A cell neighbours another cell if it is horizontally, vertically, or
 * diagonally adjacent.
 *
 * Implement Conway's Game of Life. It should be able to be initialized with
 * a starting list of live cell coordinates and the number of steps it
 * should run for. Once initialized, it should print out the board state at
 * each step. Since it's an infinite board, print out only the relevant
 * coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
 * live cell.
 *
 * You can represent a live cell with an asterisk (*) and a dead cell with a
 * dot (.).
 */

export {};

/** A cell coordinate (row, column). Coordinates must stay well inside the int range (no overflow handling). */
interface Cell {
  readonly row: number;
  readonly col: number;
}

/**
 * A set of live cells. JS has no value-equality for objects, so cells are stored by their "row,col" key
 * (the Java record Cell gets equals/hashCode for free).
 */
type CellSet = Set<string>;

function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

function parseKey(key: string): Cell {
  const comma = key.indexOf(",");
  return { row: Number(key.substring(0, comma)), col: Number(key.substring(comma + 1)) };
}

function cellSet(cells: Iterable<Cell>): CellSet {
  const set: CellSet = new Set();
  for (const cell of cells) {
    set.add(cellKey(cell.row, cell.col));
  }
  return set;
}

function setsEqual(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const x of a) {
    if (!b.has(x)) {
      return false;
    }
  }
  return true;
}

const NEIGHBOR_OFFSETS: number[][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

/**
 * Sparse representation: only live cells are tracked, so the "infinite" board costs nothing when mostly dead.
 * Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a dead cell
 * that ends up alive next tick will show up here even though it was never itself alive this tick.
 *
 * Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
 * Space Complexity: O(L)
 */
function step(liveCells: ReadonlySet<string>): CellSet {
  const neighborCounts = new Map<string, number>();
  for (const key of liveCells) {
    const cell = parseKey(key);
    for (const offset of NEIGHBOR_OFFSETS) {
      const neighbor = cellKey(cell.row + offset[0], cell.col + offset[1]);
      neighborCounts.set(neighbor, (neighborCounts.get(neighbor) ?? 0) + 1);
    }
  }

  const nextLive: CellSet = new Set();
  for (const [key, count] of neighborCounts) {
    if (count === 3 || (count === 2 && liveCells.has(key))) {
      nextLive.add(key);
    }
  }
  return nextLive;
}

/**
 * Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
 * renders as an empty list of lines.
 */
function render(liveCells: ReadonlySet<string>): string[] {
  if (liveCells.size === 0) {
    return [];
  }

  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const key of liveCells) {
    const cell = parseKey(key);
    minR = Math.min(minR, cell.row);
    maxR = Math.max(maxR, cell.row);
    minC = Math.min(minC, cell.col);
    maxC = Math.max(maxC, cell.col);
  }

  const lines: string[] = [];
  for (let r = minR; r <= maxR; r++) {
    let line = "";
    for (let c = minC; c <= maxC; c++) {
      line += liveCells.has(cellKey(r, c)) ? "*" : ".";
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
 * `steps` ticks later. A non-positive `steps` yields just the initial render.
 */
function simulate(initialLiveCells: Iterable<Cell>, steps: number): string[][] {
  let liveCells = cellSet(initialLiveCells);
  const boards: string[][] = [render(liveCells)];

  for (let i = 0; i < steps; i++) {
    liveCells = step(liveCells);
    boards.push(render(liveCells));
  }
  return boards;
}

/** Prints every board of `simulate`, separated by a blank line, as the prompt asks. */
function printSimulation(initialLiveCells: Iterable<Cell>, steps: number): void {
  for (const board of simulate(initialLiveCells, steps)) {
    board.forEach((line) => console.log(line));
    console.log();
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [a, b]. */
function fmt(lines: readonly string[]): string {
  return `[${lines.join(", ")}]`;
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested). */
function denseSteps(start: ReadonlySet<string>, steps: number, pad: number, size: number): CellSet {
  const n = size + 2 * pad;
  let grid: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (const key of start) {
    const cell = parseKey(key);
    grid[cell.row + pad][cell.col + pad] = true;
  }
  for (let s = 0; s < steps; s++) {
    const next: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr;
            const cc = c + dc;
            if ((dr !== 0 || dc !== 0) && rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc]) {
              count++;
            }
          }
        }
        next[r][c] = count === 3 || (count === 2 && grid[r][c]);
      }
    }
    grid = next;
  }
  const result: CellSet = new Set();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) {
        result.add(cellKey(r - pad, c - pad));
      }
    }
  }
  return result;
}

function main(): void {
  // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
  const blinker: Cell[] = [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }];
  const boards = simulate(blinker, 2);

  const expectedTick0 = ["***"];
  // Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
  // which renders as a single-column 3-row board.
  const expectedTick1 = ["*", "*", "*"];
  const expectedTick2 = ["***"]; // back to horizontal (period-2 oscillator)

  check(1, arraysEqual(boards[0], expectedTick0), "Tick 0: " + fmt(boards[0]));
  check(2, arraysEqual(boards[1], expectedTick1), "Tick 1: " + fmt(boards[1]));
  check(3, arraysEqual(boards[2], expectedTick2), "Tick 2: " + fmt(boards[2]));

  // Single live cell dies out completely within one tick.
  const deadBoards = simulate([{ row: 5, col: 5 }], 1);
  check(4, arraysEqual(deadBoards[0], ["*"]), "Tick 0: " + fmt(deadBoards[0]));
  check(5, deadBoards[1].length === 0, "Tick 1 (died out): " + fmt(deadBoards[1]));

  // Empty starting board stays empty.
  const emptyBoards = simulate([], 1);
  check(6, emptyBoards[0].length === 0 && emptyBoards[1].length === 0, "Empty board stays empty");

  // Extra (Java): a 2x2 block is a still life.
  const block = cellSet([{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 0 }, { row: 1, col: 1 }]);
  check(7, setsEqual(step(block), block), "a 2x2 block is a still life");

  // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
  const glider = cellSet([
    { row: -3, col: -2 }, { row: -2, col: -1 }, { row: -1, col: -3 }, { row: -1, col: -2 }, { row: -1, col: -1 },
  ]);
  let moved: CellSet = glider;
  for (let i = 0; i < 4; i++) {
    moved = step(moved);
  }
  const expectedGlider: CellSet = new Set();
  for (const key of glider) {
    const cell = parseKey(key);
    expectedGlider.add(cellKey(cell.row + 1, cell.col + 1));
  }
  check(8, setsEqual(moved, expectedGlider), "a glider translates by (1, 1) after 4 ticks (negative coordinates work)");

  // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 200; round++) {
    const start: CellSet = new Set();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (rng() < 0.4) {
          start.add(cellKey(r, c));
        }
      }
    }
    let sparse: CellSet = start;
    for (let i = 0; i < 5; i++) {
      sparse = step(sparse);
    }
    if (!setsEqual(sparse, denseSteps(start, 5, 8, 8))) {
      bad++;
    }
  }
  check(9, bad === 0, "200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: " + bad);

  // Extra (Java): the render covers exactly the bounding box of the live cells.
  const lShape = render(cellSet([{ row: 2, col: 3 }, { row: 4, col: 3 }, { row: 4, col: 5 }]));
  check(10, arraysEqual(lShape, ["*..", "...", "*.*"]), "render shows only the bounding box | Got: " + fmt(lShape));

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
