/*
 * This problem was asked by Uber.
 *
 * You have N stones in a row, and would like to create from them a pyramid.
 * This pyramid should be constructed such that the height of each stone
 * increases by one until reaching the tallest stone, after which the heights
 * decrease by one. In addition, the start and end stones of the pyramid
 * should each be one stone high.
 *
 * You can change the height of any stone by paying a cost of 1 unit to lower
 * its height by 1, as many times as necessary. Given this information,
 * determine the lowest cost method to produce this pyramid.
 *
 * For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
 * to pay 2 to create [0, 1, 2, 3, 2, 1].
 */

"use strict";

/**
 * Reading of the prompt that matches its example: the finished pyramid is a run of consecutive stones with
 * heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone outside the run is lowered
 * to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so the stone at distance j
 * from the peak needs height at least H - j. The pyramid of peak height H uses exactly H^2 units of height, so
 * the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
 *
 * Two sweeps find it. `rise[i]` is the tallest ascending staircase 1, 2, ... that can end at stone i:
 * rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). `fall[i]` is the same from the
 * right. A pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
 * min(rise[i], fall[i]).
 *
 * Stone heights must be non-negative integers (RangeError otherwise; a null array is rejected
 * too). With no positive stone nothing needs paying: the answer is 0. The cost is a Number, exact for sums up
 * to 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function minPyramidCost(stones) {
  if (stones === null || stones === undefined) {
    throw new RangeError("stones must not be null");
  }
  for (const s of stones) {
    if (!Number.isInteger(s) || s < 0) {
      throw new RangeError("stone heights must be non-negative integers");
    }
  }
  const sw = sweeps(stones);
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < stones.length; i++) {
    peak = Math.max(peak, Math.min(sw[0][i], sw[1][i]));
    sum += stones[i];
  }
  return sum - peak * peak;
}

/** [rise, fall] staircases described above. */
function sweeps(stones) {
  const n = stones.length;
  const rise = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    rise[i] = Math.min(stones[i], (i > 0 ? rise[i - 1] : 0) + 1);
  }
  const fall = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    fall[i] = Math.min(stones[i], (i + 1 < n ? fall[i + 1] : 0) + 1);
  }
  return [rise, fall];
}

/** The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1]. */
function pyramidTarget(stones) {
  const n = stones.length;
  const sw = sweeps(stones);
  let best = 0;
  let peakIndex = -1;
  for (let i = 0; i < n; i++) {
    const height = Math.min(sw[0][i], sw[1][i]);
    if (height > best) {
      best = height;
      peakIndex = i;
    }
  }
  const target = new Array(n).fill(0);
  if (peakIndex >= 0) {
    for (let j = -(best - 1); j < best; j++) {
      target[peakIndex + j] = best - Math.abs(j);
    }
  }
  return target;
}

/**
 * Independent oracle for small inputs: enumerate EVERY way of lowering the stones, keep the results that
 * really are a pyramid (or all zeros), and take the cheapest.
 */
function minPyramidCostBruteForce(stones) {
  let total = 0;
  for (const s of stones) {
    total += s;
  }
  const best = [-1];
  enumerate(stones, new Array(stones.length).fill(0), 0, total, best);
  return best[0];
}

function enumerate(stones, heights, index, total, best) {
  if (index === stones.length) {
    if (isPyramid(heights)) {
      let kept = 0;
      for (const h of heights) {
        kept += h;
      }
      const cost = total - kept;
      best[0] = best[0] < 0 ? cost : Math.min(best[0], cost);
    }
    return;
  }
  for (let h = 0; h <= stones[index]; h++) {
    heights[index] = h;
    enumerate(stones, heights, index + 1, total, best);
  }
}

function isPyramid(heights) {
  const nonzero = [];
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] !== 0) {
      nonzero.push(i);
    }
  }
  if (nonzero.length === 0) {
    return true;
  }
  const first = nonzero[0];
  if (nonzero[nonzero.length - 1] - first + 1 !== nonzero.length) {
    return false; // the non-zero stones must be contiguous
  }
  let peak = 0;
  for (const i of nonzero) {
    peak = Math.max(peak, heights[i]);
  }
  if (nonzero.length !== 2 * peak - 1) {
    return false;
  }
  for (let k = 0; k < nonzero.length; k++) {
    if (heights[first + k] !== peak - Math.abs(k - (peak - 1))) {
      return false; // exactly 1, 2, .., peak, .., 2, 1
    }
  }
  return true;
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

/** Equivalent of Java's Arrays.toString (null-safe). */
function arrayToString(a) {
  return a === null ? "null" : "[" + a.join(", ") + "]";
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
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
  const prompt = minPyramidCost([1, 1, 3, 3, 2, 1]);
  check(1, prompt === 2, `prompt example | Expected: 2, Got: ${prompt}`);

  const shape = pyramidTarget([1, 1, 3, 3, 2, 1]);
  check(2, arraysEqual(shape, [0, 1, 2, 3, 2, 1]),
    `the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: ${arrayToString(shape)}`);

  const stonesCases = [
    [],
    [0, 0, 0],
    [1],
    [5], // lower one stone to height 1
    [1, 2, 1], // already a pyramid
    [1, 2, 3, 2, 1],
    [3, 3, 3], // best is 1, 2, 1: 4 of the 9 units are kept
    [1, 1, 1, 1], // H = 1: only a single stone of height 1 survives
    [4, 4, 4, 4, 4], // best is 1,2,3,2,1 = 9 units of 20
    [1, 5, 1], // lower the 5 to 2: the pyramid 1, 2, 1
    [2, 2], // 1, 2 is not a pyramid (it must come back down): one stone of height 1
  ];
  const expecteds = [0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3];
  let number = 2;
  for (let i = 0; i < stonesCases.length; i++) {
    number++;
    const stones = stonesCases[i];
    const result = minPyramidCost(stones);
    let maxStone = 0;
    for (const s of stones) {
      maxStone = Math.max(maxStone, s);
    }
    const oracle = stones.length <= 5 && maxStone <= 5 ? minPyramidCostBruteForce(stones) : null;
    const ok = result === expecteds[i] && (oracle === null || oracle === expecteds[i]);
    check(number, ok, `stones=${arrayToString(stones)} | Expected: ${expecteds[i]}, Got: ${result}, brute force: ${oracle}`);
  }

  number++;
  // The Python cases 1.5 and "a" (non-integers) cannot be expressed with Java's int[]; extremes and null stand in.
  const invalid = [[-1, 2], [-2147483648], null];
  const errors = [];
  for (const bad of invalid) {
    if (!throwsError(() => minPyramidCost(bad), RangeError)) {
      errors.push(arrayToString(bad));
    }
  }
  check(number, errors.length === 0,
    `negative heights and a null array raise RangeError | Accepted: ${arrayToString(errors)}`);

  number++;
  const rng = new Random(113);
  const bad = [];
  for (let round = 0; round < 600; round++) {
    const stones = new Array(rng.nextInt(7)).fill(0);
    for (let i = 0; i < stones.length; i++) {
      stones[i] = rng.nextInt(5);
    }
    const target = pyramidTarget(stones);
    const cost = minPyramidCost(stones);
    let targetSum = 0;
    let legal = true;
    let stoneSum = 0;
    for (let i = 0; i < stones.length; i++) {
      targetSum += target[i];
      stoneSum += stones[i];
      legal = legal && target[i] <= stones[i];
    }
    if (cost !== minPyramidCostBruteForce(stones) || stoneSum - targetSum !== cost || !legal) {
      bad.push(arrayToString(stones));
    }
  }
  check(number, bad.length === 0, "600 seeded random rows match exhaustive search, and the target shape is a " +
    `legal lowering with that cost | Bad: ${arrayToString(bad.slice(0, 2))}`);

  number++;
  const big = new Array(200001).fill(1000000);
  check(number, minPyramidCost(big) === 200001 * 1000000 - 100001 * 100001,
    "200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2");

  if (failures > 0) process.exitCode = 1;
}

runTests();
