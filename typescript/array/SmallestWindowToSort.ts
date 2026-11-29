/*
 * This problem was asked by WhatsApp.
 *
 * Given an array of integers out of order, determine the bounds of the
 * smallest window that must be sorted in order for the entire array to be
 * sorted.
 *
 * For example, given [3, 7, 5, 6, 9], you should return (1, 3)
 */

export {};

/** Deterministic seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java-style Arrays.toString (null prints as "null"). */
function fmt(values: readonly unknown[] | null): string {
  return values === null ? "null" : `[${values.join(", ")}]`;
}

function sameWindow(a: readonly number[] | null, b: readonly number[] | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Two scans decide the window's edges.
 * - Scanning left to right with a running maximum, any element smaller than the maximum before it is out
 *   of place; the LAST such index is the window's right edge (everything after it is already at least as
 *   large as everything before it).
 * - Scanning right to left with a running minimum, any element larger than the minimum after it is out of
 *   place; the LAST such index found (the leftmost) is the window's left edge.
 * Sorting exactly that window, and nothing smaller, sorts the whole array.
 *
 * Returns `[start, end]` as inclusive indices, or `null` if the array is already sorted (no
 * window needed). The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function smallestWindowToSort(nums: readonly number[]): number[] | null {
  const n = nums.length;
  let start = -1;
  let end = -1;

  let runningMax = -Infinity;
  for (let i = 0; i < n; i++) {
    const v = nums[i] as number;
    if (v < runningMax) {
      end = i;
    } else {
      runningMax = v;
    }
  }

  let runningMin = Infinity;
  for (let i = n - 1; i >= 0; i--) {
    const v = nums[i] as number;
    if (v > runningMin) {
      start = i;
    } else {
      runningMin = v;
    }
  }

  if (end === -1) {
    return null;
  }
  return [start, end];
}

/**
 * Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
 * `[start, end]` (inclusive) or `null` if the array is already sorted.
 */
function smallestWindowBruteForce(nums: readonly number[]): number[] | null {
  const target = nums.slice().sort((a, b) => a - b);
  if (sameWindow(nums, target)) {
    return null;
  }
  const n = nums.length;
  for (let length = 1; length <= n; length++) {
    for (let start = 0; start + length <= n; start++) {
      const candidate = nums.slice();
      const sortedPart = candidate.slice(start, start + length).sort((a, b) => a - b);
      candidate.splice(start, length, ...sortedPart);
      if (sameWindow(candidate, target)) {
        return [start, start + length - 1];
      }
    }
  }
  return null;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [3, 7, 5, 6, 9],
    [1, 2, 3, 4],
    [],
    [5],
    [4, 3, 2, 1],
    [2, 1],
    [1, 3, 2, 4],
    [1, 2, 2, 1], // duplicates: the equal 2s still have to move
    [1, 2, 5, 3, 4, 6],
    [10, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 2, 2, 2],
  ];
  const expecteds: (number[] | null)[] = [
    [1, 3], null, null, null, [0, 3], [0, 1], [1, 2], [1, 3], [2, 4], [0, 3], [0, 3], null,
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const input = inputs[i] as number[];
    const expected = expecteds[i] as number[] | null;
    const snapshot = input.slice();
    const result = smallestWindowToSort(input);
    const ok = sameWindow(result, expected) && sameWindow(input, snapshot);
    check(number, ok, `nums=${fmt(input)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  number++;
  const rng = mulberry32(76);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const nums: number[] = [];
    const len = nextInt(rng, 10);
    for (let i = 0; i < len; i++) {
      nums.push(nextInt(rng, 7));
    }
    if (!sameWindow(smallestWindowToSort(nums), smallestWindowBruteForce(nums))) {
      bad++;
    }
  }
  check(number, bad === 0,
    `600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
