/*
 * This problem was asked by Uber.
 *
 * One way to unlock an Android phone is through a pattern of swipes across
 * a 1-9 keypad.
 *
 * For a pattern to be valid, it must satisfy the following:
 *
 * All of its keys must be distinct.
 * It must not connect two keys by jumping over a third key, unless that key
 * has already been used.
 * For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.
 *
 * Find the total number of valid unlock patterns of length N, where
 * 1 <= N <= 9
 */

export {};

// The keypad is
//     1 2 3
//     4 5 6
//     7 8 9
// SKIP[a][b] is the key lying exactly between a and b, or 0 if there is none.
const SKIP: number[][] = Array.from({ length: 10 }, () => new Array<number>(10).fill(0));

{
  const triples: number[][] = [
    [1, 3, 2],
    [4, 6, 5],
    [7, 9, 8],
    [1, 7, 4],
    [2, 8, 5],
    [3, 9, 6],
    [1, 9, 5],
    [3, 7, 5],
  ];
  for (const t of triples) {
    SKIP[t[0]!]![t[1]!] = t[2]!;
    SKIP[t[1]!]![t[0]!] = t[2]!;
  }
}

/**
 * Depth-first search over the keys. From the current key, move to any unused key; if the straight line to it
 * passes over another key (the SKIP table), that key must already have been used. The keypad's symmetry is
 * exploited: every corner (1, 3, 7, 9) has the same count, every edge key (2, 4, 6, 8) has the same count, so
 * only keys 1, 2 and 5 are searched and the results weighted by 4, 4 and 1.
 *
 * Throws an Error unless 1 <= n <= 9. Counts stay below 2^53 (at most 389497 in total), so plain
 * numbers are used in place of Java's long.
 *
 * Time Complexity: O(9!) at worst, a few hundred thousand nodes
 * Space Complexity: O(n) recursion
 */
function countPatterns(n: number): number {
  if (n < 1 || n > 9) {
    throw new Error("n must be between 1 and 9");
  }
  return 4 * extend(1, 1, 1 << 1, n) + 4 * extend(2, 1, 1 << 2, n) + extend(5, 1, 1 << 5, n);
}

function extend(key: number, length: number, used: number, n: number): number {
  if (length === n) {
    return 1;
  }
  let total = 0;
  for (let next = 1; next < 10; next++) {
    if (((used >> next) & 1) !== 0) {
      continue;
    }
    const middle = SKIP[key]![next]!;
    if (middle !== 0 && ((used >> middle) & 1) === 0) {
      continue;
    }
    total += extend(next, length + 1, used | (1 << next), n);
  }
  return total;
}

/**
 * Independent oracle: the same count with no lookup table. A move from key a to key b passes over a third key
 * exactly when the keys' grid coordinates have even sums in both directions (and a != b), and the key jumped
 * over is the midpoint of the two.
 */
function countPatternsByGeometry(n: number): number {
  let total = 0;
  for (let start = 1; start < 10; start++) {
    const path: number[] = new Array<number>(10).fill(0);
    path[0] = start;
    total += extendByGeometry(path, 1, n);
  }
  return total;
}

/** Key jumped over by a move from a to b, or 0 when the move jumps over nothing. */
function jumpedKey(a: number, b: number): number {
  const r1 = Math.trunc((a - 1) / 3);
  const c1 = (a - 1) % 3;
  const r2 = Math.trunc((b - 1) / 3);
  const c2 = (b - 1) % 3;
  if ((r1 + r2) % 2 === 0 && (c1 + c2) % 2 === 0) {
    return Math.trunc((r1 + r2) / 2) * 3 + Math.trunc((c1 + c2) / 2) + 1;
  }
  return 0;
}

function contains(path: number[], length: number, key: number): boolean {
  for (let i = 0; i < length; i++) {
    if (path[i] === key) {
      return true;
    }
  }
  return false;
}

function extendByGeometry(path: number[], length: number, n: number): number {
  if (length === n) {
    return 1;
  }
  let total = 0;
  for (let next = 1; next < 10; next++) {
    if (contains(path, length, next)) {
      continue;
    }
    const middle = jumpedKey(path[length - 1]!, next);
    if (middle !== 0 && !contains(path, length, middle)) {
      continue;
    }
    path[length] = next;
    total += extendByGeometry(path, length + 1, n);
  }
  return total;
}

/** Checks a whole pattern move by move with the SKIP table: keys distinct, no unused key jumped over. */
function isValidPattern(...path: number[]): boolean {
  const used: boolean[] = new Array<boolean>(10).fill(false);
  let previous = 0;
  for (const key of path) {
    const middle = SKIP[previous]![key]!;
    if (used[key] || (middle !== 0 && !used[middle])) {
      return false;
    }
    used[key] = true;
    previous = key;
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

function main(): void {
  const expected: number[] = [9, 56, 320, 1624, 7152, 26016, 72912, 140704, 140704];

  let testNumber = 0;
  for (let n = 1; n <= 9; n++) {
    testNumber++;
    const count = expected[n - 1]!;
    const oracle = countPatternsByGeometry(n);
    const result = countPatterns(n);
    check(
      testNumber,
      result === count && count === oracle,
      `length ${n} | Expected: ${count}, Got: ${result}, geometry oracle: ${oracle}`,
    );
  }

  testNumber++;
  let total = 0;
  for (let n = 1; n <= 9; n++) {
    total += countPatterns(n);
  }
  check(testNumber, total === 389497, `all lengths together | Expected: 389497, Got: ${total}`);

  testNumber++;
  // The prompt's two examples, checked move by move with the table.
  check(
    testNumber,
    isValidPattern(4, 2, 1, 7) && !isValidPattern(2, 1, 7),
    "the prompt's 4-2-1-7 is valid and 2-1-7 is not",
  );

  for (const bad of [0, 10]) {
    testNumber++;
    try {
      countPatterns(bad);
      check(testNumber, false, `n=${bad} | Expected: Error`);
    } catch (e: unknown) {
      check(testNumber, e instanceof Error, `n=${bad} raises an Error`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
