/*
 * This problem was asked by Google.
 *
 * Given a set of distinct positive integers, find the largest subset such
 * that every pair of elements in the subset (i, j) satisfies either
 * i % j = 0 or j % i = 0.
 *
 * For example, given the set [3, 5, 10, 20, 21], you should return
 * [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
 */

export {};

/**
 * Sort ascending. If a < b < c with a | b and b | c then a | c, so divisibility is transitive along a
 * sorted chain, and it is enough to check each new element only against the last one chosen. That makes
 * this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
 * j < i with sorted[i] % sorted[j] == 0, with `parent` links to rebuild the subset.
 *
 * Returns the subset in ascending order; if several subsets are tied for largest, one of them is
 * returned. An empty input gives an empty list. Elements must be distinct positive integers
 * (Error if any element is not positive). The input array is not modified.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
function largestDivisibleSubset(nums: number[]): number[] {
  for (const x of nums) {
    if (x <= 0) {
      throw new Error("all elements must be positive integers");
    }
  }

  const ordered: number[] = [...nums].sort((a, b) => a - b);
  const n = ordered.length;
  if (n === 0) {
    return [];
  }

  const size: number[] = new Array<number>(n).fill(1);
  const parent: number[] = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (ordered[i] % ordered[j] === 0 && size[j] + 1 > size[i]) {
        size[i] = size[j] + 1;
        parent[i] = j;
      }
    }
  }

  let end = 0;
  for (let i = 1; i < n; i++) {
    if (size[i] > size[end]) {
      end = i;
    }
  }
  const subset: number[] = [];
  while (end !== -1) {
    subset.push(ordered[end]);
    end = parent[end];
  }
  subset.reverse();
  return subset;
}

/** Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another. */
function largestDivisibleSubsetSizeBruteForce(nums: number[]): number {
  const n = nums.length;
  let best = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    const chosen: number[] = [];
    for (let i = 0; i < n; i++) {
      if (((mask >> i) & 1) === 1) {
        chosen.push(nums[i]);
      }
    }
    if (pairwiseDivisible(chosen)) {
      best = Math.max(best, chosen.length);
    }
  }
  return best;
}

function pairwiseDivisible(values: number[]): boolean {
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const a = values[i];
      const b = values[j];
      if (a % b !== 0 && b % a !== 0) {
        return false;
      }
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(items: number[]): string {
  return `[${items.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function shuffle<T>(items: T[], rng: () => number): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
}

function valid(subset: number[], nums: number[]): boolean {
  const source = new Set<number>(nums);
  return subset.every((x) => source.has(x)) && new Set<number>(subset).size === subset.length && pairwiseDivisible(subset);
}

function main(): void {
  let result = largestDivisibleSubset([3, 5, 10, 20, 21]);
  check(1, sameList(result, [5, 10, 20]), `prompt example | Expected: [5, 10, 20], Got: ${fmt(result)}`);

  result = largestDivisibleSubset([1, 3, 6, 24]);
  check(2, sameList(result, [1, 3, 6, 24]), `prompt example, every element | Expected: [1, 3, 6, 24], Got: ${fmt(result)}`);

  check(3, largestDivisibleSubset([]).length === 0, "empty input");
  check(4, sameList(largestDivisibleSubset([7]), [7]), "single element");

  result = largestDivisibleSubset([24, 6, 1, 3]);
  check(5, sameList(result, [1, 3, 6, 24]), `unsorted input | Got: ${fmt(result)}`);

  result = largestDivisibleSubset([4, 6, 9, 14]);
  check(6, result.length === 1 && [4, 6, 9, 14].includes(result[0]), `no pair divides: any single element | Got: ${fmt(result)}`);

  result = largestDivisibleSubset([2, 3, 4, 8, 9, 27]);
  check(
    7,
    (sameList(result, [2, 4, 8]) || sameList(result, [3, 9, 27])) && result.length === 3,
    `two tied chains: one of them | Got: ${fmt(result)}`,
  );

  try {
    largestDivisibleSubset([0, 2]);
    check(8, false, "zero | Expected: IllegalArgumentException, Got: no exception");
  } catch (e: unknown) {
    check(8, e instanceof Error, "non-positive element raises IllegalArgumentException");
  }

  const rng = mulberry32(24);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    const pool: number[] = [];
    for (let v = 1; v <= 30; v++) {
      pool.push(v);
    }
    shuffle(pool, rng);
    const nums: number[] = new Array<number>(nextInt(rng, 10)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = pool[i];
    }
    const subset = largestDivisibleSubset(nums);
    if (!valid(subset, nums) || subset.length !== largestDivisibleSubsetSizeBruteForce(nums)) {
      bad.push(`${fmt(nums)} -> ${fmt(subset)}`);
    }
  }
  check(
    9,
    bad.length === 0,
    `300 seeded random sets: valid subset of the maximum size | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  const unchanged: number[] = [24, 6, 1, 3];
  largestDivisibleSubset(unchanged);
  check(10, sameList(unchanged, [24, 6, 1, 3]), "the input array is not modified");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
