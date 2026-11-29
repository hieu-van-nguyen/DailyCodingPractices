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

"use strict";

/**
 * A cell coordinate (row, column). Coordinates must stay well inside the safe integer range (no overflow
 * handling). A set of live cells is a Map from the string key "row,col" to the Cell, so cells compare by value.
 */
class Cell {
  constructor(row, col) {
    this.row = row;
    this.col = col;
  }

  key() {
    return `${this.row},${this.col}`;
  }
}

/** Builds a live-cell set (Map keyed by value) from any iterable of cells. */
function cellSet(cells) {
  const set = new Map();
  for (const cell of cells) {
    set.set(cell.key(), cell);
  }
  return set;
}

const NEIGHBOR_OFFSETS = [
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
function step(liveCells) {
  const neighborCounts = new Map(); // key -> { cell, count }
  for (const cell of liveCells.values()) {
    for (const offset of NEIGHBOR_OFFSETS) {
      const neighbor = new Cell(cell.row + offset[0], cell.col + offset[1]);
      const k = neighbor.key();
      const entry = neighborCounts.get(k);
      if (entry) {
        entry.count++;
      } else {
        neighborCounts.set(k, { cell: neighbor, count: 1 });
      }
    }
  }

  const nextLive = new Map();
  for (const [k, entry] of neighborCounts) {
    if (entry.count === 3 || (entry.count === 2 && liveCells.has(k))) {
      nextLive.set(k, entry.cell);
    }
  }
  return nextLive;
}

/**
 * Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
 * renders as an empty list of lines.
 */
function render(liveCells) {
  if (liveCells.size === 0) {
    return [];
  }

  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const cell of liveCells.values()) {
    minR = Math.min(minR, cell.row);
    maxR = Math.max(maxR, cell.row);
    minC = Math.min(minC, cell.col);
    maxC = Math.max(maxC, cell.col);
  }

  const lines = [];
  for (let r = minR; r <= maxR; r++) {
    let line = "";
    for (let c = minC; c <= maxC; c++) {
      line += liveCells.has(`${r},${c}`) ? "*" : ".";
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
 * `steps` ticks later. A non-positive `steps` yields just the initial render.
 */
function simulate(initialLiveCells, steps) {
  let liveCells = cellSet(initialLiveCells);
  const boards = [render(liveCells)];

  for (let i = 0; i < steps; i++) {
    liveCells = step(liveCells);
    boards.push(render(liveCells));
  }
  return boards;
}

/** Prints every board of simulate(), separated by a blank line, as the prompt asks. */
function printSimulation(initialLiveCells, steps) {
  for (const board of simulate(initialLiveCells, steps)) {
    for (const line of board) {
      console.log(line);
    }
    console.log();
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Formats a list like Java's List.toString(). */
function fmt(list) {
  return `[${list.join(", ")}]`;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Value equality of two live-cell sets. */
function sameCells(a, b) {
  if (a.size !== b.size) return false;
  for (const k of a.keys()) {
    if (!b.has(k)) return false;
  }
  return true;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested). */
function denseSteps(start, steps, pad, size) {
  const n = size + 2 * pad;
  let grid = Array.from({ length: n }, () => new Array(n).fill(false));
  for (const cell of start.values()) {
    grid[cell.row + pad][cell.col + pad] = true;
  }
  for (let s = 0; s < steps; s++) {
    const next = Array.from({ length: n }, () => new Array(n).fill(false));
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
  const result = new Map();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) {
        const cell = new Cell(r - pad, c - pad);
        result.set(cell.key(), cell);
      }
    }
  }
  return result;
}

function runTests() {
  // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
  const blinker = [new Cell(0, 0), new Cell(0, 1), new Cell(0, 2)];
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
  const deadBoards = simulate([new Cell(5, 5)], 1);
  check(4, arraysEqual(deadBoards[0], ["*"]), "Tick 0: " + fmt(deadBoards[0]));
  check(5, deadBoards[1].length === 0, "Tick 1 (died out): " + fmt(deadBoards[1]));

  // Empty starting board stays empty.
  const emptyBoards = simulate([], 1);
  check(6, emptyBoards[0].length === 0 && emptyBoards[1].length === 0, "Empty board stays empty");

  // Extra (Java): a 2x2 block is a still life.
  const block = cellSet([new Cell(0, 0), new Cell(0, 1), new Cell(1, 0), new Cell(1, 1)]);
  check(7, sameCells(step(block), block), "a 2x2 block is a still life");

  // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
  const glider = cellSet([new Cell(-3, -2), new Cell(-2, -1), new Cell(-1, -3), new Cell(-1, -2), new Cell(-1, -1)]);
  let moved = glider;
  for (let i = 0; i < 4; i++) {
    moved = step(moved);
  }
  const expectedGlider = new Map();
  for (const cell of glider.values()) {
    const shifted = new Cell(cell.row + 1, cell.col + 1);
    expectedGlider.set(shifted.key(), shifted);
  }
  check(8, sameCells(moved, expectedGlider), "a glider translates by (1, 1) after 4 ticks (negative coordinates work)");

  // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
  const rng = new SeededRandom(77);
  let bad = 0;
  for (let round = 0; round < 200; round++) {
    const start = new Map();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (rng.nextDouble() < 0.4) {
          const cell = new Cell(r, c);
          start.set(cell.key(), cell);
        }
      }
    }
    let sparse = start;
    for (let i = 0; i < 5; i++) {
      sparse = step(sparse);
    }
    if (!sameCells(sparse, denseSteps(start, 5, 8, 8))) {
      bad++;
    }
  }
  check(9, bad === 0, "200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: " + bad);

  // Extra (Java): the render covers exactly the bounding box of the live cells.
  const lShape = render(cellSet([new Cell(2, 3), new Cell(4, 3), new Cell(4, 5)]));
  check(10, arraysEqual(lShape, ["*..", "...", "*.*"]), "render shows only the bounding box | Got: " + fmt(lShape));

  if (failures > 0) process.exitCode = 1;
}

runTests();
