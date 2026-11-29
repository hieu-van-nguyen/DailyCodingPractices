/*
 * This problem was asked by Google.
 *
 * Given two strings A and B, return whether or not A can be shifted some
 * number of times to get B.
 *
 * For example, if A is abcde and B is cdeab, return true. If A is abc and
 * B is acb, return false.
 */

export {};

/**
 * Every rotation of A appears as a contiguous substring of A + A, and every length-len(A) substring of
 * A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in A + A.
 * Zero shifts counts as "some number of times", so a string is a rotation of itself.
 *
 * Time Complexity: O(n) with a linear-time substring search (String.includes is O(n * m) worst
 * case, typically near-linear)
 * Space Complexity: O(n)
 */
function canShiftTo(a: string, b: string): boolean {
  return a.length === b.length && (a + a).includes(b);
}

/** Independent oracle: try every rotation explicitly. */
function canShiftToByRotating(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  if (a.length === 0) {
    return true;
  }
  for (let shift = 0; shift < a.length; shift++) {
    if (a.substring(shift) + a.substring(0, shift) === b) {
      return true;
    }
  }
  return false;
}

// --- Seeded random (the stream differs from java.util.Random) ---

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

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function randomString(rng: () => number): string {
  const length = nextInt(rng, 7);
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += String.fromCharCode("a".charCodeAt(0) + nextInt(rng, 2));
  }
  return sb;
}

function rotate(s: string, shift: number): string {
  if (s.length === 0) {
    return s;
  }
  shift %= s.length;
  return s.substring(shift) + s.substring(0, shift);
}

function main(): void {
  const pairs: string[][] = [
    ["abcde", "cdeab"],
    ["abc", "acb"], // same letters, not a rotation
    ["", ""],
    ["a", "a"],
    ["abc", "abcd"], // different lengths
    ["abab", "baba"], // periodic string
    ["aab", "aba"],
    ["abcde", "abced"],
  ];
  const expecteds = [true, false, true, true, false, true, true, false];

  let testNumber = 0;
  for (let i = 0; i < pairs.length; i++) {
    testNumber++;
    const result = canShiftTo(pairs[i][0], pairs[i][1]);
    check(
      testNumber,
      result === expecteds[i],
      `A='${pairs[i][0]}', B='${pairs[i][1]}' | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  testNumber++;
  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 3000; round++) {
    const a = randomString(rng);
    const b = rng() < 0.5 ? randomString(rng) : rotate(a, nextInt(rng, a.length + 1));
    if (canShiftTo(a, b) !== canShiftToByRotating(a, b)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `3000 seeded random pairs match trying every rotation | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
