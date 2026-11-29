/*
 * This problem was asked by Yelp.
 *
 * You are given an array of integers, where each element represents the
 * maximum number of steps that can be jumped going forward from that
 * element. Write a function to return the minimum number of jumps you must
 * take in order to get from the start to the end of the array.
 *
 * For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
 * as the optimal solution involves jumping from 6 to 5, and then from 5 to 9
 */

export {};

/**
 * Greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a contiguous
 * range. Scan once while tracking `currentEnd`, the last index reachable with the jumps used so far, and
 * `farthest`, the furthest index reachable with one more jump from anything seen. On arriving at
 * currentEnd (and not yet at the last index) one more jump is unavoidable, and the new range ends at
 * `farthest`. If the scan reaches an index beyond what any earlier index could reach, the end is
 * unreachable.
 *
 * Returns `null` (the Python None) when the last index cannot be reached. Arrays of length 0 or 1
 * need 0 jumps. (Indices plus 32-bit jump lengths stay far below 2^53, so `number` is exact.)
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function minJumps(nums: readonly number[]): number | null {
  const last = nums.length - 1;
  if (last <= 0) {
    return 0;
  }

  let jumps = 0;
  let currentEnd = 0;
  let farthest = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > farthest) {
      return null;
    }
    farthest = Math.max(farthest, i + nums[i]);
    if (i === currentEnd && i < last) {
      jumps++;
      currentEnd = farthest;
      if (currentEnd >= last) {
        return jumps;
      }
    }
  }
  return currentEnd >= last ? jumps : null;
}

/**
 * Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index. Returns
 * `null` when the last index is unreachable.
 */
function minJumpsDp(nums: readonly number[]): number | null {
  const n = nums.length;
  if (n <= 1) {
    return 0;
  }
  const unreachable = Infinity;
  const best: number[] = new Array<number>(n).fill(unreachable);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i] === unreachable) {
      continue;
    }
    const limit = Math.min(n, i + nums[i] + 1);
    for (let j = i + 1; j < limit; j++) {
      best[j] = Math.min(best[j], best[i] + 1);
    }
  }
  return best[n - 1] === unreachable ? null : best[n - 1];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const inputs: number[][] = [
    [6, 2, 4, 0, 5, 1, 1, 4, 2, 9],
    [],
    [0],
    [5],
    [1, 1, 1, 1],
    [2, 3, 1, 1, 4],
    [0, 1], // stuck at the start
    [1, 0, 1], // blocked by a zero
    [3, 2, 1, 0, 4],
    [10, 0, 0, 0, 0], // one big jump
    [1, 2, 3, 4, 5],
  ];
  const expected: (number | null)[] = [2, 0, 0, 0, 3, 2, null, null, null, 1, 3];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = minJumps(inputs[i]);
    check(testNumber, result === expected[i],
      `nums=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng = mulberry32(64);
  const bad: string[] = [];
  let sawUnreachable = false;
  let sawReachable = false;
  for (let round = 0; round < 600; round++) {
    const nums: number[] = [];
    const len = nextInt(rng, 13);
    for (let i = 0; i < len; i++) {
      nums.push(nextInt(rng, 5));
    }
    const result = minJumps(nums);
    if (result === null) {
      sawUnreachable = true;
    } else {
      sawReachable = true;
    }
    if (result !== minJumpsDp(nums)) {
      bad.push(fmt(nums));
    }
  }
  const ok = bad.length === 0 && sawUnreachable && sawReachable;
  check(testNumber, ok,
    `600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: ${fmt(bad.slice(0, 2))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
