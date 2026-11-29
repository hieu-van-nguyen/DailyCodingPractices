/*
 * This problem was asked by Amazon.
 *
 * Given a sorted array, find the smallest positive integer that is not the
 * sum of a subset of the array.
 *
 * For example, for the input [1, 2, 3, 10], you should return 7.
 *
 * Do this in O(N) time
 */

"use strict";

/**
 * Keep `reach` = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
 * formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
 * extends that range or doesn't:
 * - x <= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
 *   reach grows by x;
 * - x > reach: nothing at all can form `reach` (every remaining element is larger), so the
 *   answer is reach.
 * Starting from reach = 1, the final value is the answer. (A RangeError is thrown if the sum would leave the
 * safe-integer range, mirroring Java's long result.)
 *
 * The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
 * otherwise RangeError is thrown.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function smallestUnreachableSum(sortedNums) {
  let previous = 0;
  for (const x of sortedNums) {
    if (x < 0 || x < previous) {
      throw new RangeError("array must be sorted ascending and non-negative");
    }
    previous = x;
  }

  let reach = 1;
  for (const x of sortedNums) {
    if (x > reach) {
      break;
    }
    reach += x;
    if (!Number.isSafeInteger(reach)) {
      throw new RangeError("sum exceeds the safe integer range");
    }
  }
  return reach;
}

/** Independent oracle: build every subset sum, then find the first missing positive integer. */
function smallestUnreachableSumBruteForce(nums) {
  const sums = new Set([0]);
  for (const x of nums) {
    const shifted = new Set();
    for (const s of sums) {
      shifted.add(s + x);
    }
    for (const s of shifted) {
      sums.add(s);
    }
  }
  let candidate = 1;
  while (sums.has(candidate)) {
    candidate++;
  }
  return candidate;
}

// --- Test Suite ---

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

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [1, 2, 3, 10],
    [],
    [1],
    [2], // 1 can't be formed
    [1, 1, 1, 1],
    [1, 2, 4, 8],
    [1, 2, 5, 10, 20, 40],
    [1, 3, 6, 10, 11, 15],
    [0, 0, 1, 2],
    [1, 1, 3, 4],
  ];
  const expecteds = [7, 1, 2, 1, 5, 16, 4, 2, 4, 10];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = smallestUnreachableSum(inputs[i]);
    check(number, result === expecteds[i], `nums=${toStr(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = new SeededRandom(44);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const nums = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(13);
    }
    nums.sort((a, b) => a - b);
    if (smallestUnreachableSum(nums) !== smallestUnreachableSumBruteForce(nums)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random sorted arrays match the subset-sum oracle | Bad: ${bad}`);

  const badInputs = [[3, 1, 2], [-1, 2]];
  for (const badInput of badInputs) {
    number++;
    const ok = throwsError(() => smallestUnreachableSum(badInput), RangeError);
    check(number, ok, `invalid input ${toStr(badInput)} raises RangeError (Java: IllegalArgumentException)`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
