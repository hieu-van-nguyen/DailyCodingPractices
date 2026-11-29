/*
 * This problem was asked by Amazon.
 *
 * Consider the following scenario: there are N mice and N holes placed at
 * integer points along a line. Given this, find a method that maps mice to
 * holes such that the largest number of steps any mouse takes is minimized.
 *
 * Each move consists of moving one mouse one unit to the left or right, and
 * only one mouse can fit inside each hole.
 *
 * For example, suppose the mice are positioned at [1, 4, 9, 15], and the
 * holes are located at [10, -5, 0, 16]. In this case, the best pairing would
 * require us to send the mouse at 1 to the hole at -5, so our function should
 * return 6
 */

export {};

/**
 * Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
 * Crossing pairs never help: if mouse a < b were sent to holes y > x (crossed), swapping to a->x and
 * b->y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
 * crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
 *
 * The arrays must have equal lengths (`Error` otherwise). With no mice the answer
 * is 0. The inputs are not modified. Positions are 32-bit ints, so every distance is far below 2^53 and a
 * `number` is exact (Java returned a `long`).
 *
 * Time Complexity: O(N log N)
 * Space Complexity: O(N) for the sorted copies
 */
function minLargestMove(mice: readonly number[], holes: readonly number[]): number {
  const [sortedMice, sortedHoles] = sortedPairs(mice, holes);
  let largest = 0;
  for (let i = 0; i < mice.length; i++) {
    largest = Math.max(largest, Math.abs(sortedMice[i] - sortedHoles[i]));
  }
  return largest;
}

function sortedPairs(mice: readonly number[], holes: readonly number[]): [number[], number[]] {
  if (mice.length !== holes.length) {
    throw new Error("there must be as many holes as mice");
  }
  const sortedMice = mice.slice().sort((a, b) => a - b);
  const sortedHoles = holes.slice().sort((a, b) => a - b);
  return [sortedMice, sortedHoles];
}

/**
 * The optimal pairing itself: an array of `[mouse position, hole position]` pairs, ordered left to
 * right.
 */
function assignHoles(mice: readonly number[], holes: readonly number[]): number[][] {
  const [sortedMice, sortedHoles] = sortedPairs(mice, holes);
  const pairs: number[][] = [];
  for (let i = 0; i < mice.length; i++) {
    pairs.push([sortedMice[i], sortedHoles[i]]);
  }
  return pairs;
}

/** Independent oracle: try every one-to-one assignment of mice to holes. */
function minLargestMoveByPermutations(mice: readonly number[], holes: readonly number[]): number {
  if (mice.length !== holes.length) {
    throw new Error("there must be as many holes as mice");
  }
  if (mice.length === 0) {
    return 0;
  }
  return tryAssignments(mice, holes, new Array<boolean>(holes.length).fill(false), 0, 0);
}

function tryAssignments(
  mice: readonly number[],
  holes: readonly number[],
  taken: boolean[],
  mouse: number,
  largestSoFar: number,
): number {
  if (mouse === mice.length) {
    return largestSoFar;
  }
  let best = Infinity;
  for (let h = 0; h < holes.length; h++) {
    if (taken[h]) {
      continue;
    }
    taken[h] = true;
    const distance = Math.abs(mice[mouse] - holes[h]);
    best = Math.min(best, tryAssignments(mice, holes, taken, mouse + 1, Math.max(largestSoFar, distance)));
    taken[h] = false;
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

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function fmtDeep(arr: readonly (readonly unknown[])[]): string {
  return `[${arr.map(fmt).join(", ")}]`;
}

function sameArray(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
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
  const result = minLargestMove([1, 4, 9, 15], [10, -5, 0, 16]);
  check(1, result === 6, `prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: ${result}`);

  const pairs = assignHoles([1, 4, 9, 15], [10, -5, 0, 16]);
  const expectedPairs = [[1, -5], [4, 0], [9, 10], [15, 16]];
  check(2, pairs.length === expectedPairs.length && pairs.every((p, i) => sameArray(p, expectedPairs[i])),
    `the pairing is sorted against sorted | Got: ${fmtDeep(pairs)}`);

  const layouts: number[][][] = [
    [[], []],
    [[5], [5]],
    [[5], [-3]],
    [[1, 2], [2, 1]],
    [[0, 10], [4, 6]],
    [[-3, -1, 7], [8, -2, 0]],
    [[3, 3, 3], [1, 5, 3]],
  ];
  const expected: number[] = [0, 0, 8, 0, 4, 1, 2];
  let testNumber = 2;
  for (let i = 0; i < layouts.length; i++) {
    testNumber++;
    const mice = layouts[i][0];
    const holes = layouts[i][1];
    const got = minLargestMove(mice, holes);
    const oracle = minLargestMoveByPermutations(mice, holes);
    check(testNumber, got === expected[i] && expected[i] === oracle,
      `mice=${fmt(mice)}, holes=${fmt(holes)} | Expected: ${expected[i]}, Got: ${got}, all assignments: ${oracle}`);
  }

  testNumber++;
  try {
    minLargestMove([1, 2], [1]);
    check(testNumber, false, "different counts | Expected: Error");
  } catch (e: unknown) {
    check(testNumber, e instanceof Error, "different numbers of mice and holes raise an Error");
  }

  testNumber++;
  const mice = [9, 1, 15, 4];
  const holes = [10, -5, 0, 16];
  minLargestMove(mice, holes);
  check(testNumber, sameArray(mice, [9, 1, 15, 4]) && sameArray(holes, [10, -5, 0, 16]),
    "the inputs are not reordered");

  testNumber++;
  const rng = mulberry32(135);
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const n = nextInt(rng, 8);
    const randomMice: number[] = [];
    const randomHoles: number[] = [];
    for (let i = 0; i < n; i++) {
      randomMice.push(nextInt(rng, 41) - 20);
    }
    for (let i = 0; i < n; i++) {
      randomHoles.push(nextInt(rng, 41) - 20);
    }
    if (minLargestMove(randomMice, randomHoles) !== minLargestMoveByPermutations(randomMice, randomHoles)) {
      bad.push(`${fmt(randomMice)} / ${fmt(randomHoles)}`);
    }
  }
  check(testNumber, bad.length === 0,
    `1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: ${fmt(bad.slice(0, 1))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
