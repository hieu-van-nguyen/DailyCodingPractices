/*
 * This problem was asked by Google.
 *
 * You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
 *
 * Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
 *
 * For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
 *
 * ---------------------
 * | . | . | x | . | o |
 * ---------------------
 * | o | . | . | . | . |
 * ---------------------
 * | o | . | . | . | o |
 * ---------------------
 * | . | . | o | . | . |
 * ---------------------
 * return (0, 4), since that coin is closest. This map would be represented in our question as:
 *
 * Our position: (0, 2)
 * Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
 *
 * (In JavaScript a position or coin is an array [row, column].)
 */

"use strict";

/**
 * One pass computing |row difference| + |column difference| to every coin and keeping the smallest. With no
 * obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
 * nothing more is needed. Ties go to the coin that appears first in the array (the prompt allows any).
 * Returns null when there are no coins. Distances are computed in double arithmetic, which is exact for
 * 32-bit integer coordinates (the largest possible distance is below 2^34).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function closestCoin(position, coins) {
  let best = null;
  let bestDistance = 0;
  for (const coin of coins) {
    const distance = Math.abs(coin[0] - position[0]) + Math.abs(coin[1] - position[1]);
    if (best === null || distance < bestDistance) {
      best = coin;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps.
 * Returns the number of steps, or -1 (Python's None) when the target is not reachable.
 */
function walkingDistance(start, target, size) {
  const dist = Array.from({ length: size }, () => new Array(size).fill(-1));
  dist[start[0]][start[1]] = 0;
  const queue = [start];
  let head = 0;
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < queue.length) {
    const cell = queue[head++];
    if (cell[0] === target[0] && cell[1] === target[1]) {
      return dist[cell[0]][cell[1]];
    }
    for (const step of steps) {
      const row = cell[0] + step[0];
      const col = cell[1] + step[1];
      if (row >= 0 && row < size && col >= 0 && col < size && dist[row][col] < 0) {
        dist[row][col] = dist[cell[0]][cell[1]] + 1;
        queue.push([row, col]);
      }
    }
  }
  return -1;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced.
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

/** Mirrors Java's Arrays.equals on int[] (null equals null). */
function pointsEqual(a, b) {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(point) {
  return point === null ? "null" : `(${point[0]}, ${point[1]})`;
}

function runTests() {
  let result = closestCoin([0, 2], [[0, 4], [1, 0], [2, 0], [3, 2]]);
  check(1, pointsEqual(result, [0, 4]), `prompt example | Expected: (0, 4), Got: ${show(result)}`);

  const positions = [[0, 0], [0, 0], [2, 2], [0, 0], [0, 0], [5, 5], [0, 0]];
  const coinSets = [
    [],
    [[5, 5]],
    [[2, 2], [0, 0]],                       // standing on a coin
    [[3, 0], [0, 2], [1, 0]],
    [[0, 3], [3, 0]],                       // tie: the first one listed
    [[0, 5], [5, 0], [9, 9], [6, 6]],
    [[-1, -1], [4, 4]],                     // negative coordinates are fine
  ];
  const expecteds = [null, [5, 5], [2, 2], [1, 0], [0, 3], [6, 6], [-1, -1]];
  let number = 1;
  for (let i = 0; i < positions.length; i++) {
    number++;
    result = closestCoin(positions[i], coinSets[i]);
    check(number, pointsEqual(result, expecteds[i]), `from ${show(positions[i])}, ${coinSets[i].length}` +
      ` coins | Expected: ${show(expecteds[i])}, Got: ${show(result)}`);
  }

  number++;
  const rng = new SeededRandom(182);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const size = rng.nextInt(8) + 2;
    const cells = new Set();
    const count = rng.nextInt(8) + 1;
    for (let i = 0; i < count; i++) {
      cells.add(rng.nextInt(size) * size + rng.nextInt(size));
    }
    const coins = [];
    for (const cell of cells) {
      coins.push([Math.trunc(cell / size), cell % size]);
    }
    const position = [rng.nextInt(size), rng.nextInt(size)];
    const found = closestCoin(position, coins);
    let best = Number.MAX_SAFE_INTEGER;
    for (const coin of coins) {
      best = Math.min(best, walkingDistance(position, coin, size));
    }
    let isCoin = false;
    for (const coin of coins) {
      isCoin = isCoin || pointsEqual(coin, found);
    }
    if (!isCoin || walkingDistance(position, found, size) !== best) {
      bad++;
    }
  }
  check(number, bad === 0, "500 seeded random maps: the coin returned is a coin at the true walking distance minimum " +
    `(checked by breadth-first search) | Bad: ${bad}`);

  number++;
  const many = new Array(200000);
  for (let i = 1; i <= many.length; i++) {
    many[i - 1] = [i, -i];
  }
  check(number, pointsEqual(closestCoin([0, 0], many), [1, -1]), "200000 coins in a single pass");

  number++;
  const INT_MIN = -2147483648;
  const INT_MAX = 2147483647;
  result = closestCoin([INT_MIN, INT_MIN], [[INT_MAX, INT_MAX], [0, 0]]);
  check(number, pointsEqual(result, [0, 0]),
    `extreme int coordinates: distances are computed without overflow | Got: ${show(result)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
