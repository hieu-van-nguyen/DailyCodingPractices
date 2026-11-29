/*
 * This problem was asked by LinkedIn.
 *
 * A wall consists of several rows of bricks of various integer lengths and
 * uniform height. Your goal is to find a vertical line going from the top to
 * the bottom of the wall that cuts through the fewest number of bricks. If
 * the line goes through the edge between two bricks, this does not count as a
 * cut.
 *
 * For example, suppose the input is as follows, where values in each row
 * represent the lengths of bricks in that row:
 *
 * [[3, 5, 1, 1],
 *  [2, 3, 3, 2],
 *  [5, 5],
 *  [4, 4, 2],
 *  [1, 3, 3, 3],
 *  [1, 1, 6, 1, 1]]
 *
 * The best we can we do here is to draw a line after the eighth brick, which
 * will only require cutting through the bricks in the third and fifth row.
 *
 * Given an input consisting of brick lengths for each row such as the one
 * above, return the fewest number of bricks that must be cut to create a
 * vertical line.
 */

"use strict";

const INVALID_MESSAGE = "rows must be non-empty, equal in total length, with positive bricks";

/**
 * A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
 * every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
 * position with the most; every other row is cut once: answer = number of rows - max boundary count.
 * The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
 * each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
 *
 * (The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
 * not after the eighth brick.)
 *
 * Every row must have the same total length and positive brick lengths, otherwise
 * RangeError. An empty wall needs no cuts.
 *
 * Time Complexity: O(total number of bricks)
 * Space Complexity: O(number of distinct boundary positions)
 */
function fewestBricksCut(wall) {
  if (wall.length === 0) {
    return 0;
  }
  let width = null;
  for (const row of wall) {
    if (row.length === 0) {
      throw new RangeError(INVALID_MESSAGE);
    }
    let total = 0;
    for (const brick of row) {
      if (brick <= 0) {
        throw new RangeError(INVALID_MESSAGE);
      }
      total += brick;
    }
    if (width === null) {
      width = total;
    } else if (width !== total) {
      throw new RangeError(INVALID_MESSAGE);
    }
  }

  const boundaries = new Map();
  let mostShared = 0;
  for (const row of wall) {
    let position = 0;
    for (let i = 0; i < row.length - 1; i++) {
      position += row[i];
      const count = (boundaries.get(position) || 0) + 1;
      boundaries.set(position, count);
      mostShared = Math.max(mostShared, count);
    }
  }
  return wall.length - mostShared;
}

/** Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick. */
function fewestBricksCutBruteForce(wall) {
  if (wall.length === 0) {
    return 0;
  }
  let width = 0;
  for (const brick of wall[0]) {
    width += brick;
  }
  let best = wall.length;
  for (let x = 1; x < width; x++) {
    let cuts = 0;
    for (const row of wall) {
      let start = 0;
      for (const brick of row) {
        if (start < x && x < start + brick) {
          cuts++;
        }
        start += brick;
      }
    }
    best = Math.min(best, cuts);
  }
  return best;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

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

function wall(...rows) {
  return rows.map((row) => [...row]);
}

function runTests() {
  const promptWall = wall([3, 5, 1, 1], [2, 3, 3, 2], [5, 5], [4, 4, 2], [1, 3, 3, 3], [1, 1, 6, 1, 1]);
  let result = fewestBricksCut(promptWall);
  check(1, result === 2, `prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: ${result}`);

  const names = [
    "empty wall",
    "one row of bricks: cut at any joint",
    "one brick per row: every row is cut",
    "single unit-wide column",
    "all rows share a boundary",
    "no shared boundary",
    "two rows, one joint in common",
    "whole-wall edges do not count as a free line",
  ];
  const walls = [
    wall(),
    wall([1, 2, 3]),
    wall([6], [6], [6]),
    wall([1], [1]),
    wall([2, 2], [2, 2], [2, 2]),
    wall([1, 3], [3, 1], [2, 2]),
    wall([1, 2, 1], [2, 2]),
    wall([4], [1, 3]),
  ];
  const expecteds = [0, 0, 3, 2, 0, 2, 1, 1];
  let number = 1;
  for (let i = 0; i < names.length; i++) {
    number++;
    result = fewestBricksCut(walls[i]);
    check(number, result === expecteds[i], `${names[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const invalid = [wall([1, 2], [4]), wall([0, 3], [3]), wall([]), wall([-1, 4], [3])];
  let accepted = 0;
  for (const bad of invalid) {
    if (!throwsError(() => fewestBricksCut(bad), RangeError)) {
      accepted++;
    }
  }
  check(number, accepted === 0, `uneven rows, non-positive bricks and empty rows raise RangeError | Accepted: ${accepted}`);

  number++;
  const rng = new Random(104);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const width = rng.nextInt(12) + 1;
    const rowCount = rng.nextInt(6) + 1;
    const random = [];
    for (let r = 0; r < rowCount; r++) {
      const row = [];
      let remaining = width;
      while (remaining > 0) {
        const brick = rng.nextInt(remaining) + 1;
        row.push(brick);
        remaining -= brick;
      }
      random.push(row);
    }
    if (fewestBricksCut(random) !== fewestBricksCutBruteForce(random)) {
      bad++;
    }
  }
  check(number, bad === 0, `600 seeded random walls match trying every position | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
