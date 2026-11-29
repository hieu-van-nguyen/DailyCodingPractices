/*
 * This problem was asked by Amazon.
 *
 * Given an array and a number k that's smaller than the length of the
 * array, rotate the array to the right k elements in-place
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

function floorMod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** Java-style Arrays.toString / List.toString. */
function fmt(values: readonly unknown[]): string {
  return `[${values.join(", ")}]`;
}

function sameArray<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/**
 * Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
 * remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
 *
 * The same array object is modified and returned. Though the prompt promises k < n, k is reduced
 * modulo n (floor modulo, so a negative k rotates left); an empty array is returned unchanged.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function rotateRight(nums: number[], k: number): number[] {
  const n = nums.length;
  if (n === 0) {
    return nums;
  }
  const shift = floorMod(k, n);

  reverse(nums, 0, n - 1);
  reverse(nums, 0, shift - 1);
  reverse(nums, shift, n - 1);
  return nums;
}

/**
 * Same three-reversal rotation for a generic mutable list (the Python version accepts any list, e.g. of
 * strings). The same list object is modified and returned.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function rotateRightList<T>(nums: T[], k: number): T[] {
  const n = nums.length;
  if (n === 0) {
    return nums;
  }
  const shift = floorMod(k, n);

  reverse(nums, 0, n - 1);
  reverse(nums, 0, shift - 1);
  reverse(nums, shift, n - 1);
  return nums;
}

function reverse<T>(nums: T[], left: number, right: number): void {
  let l = left;
  let r = right;
  while (l < r) {
    const tmp = nums[l] as T;
    nums[l] = nums[r] as T;
    nums[r] = tmp;
    l++;
    r--;
  }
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
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5], // a full turn
    [1, 2, 3, 4, 5], // wraps past the length
    [1, 2, 3, 4, 5], // negative rotates left
    [1],
    [],
  ];
  const ks = [2, 1, 0, 4, 5, 7, -1, 3, 2];
  const expecteds: number[][] = [
    [4, 5, 1, 2, 3],
    [6, 1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5],
    [2, 3, 4, 5, 1],
    [1, 2, 3, 4, 5],
    [4, 5, 1, 2, 3],
    [2, 3, 4, 5, 1],
    [1],
    [],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const nums = inputs[i] as number[];
    const expected = expecteds[i] as number[];
    const result = rotateRight(nums, ks[i] as number);
    const ok = sameArray(result, expected) && result === nums;
    check(number, ok, `k=${ks[i]}, expected ${fmt(expected)} in place | Got: ${fmt(result)}`);
  }

  // The Python test rotates a list of strings; the generic list version covers the same case.
  number++;
  const letters = ["a", "b", "c"];
  const rotated = rotateRightList(letters, 1);
  check(number, sameArray(rotated, ["c", "a", "b"]) && rotated === letters,
    `k=1, expected [c, a, b] in place (list of strings) | Got: ${fmt(rotated)}`);

  number++;
  const rng = mulberry32(23);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const len = 1 + nextInt(rng, 10);
    const nums: number[] = [];
    for (let i = 0; i < len; i++) {
      nums.push(nextInt(rng, 10));
    }
    const n = nums.length;
    const k = nextInt(rng, n);
    const expected = [...nums.slice(n - k), ...nums.slice(0, n - k)]; // slicing oracle: nums[n-k:] + nums[:n-k]
    const working = nums.slice();
    if (!sameArray(rotateRight(working, k), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `300 seeded random arrays match the slicing oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
