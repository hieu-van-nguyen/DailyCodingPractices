/*
 * This problem was asked by Microsoft.
 *
 * Given an array of positive integers, divide the array into two subsets
 * such that the difference between the sum of the subsets is as small as
 * possible.
 *
 * For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
 * {5, 15, 20}, which has a difference of 5, which is the smallest possible
 * difference.
 */

export {};

/** The two subsets (each in the original order) and the difference of their sums. */
interface Split {
  smaller: number[];
  larger: number[];
  difference: number;
}

/**
 * Subset-sum DP. If one subset has sum s, the other has total - s, and
 * the difference is total - 2s; so find the reachable s <= total / 2
 * that is largest. `how.get(s)` stores the index of the item whose
 * processing first made sum s reachable; the previous sum s - nums[i]
 * was reachable BEFORE item i, so walking back through `how`
 * uses each item at most once and recovers an actual subset.
 *
 * Returns (smaller subset, larger subset, difference), each subset
 * listed in the original order. The split is one optimal answer; when
 * several exist, which one is returned is not specified. Elements must
 * be positive integers, otherwise an Error is thrown (IllegalArgumentException in Java).
 * Sums are plain numbers (Java used longs): every value here stays far below 2^53.
 *
 * Time Complexity: O(n * total)
 * Space Complexity: O(total)
 */
function minSubsetDifference(nums: readonly number[]): Split {
  for (const x of nums) {
    if (x <= 0) {
      throw new Error("all elements must be positive integers");
    }
  }

  let total = 0;
  for (const x of nums) {
    total += x;
  }
  const half = Math.trunc(total / 2);
  const how = new Map<number, number>();
  how.set(0, -1);
  for (let i = 0; i < nums.length; i++) {
    const snapshot: number[] = [...how.keys()]; // sums reachable before item i
    for (const s of snapshot) {
      const newSum = s + nums[i];
      if (newSum <= half && !how.has(newSum)) {
        how.set(newSum, i);
      }
    }
  }

  let best = 0;
  for (const s of how.keys()) {
    best = Math.max(best, s);
  }
  const chosen: boolean[] = new Array<boolean>(nums.length).fill(false);
  let s = best;
  while (s > 0) {
    const i = how.get(s) as number;
    chosen[i] = true;
    s -= nums[i];
  }

  const smaller: number[] = [];
  const larger: number[] = [];
  for (let i = 0; i < nums.length; i++) {
    (chosen[i] ? smaller : larger).push(nums[i]);
  }
  return { smaller, larger, difference: total - 2 * best };
}

/** Independent oracle: try every subset. */
function minSubsetDifferenceBruteForce(nums: readonly number[]): number {
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  let best = Number.MAX_SAFE_INTEGER;
  for (let mask = 0; mask < (1 << nums.length); mask++) {
    let sum = 0;
    for (let k = 0; k < nums.length; k++) {
      if (((mask >> k) & 1) === 1) {
        sum += nums[k];
      }
    }
    best = Math.min(best, Math.abs(total - 2 * sum));
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** List.toString() / Arrays.toString() style: [1, 2]. */
function fmt(list: readonly number[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sum(list: readonly number[]): number {
  let total = 0;
  for (const x of list) {
    total += x;
  }
  return total;
}

function isPartition(nums: readonly number[], a: readonly number[], b: readonly number[]): boolean {
  const merged = [...a, ...b].sort((x, y) => x - y);
  const expected = [...nums].sort((x, y) => x - y);
  return sameList(merged, expected);
}

function show(r: Split): string {
  return `${fmt(r.smaller)}, ${fmt(r.larger)}, ${r.difference}`;
}

function main(): void {
  let nums: number[] = [5, 10, 15, 20, 25];
  let r = minSubsetDifference(nums);
  const sa = sum(r.smaller);
  const sb = sum(r.larger);
  let ok = r.difference === 5 && isPartition(nums, r.smaller, r.larger)
    && Math.min(sa, sb) === 35 && Math.max(sa, sb) === 40 && sb - sa === r.difference;
  check(1, ok, `prompt example: sums 35 and 40, difference 5 | Got: ${show(r)}`);

  r = minSubsetDifference([]);
  check(2, r.smaller.length === 0 && r.larger.length === 0 && r.difference === 0, `empty array | Got: ${show(r)}`);

  r = minSubsetDifference([7]);
  check(3, r.smaller.length === 0 && sameList(r.larger, [7]) && r.difference === 7, `single element | Got: ${show(r)}`);

  r = minSubsetDifference([4, 4]);
  check(4, r.difference === 0 && sameList(r.smaller, [4]) && sameList(r.larger, [4]),
    `perfect split | Got: ${show(r)}`);

  nums = [1, 2, 3, 9];
  r = minSubsetDifference(nums);
  ok = r.difference === 3 && isPartition(nums, r.smaller, r.larger) && sameList(r.larger, [9]);
  check(5, ok, `one huge element dominates | Got: ${show(r)}`);

  nums = [3, 1, 4, 2, 2];
  r = minSubsetDifference(nums);
  ok = r.difference === 0 && isPartition(nums, r.smaller, r.larger) && sum(r.smaller) === 6 && sum(r.larger) === 6;
  check(6, ok, `duplicates, perfect split to 6 and 6 | Got: ${show(r)}`);

  const invalid: number[][] = [[1, -2], [0, 3]];
  for (let i = 0; i < invalid.length; i++) {
    let raised = false;
    try {
      minSubsetDifference(invalid[i]);
    } catch (e: unknown) {
      raised = e instanceof Error;
    }
    check(7 + i, raised, `non-positive element ${fmt(invalid[i])} raises an Error (IllegalArgumentException in Java)`);
  }

  const rng = mulberry32(6);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    const arr: number[] = new Array<number>(nextInt(rng, 10)).fill(0);
    for (let i = 0; i < arr.length; i++) {
      arr[i] = 1 + nextInt(rng, 12);
    }
    const s = minSubsetDifference(arr);
    if (s.difference !== minSubsetDifferenceBruteForce(arr) || !isPartition(arr, s.smaller, s.larger)
      || sum(s.larger) - sum(s.smaller) !== s.difference || s.difference < 0) {
      bad.push(fmt(arr));
    }
  }
  check(9, bad.length === 0, `300 seeded random arrays: optimal difference, valid partition | Bad: [${bad.slice(0, 2).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
