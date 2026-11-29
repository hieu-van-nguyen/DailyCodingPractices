/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers in which two elements appear exactly once and
 * all other elements appear exactly twice, find the two elements that
 * appear only once.
 *
 * For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
 * The order does not matter.
 *
 * Follow-up: Can you do this in linear time and constant space?
 */

export {};

/**
 * Finds the two elements that appear only once (every other element appears exactly twice).
 *
 * Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
 * and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
 * a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
 * with the bit set and those without. a and b land in different groups, and every duplicate pair stays
 * together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
 * group.
 *
 * Returns the two numbers as a 2-element array sorted ascending (the order is arbitrary in the prompt;
 * sorting makes the result deterministic). Works for any 32-bit int values, negatives included. If the input
 * does not follow the rule the result is unspecified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findTwoSingles(nums: number[]): number[] {
  let xorAll = 0;
  for (const num of nums) {
    xorAll ^= num;
  }

  const lowestBit = xorAll & -xorAll;

  let a = 0;
  let b = 0;
  for (const num of nums) {
    if ((num & lowestBit) !== 0) {
      a ^= num;
    } else {
      b ^= num;
    }
  }
  return [Math.min(a, b), Math.max(a, b)];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

// Seeded PRNG (the stream differs from Java's Random).
function mulberry32(seed: number): () => number {
  let a = seed | 0;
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

function nextInt32(rng: () => number): number {
  return Math.floor(rng() * 4294967296) | 0;
}

function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
}

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(a: number[]): string {
  return `[${a.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [2, 4, 6, 8, 10, 2, 6, 10],
    [1, 2],
    [0, 1], // one single is 0
    [5, 5, 3, 9, 3, 7],
    [-1, 2, -1, 3], // negative duplicates
    [-4, 6, 6, 8], // negative single
    [1, 1, 2, 2, 3, 4, 3, 5],
  ];
  const expected: number[][] = [[4, 8], [1, 2], [0, 1], [7, 9], [2, 3], [-4, 8], [4, 5]];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = findTwoSingles(inputs[i]);
    check(number, arraysEqual(result, expected[i]), `nums=${fmt(inputs[i])} | Expected: ${fmt(expected[i])}, Got: ${fmt(result)}`);
  }

  number++;
  check(
    number,
    arraysEqual(findTwoSingles([INT_MIN, 7, 7, INT_MAX]), [INT_MIN, INT_MAX]) &&
      arraysEqual(findTwoSingles([-5, INT_MIN, -5, 3]), [INT_MIN, 3]),
    "Integer.MIN_VALUE and MAX_VALUE as singles (lowest set bit may be the sign bit)",
  );

  number++;
  const rng = mulberry32(34);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const used = new Set<number>();
    const list: number[] = [];
    const singles: number[] = [];
    while (singles.length < 2) {
      const v = nextInt(rng, 3) === 0 ? nextInt(rng, 21) - 10 : nextInt32(rng);
      if (!used.has(v)) {
        used.add(v);
        singles.push(v);
        list.push(v);
      }
    }
    const pairs = nextInt(rng, 10);
    for (let p = 0; p < pairs; p++) {
      const v = nextInt(rng, 3) === 0 ? nextInt(rng, 21) - 10 : nextInt32(rng);
      if (!used.has(v)) {
        used.add(v);
        list.push(v);
        list.push(v);
      }
    }
    shuffle(list, rng);
    singles.sort((x, y) => x - y);
    if (!arraysEqual(findTwoSingles(list), singles)) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random shuffled arrays match the planted singles | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
