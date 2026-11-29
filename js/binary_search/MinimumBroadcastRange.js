/*
 * This problem was asked by Spotify.
 *
 * You are the technical director of WSPT radio, serving listeners nationwide.
 * For simplicity's sake we can consider each listener to live along a
 * horizontal line stretching from 0 (west) to 1000 (east).
 *
 * Given a list of N listeners, and a list of M radio towers, each placed at
 * various locations along this line, determine what the minimum broadcast
 * range would have to be in order for each listener's home to be covered.
 *
 * For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
 * this case the minimum range would be 5, since that would be required for
 * the tower at position 15 to reach the listener at position 20
 */

"use strict";

/**
 * Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
 * The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
 * listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
 * them (the nearest tower must be one of those two).
 *
 * No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
 * RangeError. The inputs are not modified. Positions may be integers or floating-point numbers (the Java
 * long[] and double[] overloads are one function here); the 0..1000 limit in the prompt is not enforced.
 *
 * Time Complexity: O((N + M) log M)
 * Space Complexity: O(M)
 */
function minimumRange(listeners, towers) {
  if (listeners.length === 0) {
    return 0;
  }
  if (towers.length === 0) {
    throw new RangeError("there are no towers to cover the listeners");
  }
  const ordered = towers.slice().sort((a, b) => a - b);
  let farthest = 0;
  for (const listener of listeners) {
    const index = bisectLeft(ordered, listener);
    let nearest = Infinity;
    for (let j = index - 1; j <= index; j++) {
      if (0 <= j && j < ordered.length) {
        nearest = Math.min(nearest, Math.abs(listener - ordered[j]));
      }
    }
    farthest = Math.max(farthest, nearest);
  }
  return farthest;
}

/** Index of the first element of the sorted array that is not less than value (the array length if none). */
function bisectLeft(ordered, value) {
  let low = 0;
  let high = ordered.length;
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    if (ordered[mid] < value) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
 * small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
 * only; the towers must not be empty unless there are no listeners.)
 */
function minimumRangeBySearchOnAnswer(listeners, towers) {
  if (listeners.length === 0) {
    return 0;
  }
  let maxPosition = -Infinity;
  let minPosition = Infinity;
  for (const v of listeners) {
    maxPosition = Math.max(maxPosition, v);
    minPosition = Math.min(minPosition, v);
  }
  for (const v of towers) {
    maxPosition = Math.max(maxPosition, v);
    minPosition = Math.min(minPosition, v);
  }
  let low = 0;
  let high = maxPosition - minPosition;
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    if (covered(listeners, towers, mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function covered(listeners, towers, radius) {
  for (const listener of listeners) {
    let any = false;
    for (const tower of towers) {
      if (Math.abs(listener - tower) <= radius) {
        any = true;
        break;
      }
    }
    if (!any) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

class SeededRandom {
  // mulberry32 PRNG
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  nextDouble() {
    return this.nextUint32() / 4294967296;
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function runTests() {
  const result = minimumRange([1, 5, 11, 20], [4, 8, 15]);
  check(1, result === 5, `prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: ${result}`);

  const inputs = [
    [[], [4]],
    [[7], [7]],
    [[7], [3, 100]],
    [[0, 1000], [500]],
    [[10], [4, 12]],
    [[1, 2, 3], [2]],
    [[5, 5, 5], [1, 9]],
    [[0, 10, 20, 30], [0, 10, 20, 30]],
  ];
  const expecteds = [0, 0, 4, 500, 2, 1, 4, 0];
  let testNumber = 1;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const r = minimumRange(inputs[i][0], inputs[i][1]);
    check(testNumber, r === expecteds[i], `listeners=[${inputs[i][0].join(", ")}], towers=`
      + `[${inputs[i][1].join(", ")}] | Expected: ${expecteds[i]}, Got: ${r}`);
  }

  testNumber++;
  const floatListeners = [2.5];
  const floatTowers = [1, 4];
  const floatResult = minimumRange(floatListeners, floatTowers);
  check(testNumber, floatResult === 1.5, `listeners=[${floatListeners.join(", ")}], towers=`
    + `[${floatTowers.join(", ")}] (floating-point positions) | Expected: 1.5, Got: ${floatResult}`);

  testNumber++;
  const threw = throwsError(() => minimumRange([1, 2], []), RangeError);
  check(testNumber, threw, "listeners but no towers throws RangeError");

  testNumber++;
  const listeners = [11, 1, 20, 5];
  const towers = [15, 4, 8];
  minimumRange(listeners, towers);
  check(testNumber, arraysEqual(listeners, [11, 1, 20, 5]) && arraysEqual(towers, [15, 4, 8]),
    "the input arrays are not reordered");

  testNumber++;
  const rng = new SeededRandom(127);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const ls = new Array(rng.nextInt(13)).fill(0);
    for (let i = 0; i < ls.length; i++) {
      ls[i] = rng.nextInt(1001);
    }
    const ts = new Array(1 + rng.nextInt(6)).fill(0);
    for (let i = 0; i < ts.length; i++) {
      ts[i] = rng.nextInt(1001);
    }
    let brute = 0;
    for (const l of ls) {
      let nearest = Infinity;
      for (const t of ts) {
        nearest = Math.min(nearest, Math.abs(l - t));
      }
      brute = Math.max(brute, nearest);
    }
    const r = minimumRange(ls, ts);
    if (r !== brute || r !== minimumRangeBySearchOnAnswer(ls, ts)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, "1000 seeded random layouts match both the brute-force nearest tower and a "
    + `binary search on the range | Bad: ${bad}`);

  testNumber++;
  const bigListeners = new Array(100000).fill(0);
  for (let i = 0; i < bigListeners.length; i++) {
    bigListeners[i] = rng.nextInt(1000000001);
  }
  const bigTowers = new Array(50000).fill(0);
  for (let i = 0; i < bigTowers.length; i++) {
    bigTowers[i] = rng.nextInt(1000000001);
  }
  const bigResult = minimumRange(bigListeners, bigTowers);
  // Every listener must be covered by the returned range, and some listener must need exactly it.
  const sortedTowers = bigTowers.slice().sort((a, b) => a - b);
  let maxDistance = 0;
  let needingExactly = 0;
  const distances = new Array(bigListeners.length).fill(0);
  for (let i = 0; i < bigListeners.length; i++) {
    const at = bisectLeft(sortedTowers, bigListeners[i]);
    const below = Math.abs(bigListeners[i] - sortedTowers[Math.max(0, at - 1)]);
    const above = Math.abs(bigListeners[i] - sortedTowers[Math.min(sortedTowers.length - 1, at)]);
    distances[i] = Math.min(below, above);
    maxDistance = Math.max(maxDistance, distances[i]);
  }
  for (const d of distances) {
    if (d === bigResult) {
      needingExactly++;
    }
  }
  check(testNumber, bigResult === maxDistance && needingExactly >= 1,
    `100000 listeners and 50000 towers (range ${bigResult})`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
