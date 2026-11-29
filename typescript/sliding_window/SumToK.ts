/*
 * This problem was asked by Lyft.
 *
 * Given a list of integers and a number K, return which contiguous elements of
 * the list sum to K.
 *
 * For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
 * [2, 3, 4], since 2 + 3 + 4 = 9
 */

export {};

/**
 * Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
 * k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
 * earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
 * up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
 * negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
 *
 * Returns the slice (a new array) that ends earliest, and among slices ending at the same place the
 * longest one; null if no non-empty contiguous run sums to k. Java used a long for prefix sums; here
 * plain numbers are exact because every sum stays far below 2^53 for the sizes used.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function findContiguousSum(arr: readonly number[], k: number): number[] | null {
  const firstSeen = new Map<number, number>();
  firstSeen.set(0, 0);
  let total = 0;
  for (let end = 1; end <= arr.length; end++) {
    total += arr[end - 1] as number;
    const start = firstSeen.get(total - k);
    if (start !== undefined) {
      return arr.slice(start, end);
    }
    if (!firstSeen.has(total)) {
      firstSeen.set(total, end);
    }
  }
  return null;
}

/** Independent oracle: whether any non-empty slice sums to k. */
function findContiguousSumByBruteForce(arr: readonly number[], k: number): boolean {
  for (let a = 0; a < arr.length; a++) {
    let sum = 0;
    for (let b = a; b < arr.length; b++) {
      sum += arr[b] as number;
      if (sum === k) {
        return true;
      }
    }
  }
  return false;
}

// --- Test Suite ---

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

/** Java Arrays.toString: "null" for null, "[1, 2]" otherwise. */
function fmt(values: readonly number[] | null): string {
  return values === null ? "null" : `[${values.join(", ")}]`;
}

function sameArray(a: readonly number[] | null, b: readonly number[] | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sum(values: readonly number[]): number {
  let total = 0;
  for (const v of values) {
    total += v;
  }
  return total;
}

function main(): void {
  const lists: number[][] = [
    [1, 2, 3, 4, 5], // prompt example
    [10, 2, -2, -20, 10], // negatives: this slice ends before [-20, 10] does
    [1, 4, 20, 3, 10, 5],
    [1, 2, 3],
    [5],
    [],
    [0, 0], // zeros: earliest-ending slice
    [3, -3, 4], // the longest slice ending at the same place
    [-1, -2, -3],
    [1, -1, 1, -1],
  ];
  const ks = [9, -10, 33, 10, 5, 0, 0, 4, -5, 0];
  const expecteds: (number[] | null)[] = [
    [2, 3, 4],
    [10, 2, -2, -20],
    [20, 3, 10],
    null,
    [5],
    null,
    [0],
    [3, -3, 4],
    [-2, -3],
    [1, -1],
  ];
  let number = 0;
  for (let i = 0; i < lists.length; i++) {
    number++;
    const list = lists[i] as number[];
    const k = ks[i] as number;
    const expected = expecteds[i] as number[] | null;
    const result = findContiguousSum(list, k);
    const valid = result === null || (sum(result) === k && result.length > 0);
    check(
      number,
      sameArray(result, expected) && valid,
      `list=${fmt(list)}, K=${k} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  number++;
  const rng = mulberry32(513);
  const bad: string[] = [];
  let found = 0;
  for (let round = 0; round < 3000; round++) {
    const arr: number[] = [];
    const len = nextInt(rng, 13);
    for (let i = 0; i < len; i++) {
      arr.push(nextInt(rng, 13) - 6);
    }
    const k = nextInt(rng, 25) - 12;
    const result = findContiguousSum(arr, k);
    const exists = findContiguousSumByBruteForce(arr, k);
    if (result !== null) {
      found++;
    }
    let contiguous = result === null;
    if (result !== null) {
      for (let a = 0; a + result.length <= arr.length && !contiguous; a++) {
        contiguous = sameArray(arr.slice(a, a + result.length), result);
      }
    }
    if (
      (result !== null) !== exists ||
      (result !== null && (sum(result) !== k || result.length === 0 || !contiguous))
    ) {
      bad.push(`${fmt(arr)} K=${k}`);
    }
  }
  check(
    number,
    bad.length === 0 && found > 300,
    `3000 seeded random lists with negatives (${found} with an answer): found exactly when a slice sums to K, ` +
      `and the slice is real, contiguous and sums to K | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  number++;
  const n = 200_000;
  const ascending: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    ascending[i] = i + 1;
  }
  const result = findContiguousSum(ascending, (n * (n + 1)) / 2); // 2e10 < 2^53, exact as number
  check(number, result !== null && result.length === n, `${n} elements in one pass`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
