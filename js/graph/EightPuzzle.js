/*
 * This problem was asked by Airbnb.
 *
 * An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
 * missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
 * Tiles may slide horizontally or vertically into an empty space, but may not
 * be removed from the board.
 *
 * Design a class to represent the board, and find a series of steps to bring
 * the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
 *
 * (In JavaScript the board is an Array of Arrays and null stands for the empty space: [[1, 2, 3], [4, 5, 6], [7, 8, null]].)
 */

"use strict";

const SIZE = 3;
const GOAL_FLAT = [1, 2, 3, 4, 5, 6, 7, 8, 0];

/** Minimal binary min-heap ordered by a comparator (Java: PriorityQueue). */
class PriorityQueue {
  constructor(comparator) {
    this.comparator = comparator;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  add(item) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.comparator(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.comparator(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.comparator(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/** A legal move: the tile that slides into the empty space and the board that results. */
class Move {
  constructor(tile, board) {
    this.tile = tile;
    this.board = board;
  }
}

/**
 * A 3 x 3 sliding-tile board, immutable once built. `rows` is a 3 x 3 array holding the numbers 1-8
 * exactly once and one null for the empty space, the same format as the prompt's goal
 * [[1, 2, 3], [4, 5, 6], [7, 8, null]]. Internally the board is a flat array read row by row, with 0 standing
 * for the empty space.
 */
class EightPuzzle {
  /** Builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one null throws RangeError. */
  constructor(rows) {
    let ok = Array.isArray(rows) && rows.length === SIZE;
    const flat = new Array(SIZE * SIZE).fill(0);
    const seen = new Array(SIZE * SIZE).fill(false);
    for (let r = 0; ok && r < SIZE; r++) {
      if (!Array.isArray(rows[r]) || rows[r].length !== SIZE) {
        ok = false;
        break;
      }
      for (let c = 0; c < SIZE; c++) {
        const tile = rows[r][c] === null ? 0 : rows[r][c];
        if (!Number.isInteger(tile) || tile < 0 || tile >= SIZE * SIZE || seen[tile]) {
          ok = false;
          break;
        }
        seen[tile] = true;
        flat[r * SIZE + c] = tile;
      }
    }
    if (!ok) {
      throw new RangeError("the board must be 3 x 3 with the tiles 1-8 once each and one null");
    }
    this.tiles = flat;
  }

  /** Internal constructor for an already-valid flat arrangement (0 = empty space). */
  static fromFlat(flat) {
    const board = Object.create(EightPuzzle.prototype);
    board.tiles = flat;
    return board;
  }

  /** The goal board in the input format (a fresh array each call). */
  static goal() {
    return [[1, 2, 3], [4, 5, 6], [7, 8, null]];
  }

  /** The board in the input format (a new array, null for the empty space). */
  rows() {
    const result = Array.from({ length: SIZE }, () => new Array(SIZE).fill(null));
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const tile = this.tiles[r * SIZE + c];
        result[r][c] = tile === 0 ? null : tile;
      }
    }
    return result;
  }

  equals(other) {
    return other instanceof EightPuzzle && this.tiles.every((t, i) => t === other.tiles[i]);
  }

  /** Same recurrence as java.util.Arrays.hashCode, in 32-bit arithmetic. */
  hashCode() {
    let h = 1;
    for (const t of this.tiles) {
      h = (Math.imul(31, h) + t) | 0;
    }
    return h;
  }

  toString() {
    return "EightPuzzle(" + deepToString(this.rows()) + ")";
  }

  isGoal() {
    return this.tiles.every((t, i) => t === GOAL_FLAT[i]);
  }

  /**
   * Sliding a tile sideways never changes the order of the tiles read row by row, and sliding one up or down
   * moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by an even
   * amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
   * inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
   * the count.)
   */
  isSolvable() {
    const tiles = this.tiles;
    let inversions = 0;
    for (let i = 0; i < tiles.length; i++) {
      for (let j = i + 1; j < tiles.length; j++) {
        if (tiles[i] !== 0 && tiles[j] !== 0 && tiles[i] > tiles[j]) {
          inversions++;
        }
      }
    }
    return inversions % 2 === 0;
  }

  /** The legal moves as (tile, resulting board): each tile next to the empty space may slide into it. */
  moves() {
    const tiles = this.tiles;
    let blank = 0;
    while (tiles[blank] !== 0) {
      blank++;
    }
    const r = Math.trunc(blank / SIZE);
    const c = blank % SIZE;
    const result = [];
    const steps = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const step of steps) {
      const nr = r + step[0];
      const nc = c + step[1];
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        const other = nr * SIZE + nc;
        const next = tiles.slice();
        next[blank] = next[other];
        next[other] = 0;
        result.push(new Move(tiles[other], EightPuzzle.fromFlat(next)));
      }
    }
    return result;
  }

  /** Returns the board after sliding `tile` into the empty space; RangeError if it is not next to it. */
  slide(tile) {
    for (const move of this.moves()) {
      if (move.tile === tile) {
        return move.board;
      }
    }
    throw new RangeError("tile " + tile + " cannot move: it is not next to the empty space");
  }

  /** Applies a series of steps, each the number of the tile to slide, and returns the final board. */
  apply(steps) {
    let board = this;
    for (const tile of steps) {
      board = board.slide(tile);
    }
    return board;
  }

  /**
   * Finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile that
   * slides into the empty space; the list is empty when the board is already solved, and null if the board
   * is unsolvable (half of all shuffles are: see isSolvable()).
   *
   * A* always expands the state with the smallest (steps so far + estimate of the steps left). The
   * estimate is the sum over tiles of their Manhattan distance to their goal square, which never
   * overestimates (each step moves one tile by one square), so the first time the goal is taken from the
   * queue the route is optimal. The hardest boards need 31 steps; the search stays quick because the
   * estimate prunes the 181440 reachable boards heavily.
   *
   * Time Complexity: O(b^d) states in the worst case, far fewer in practice
   * Space Complexity: O(states visited)
   */
  solve() {
    if (!this.isSolvable()) {
      return null;
    }
    let counter = 0;
    const startKey = encode(this.tiles);
    const goalKey = encode(GOAL_FLAT);
    const bestCost = new Map();
    bestCost.set(startKey, 0);
    const cameFrom = new Map(); // key -> { previousKey, tile }
    const queue = new PriorityQueue((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      if (a.cost !== b.cost) {
        return a.cost - b.cost;
      }
      return a.counter - b.counter;
    });
    queue.add({ priority: manhattan(this.tiles), cost: 0, counter, tiles: this.tiles });
    while (queue.size > 0) {
      const node = queue.poll();
      let key = encode(node.tiles);
      if (key === goalKey) {
        const path = [];
        let came = cameFrom.get(key);
        while (came !== undefined) {
          path.push(came.tile);
          key = came.previousKey;
          came = cameFrom.get(key);
        }
        path.reverse();
        return path;
      }
      if (node.cost > bestCost.get(key)) {
        continue;
      }
      for (const move of EightPuzzle.fromFlat(node.tiles).moves()) {
        const newCost = node.cost + 1;
        const nextKey = encode(move.board.tiles);
        const known = bestCost.get(nextKey);
        if (newCost < (known === undefined ? Infinity : known)) {
          bestCost.set(nextKey, newCost);
          cameFrom.set(nextKey, { previousKey: key, tile: move.tile });
          counter++;
          queue.add({ priority: newCost + manhattan(move.board.tiles), cost: newCost, counter, tiles: move.board.tiles });
        }
      }
    }
    return null;
  }

  /**
   * Independent oracle: a plain breadth-first search from the goal over every board that can be reached by
   * sliding. Returns Map {packed flat tiles: fewest steps} (keys are the base-9 packing used internally; see
   * keyOf). Moves are reversible, so this equals the distance TO the goal.
   */
  static allDistancesFromGoal() {
    const distance = new Map();
    distance.set(encode(GOAL_FLAT), 0);
    const queue = [GOAL_FLAT];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      const currentDistance = distance.get(encode(current));
      for (const move of EightPuzzle.fromFlat(current).moves()) {
        const key = encode(move.board.tiles);
        if (!distance.has(key)) {
          distance.set(key, currentDistance + 1);
          queue.push(move.board.tiles);
        }
      }
    }
    return distance;
  }

  /** The key of a board in the map returned by allDistancesFromGoal(). */
  static keyOf(board) {
    return encode(board.tiles);
  }
}

function manhattan(tiles) {
  let total = 0;
  for (let index = 0; index < tiles.length; index++) {
    const tile = tiles[index];
    if (tile !== 0) {
      const goalRow = Math.trunc((tile - 1) / SIZE);
      const goalCol = (tile - 1) % SIZE;
      total += Math.abs(Math.trunc(index / SIZE) - goalRow) + Math.abs((index % SIZE) - goalCol);
    }
  }
  return total;
}

/** Packs a flat board into one number (base 9, 9^9 fits easily) for use as a map key. */
function encode(flat) {
  let key = 0;
  for (const tile of flat) {
    key = key * 9 + tile;
  }
  return key;
}

function decode(key) {
  const flat = new Array(SIZE * SIZE).fill(0);
  for (let i = flat.length - 1; i >= 0; i--) {
    flat[i] = key % 9;
    key = Math.trunc(key / 9);
  }
  return flat;
}

/** Java Arrays.deepToString style: [[1, 2, null], ...]. */
function deepToString(x) {
  if (Array.isArray(x)) return "[" + x.map(deepToString).join(", ") + "]";
  return String(x);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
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

/** Same algorithm as java.util.Collections.shuffle(list, rng). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    [list[i - 1], list[j]] = [list[j], list[i - 1]];
  }
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((x, i) => x === b[i]);
}

function deepEquals(a, b) {
  return deepToString(a) === deepToString(b);
}

function runTests() {
  const goal = new EightPuzzle(EightPuzzle.goal());
  check(1, goal.isGoal() && goal.solve().length === 0 && deepEquals(goal.rows(), EightPuzzle.goal()),
    "the goal board needs no steps and prints back in the input format");

  let board = new EightPuzzle([[1, 2, 3], [4, 5, 6], [7, null, 8]]);
  check(2, arraysEqual([8], board.solve()), "one slide away: tile 8 moves right | Got: " + deepToString(board.solve()));

  board = new EightPuzzle([[1, 2, 3], [4, 5, 6], [8, 7, null]]);
  check(3, !board.isSolvable() && board.solve() === null,
    "swapping two tiles of the goal gives an unsolvable board | Got: " + deepToString(board.solve()));

  board = new EightPuzzle([[1, 2, 3], [4, null, 6], [7, 5, 8]]);
  let steps = board.solve();
  check(4, steps !== null && steps.length === 2 && board.apply(steps).isGoal(), "a two-step board | Got: " + deepToString(steps));

  const errors = [];
  const malformed = [
    [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    [[1, 2], [3, null]],
    [[1, 2, 3], [4, 5, 6], [7, 8, 8]],
    [[1, 2, 3], [4, 5, 6], [7, null, null]],
  ];
  for (const bad of malformed) {
    try {
      new EightPuzzle(bad);
      errors.push(deepToString(bad));
    } catch (e) {
      if (!(e instanceof RangeError)) errors.push("wrong error for " + deepToString(bad));
    }
  }
  check(5, errors.length === 0, "malformed boards raise RangeError | Accepted: " + deepToString(errors));

  board = new EightPuzzle([[1, 2, 3], [4, 5, 6], [7, null, 8]]);
  check(6, throwsError(() => board.slide(1), RangeError), "sliding a tile that is not next to the empty space raises RangeError");

  const distance = EightPuzzle.allDistancesFromGoal();
  let maxDistance = 0;
  for (const d of distance.values()) {
    if (d > maxDistance) maxDistance = d;
  }
  check(7, distance.size === 181440 && maxDistance === 31,
    "oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: " + distance.size
    + " boards, max " + maxDistance);

  const rng = new Random(131);
  const bad = [];
  for (let round = 0; round < 3000; round++) {
    const shuffled = [];
    for (let i = 0; i < 9; i++) {
      shuffled.push(i);
    }
    shuffle(shuffled, rng);
    const shuffledBoard = EightPuzzle.fromFlat(shuffled.slice());
    if (shuffledBoard.isSolvable() !== distance.has(EightPuzzle.keyOf(shuffledBoard))) {
      bad.push(shuffled);
    }
  }
  check(8, bad.length === 0, "the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: "
    + deepToString(bad.slice(0, Math.min(2, bad.length))));

  const badWalks = [];
  const lengths = new Set();
  for (let round = 0; round < 40; round++) {
    let walker = goal;
    let previous = null;
    const walkLength = 5 + rng.nextInt(36);
    for (let step = 0; step < walkLength; step++) {
      const options = [];
      for (const move of walker.moves()) {
        if (previous === null || move.tile !== previous) {
          options.push(move);
        }
      }
      const chosen = options[rng.nextInt(options.length)];
      previous = chosen.tile;
      walker = chosen.board;
    }
    const found = walker.solve();
    if (found === null) {
      badWalks.push(walker.toString());
      continue;
    }
    lengths.add(found.length);
    if (found.length !== distance.get(EightPuzzle.keyOf(walker)) || !walker.apply(found).isGoal()) {
      badWalks.push(walker.toString());
    }
  }
  check(9, badWalks.length === 0 && lengths.size > 5, "40 boards scrambled by random walks: A* finds a legal series of "
    + "exactly the shortest length (lengths seen: " + deepToString(Array.from(lengths).sort((x, y) => x - y)) + ") | Bad: " + deepToString(badWalks));

  let hardestKey = -1;
  for (const [key, d] of distance) {
    if (d === 31) {
      hardestKey = key;
      break;
    }
  }
  const hardest = EightPuzzle.fromFlat(decode(hardestKey));
  const hardSteps = hardest.solve();
  check(10, hardSteps !== null && hardSteps.length === 31 && hardest.apply(hardSteps).isGoal(),
    "a hardest-possible board is solved in its true minimum of 31 steps | Got: "
    + (hardSteps === null ? null : hardSteps.length));

  // Extra checks: value semantics and immutability (replaces Python's __eq__/__hash__/__repr__ checks).
  const input = [[1, 2, 3], [4, 5, 6], [7, null, 8]];
  const a = new EightPuzzle(input);
  input[0][0] = 99;
  const out = a.rows();
  out[0][0] = 77;
  const b = new EightPuzzle([[1, 2, 3], [4, 5, 6], [7, null, 8]]);
  check(11, a.equals(b) && a.hashCode() === b.hashCode() && !a.equals(goal) && !a.equals("board")
    && a.rows()[0][0] === 1 && a.slide(8).isGoal() && a.toString().includes("[7, null, 8]"),
    "boards have value equality and are immutable (the input and rows() arrays are copies)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
