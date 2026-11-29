/*
 * This problem was asked by Uber.
 *
 * You are given a 2-d matrix where each cell consists of either /, \, or an
 * empty space. Write an algorithm that determines into how many regions the
 * slashes divide the space.
 *
 * For example, suppose the input for a three-by-six grid is the following:
 *
 * \    /
 *  \  /
 *   \/
 *
 * Considering the edges of the matrix as boundaries, this divides the grid
 * into three triangles, so you should return 3
 *
 * (JavaScript: the grid is an array of strings, one string per row.)
 */

"use strict";

const TOP = 0;
const RIGHT = 1;
const BOTTOM = 2;
const LEFT = 3;

function maxWidth(grid) {
  let cols = 0;
  for (const row of grid) {
    cols = Math.max(cols, row.length);
  }
  return cols;
}

function charAt(row, c) {
  return c < row.length ? row[c] : " ";
}

function find(parent, x) {
  let node = x;
  while (parent[node] !== node) {
    parent[node] = parent[parent[node]];
    node = parent[node];
  }
  return node;
}

function union(parent, a, b) {
  parent[find(parent, a)] = find(parent, b);
}

/**
 * Cut every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and left (3).
 * Inside a cell the characters decide which triangles are connected:
 *  - ' ' : no wall, all four are one piece;
 *  - '/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;
 *  - '\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.
 * Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
 * and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
 * outer boundary, so nothing outside is counted. The regions are then the connected components of the
 * triangles, counted with union-find.
 *
 * Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
 * the prompt's picture). Any character other than '/', '\' and ' ' throws RangeError.
 * An empty grid has 0 regions.
 *
 * Time Complexity: O(R * C * alpha(R * C))
 * Space Complexity: O(R * C)
 */
function countRegions(grid) {
  const rows = grid.length;
  const cols = maxWidth(grid);
  for (const row of grid) {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch !== " " && ch !== "/" && ch !== "\\") {
        throw new RangeError("cells must be '/', '\\' or ' '");
      }
    }
  }
  if (rows === 0 || cols === 0) {
    return 0;
  }

  const parent = new Array(4 * rows * cols);
  for (let i = 0; i < parent.length; i++) {
    parent[i] = i;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const base = 4 * (r * cols + c);
      const ch = charAt(grid[r], c);
      if (ch === " ") {
        union(parent, base + TOP, base + RIGHT);
        union(parent, base + TOP, base + BOTTOM);
        union(parent, base + TOP, base + LEFT);
      } else if (ch === "/") {
        union(parent, base + TOP, base + LEFT);
        union(parent, base + BOTTOM, base + RIGHT);
      } else {
        union(parent, base + TOP, base + RIGHT);
        union(parent, base + BOTTOM, base + LEFT);
      }
      if (r + 1 < rows) {
        union(parent, base + BOTTOM, 4 * ((r + 1) * cols + c) + TOP);
      }
      if (c + 1 < cols) {
        union(parent, base + RIGHT, 4 * (r * cols + c + 1) + LEFT);
      }
    }
  }
  let regions = 0;
  for (let x = 0; x < parent.length; x++) {
    if (find(parent, x) === x) {
      regions++;
    }
  }
  return regions;
}

/**
 * Independent oracle: draw each cell as a 3 x 3 block of pixels with the slash drawn as three blocked
 * pixels along a diagonal, then count the 4-connected groups of open pixels with an ordinary flood fill.
 */
function countRegionsByFloodFill(grid) {
  const rows = grid.length;
  const cols = maxWidth(grid);
  if (rows === 0 || cols === 0) {
    return 0;
  }
  const height = 3 * rows;
  const width = 3 * cols;
  const blocked = Array.from({ length: height }, () => new Array(width).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = charAt(grid[r], c);
      for (let i = 0; i < 3; i++) {
        if (ch === "/") {
          blocked[3 * r + i][3 * c + 2 - i] = true;
        } else if (ch === "\\") {
          blocked[3 * r + i][3 * c + i] = true;
        }
      }
    }
  }
  const seen = Array.from({ length: height }, () => new Array(width).fill(false));
  let regions = 0;
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (blocked[r][c] || seen[r][c]) {
        continue;
      }
      regions++;
      seen[r][c] = true;
      const stack = [[r, c]];
      while (stack.length > 0) {
        const cell = stack.pop();
        for (const step of steps) {
          const ny = cell[0] + step[0];
          const nx = cell[1] + step[1];
          if (0 <= ny && ny < height && 0 <= nx && nx < width && !blocked[ny][nx] && !seen[ny][nx]) {
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return regions;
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

/** Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

function runTests() {
  const promptGrid = ["\\    /", " \\  / ", "  \\/  "];
  let result = countRegions(promptGrid);
  check(1, result === 3, `prompt example (a V of slashes) | Expected: 3, Got: ${result}`);

  const trimmed = ["\\    /", " \\  /", "  \\/"];
  check(2, countRegions(trimmed) === 3, "the same picture with trailing blanks stripped is padded back to width 6");

  const names = ["empty grid", "one blank cell", "one slash splits its cell", "one backslash splits its cell",
    "all blank 3 x 3", "a diamond of four slashes", "four parallel slashes",
    "an X: four triangles meeting in the middle", "a lone row of slashes"];
  const grids = [[], [" "], ["/"], ["\\"], ["   ", "   ", "   "], ["/\\", "\\/"], ["//", "//"],
    ["\\/", "/\\"], ["/ /"]];
  const expecteds = [0, 1, 2, 2, 1, 5, 4, 4, 3];
  let number = 2;
  for (let i = 0; i < names.length; i++) {
    number++;
    result = countRegions(grids[i]);
    const oracle = countRegionsByFloodFill(grids[i]);
    check(number, result === expecteds[i] && expecteds[i] === oracle, `${names[i]} | Expected: ${expecteds[i]}, Got: ${result}, flood fill: ${oracle}`);
  }

  number++;
  let accepted = 0;
  for (const bad of [["a"], ["/ x"]]) {
    if (!throwsError(() => countRegions(bad), RangeError)) {
      accepted++;
    }
  }
  check(number, accepted === 0, `other characters raise RangeError | Accepted: ${accepted}`);

  number++;
  const rng = new Random(119);
  const alphabet = " /\\";
  let bad = 0;
  const seen = new Set();
  for (let round = 0; round < 1500; round++) {
    const rows = 1 + rng.nextInt(5);
    const cols = 1 + rng.nextInt(6);
    const grid = new Array(rows);
    for (let r = 0; r < rows; r++) {
      let row = "";
      for (let c = 0; c < cols; c++) {
        row += alphabet[rng.nextInt(3)];
      }
      grid[r] = row;
    }
    const regions = countRegions(grid);
    seen.add(regions);
    if (regions !== countRegionsByFloodFill(grid)) {
      bad++;
    }
  }
  const seenSorted = Array.from(seen).sort((a, b) => a - b);
  check(number, bad === 0 && seen.size >= 6,
    `1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: [${seenSorted.join(", ")}]) | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
