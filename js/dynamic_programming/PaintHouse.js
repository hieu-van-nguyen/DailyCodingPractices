/*
 * This problem was asked by Facebook.
 *
 * A builder is looking to build a row of N houses that can be of K different
 * colors. He has a goal of minimizing cost while ensuring that no two
 * neighboring houses are of the same color.
 *
 * Given an N by K matrix where the nth row and kth column represents the cost
 * to build the nth house with kth color, return the minimum cost which
 * achieves this goal.
 *
 * Design note: if N > 1 and K == 1, there is no valid coloring (every house
 * would be forced to share the one available color with its neighbor), so
 * this implementation throws RangeError (the JS stand-in for Java's
 * IllegalArgumentException) rather than returning a bogus number.
 */

"use strict";

/**
 * Row-by-row DP. For each house, the best cost to paint it color c is
 * costs[i][c] plus the best previous-row cost among colors != c. Rather
 * than scanning all K previous colors for every color (O(K^2) per row),
 * we only need the previous row's smallest cost and, for the one color
 * that achieves it, the second-smallest -- both computable in O(K) per
 * row.
 *
 * No houses gives 0. Throws RangeError when N > 1 and K == 1 (no valid
 * coloring) or when there are houses but no colors (the Python original fails the same way on an empty
 * minimum). Totals are plain Numbers (exact well beyond the int range).
 *
 * Time Complexity: O(N * K)
 * Space Complexity: O(K) (rolling previous-row costs)
 */
function paintHouse(costs) {
  if (costs.length === 0) {
    return 0;
  }

  const n = costs.length;
  const k = costs[0].length;

  if (n > 1 && k === 1) {
    throw new RangeError("no valid coloring: N > 1 houses but only 1 color available");
  }
  if (k === 0) {
    throw new RangeError("no colors available");
  }

  let prev = new Array(k).fill(0);
  for (let c = 0; c < k; c++) {
    prev[c] = costs[0][c];
  }

  for (let i = 1; i < n; i++) {
    let min1Idx = 0;
    for (let j = 1; j < k; j++) {
      if (prev[j] < prev[min1Idx]) {
        min1Idx = j;
      }
    }
    const min1 = prev[min1Idx];
    let min2 = Infinity;
    for (let j = 0; j < k; j++) {
      if (j !== min1Idx) {
        min2 = Math.min(min2, prev[j]);
      }
    }

    const curr = new Array(k).fill(0);
    for (let color = 0; color < k; color++) {
      const base = color === min1Idx ? min2 : min1;
      curr[color] = costs[i][color] + base;
    }
    prev = curr;
  }

  let best = prev[0];
  for (const v of prev) {
    best = Math.min(best, v);
  }
  return best;
}

/** Independent oracle: exhaustive search over every valid coloring. */
function bruteForce(costs, house, lastColor) {
  if (house === costs.length) {
    return 0;
  }
  let best = Infinity;
  for (let c = 0; c < costs[house].length; c++) {
    if (c !== lastColor) {
      best = Math.min(best, costs[house][c] + bruteForce(costs, house + 1, c));
    }
  }
  return best;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

/** Equivalent of Java's Arrays.deepToString for nested arrays of numbers. */
function deepToString(a) {
  return Array.isArray(a) ? "[" + a.map(deepToString).join(", ") + "]" : String(a);
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [[17, 2, 17], [16, 16, 5], [14, 3, 19]], // 2 + 5 + 3
    [[5]], // single house, single color
    [], // no houses
    [[1, 2], [2, 1], [1, 2]], // 1 + 1 + 1 (alternate colors)
    [[7, 3], [2, 6]], // 3 + 2
  ];
  const expected = [10, 5, 0, 3, 5];
  for (let i = 0; i < inputs.length; i++) {
    const result = paintHouse(inputs[i]);
    check(i + 1, result === expected[i], `${deepToString(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // N > 1, K == 1: no valid coloring exists.
  check(6, throwsError(() => paintHouse([[5], [5]]), RangeError), "RangeError raised for N>1, K=1");

  // Extra: houses but no colors.
  check(7, throwsError(() => paintHouse([[], []]), RangeError), "RangeError raised for houses with zero colors");

  // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
  const rng = new Random(17);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const n = 1 + rng.nextInt(6);
    const k = 2 + rng.nextInt(3);
    const costs = Array.from({ length: n }, () => new Array(k).fill(0));
    for (const row of costs) {
      for (let c = 0; c < k; c++) {
        row[c] = rng.nextInt(20);
      }
    }
    if (paintHouse(costs) !== bruteForce(costs, 0, -1)) {
      bad++;
    }
  }
  check(8, bad === 0, `500 seeded random matrices match exhaustive search | Bad: ${bad}`);

  const huge = Array.from({ length: 4 }, () => new Array(2).fill(2147483647));
  check(9, paintHouse(huge) === 4 * 2147483647, "totals beyond the int range are summed exactly");

  if (failures > 0) process.exitCode = 1;
}

runTests();
