/*
 * This problem was asked by Bloomberg.
 *
 * Determine whether there exists a one-to-one character mapping from one
 * string s1 to another s2.
 *
 * For example, given s1 = abc and s2 = bcd, return true since we can map a
 * to b, b to c, and c to d.
 *
 * Given s1 = foo and s2 = bar, return false since the o cannot map to two
 * characters
 */

export {};

function codePointsOf(s: string): number[] {
  return Array.from(s, (ch) => ch.codePointAt(0) as number);
}

/**
 * Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
 * (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
 * (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
 * fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
 * position. Characters are Unicode code points.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), k = distinct characters
 */
function hasOneToOneMapping(s1: string, s2: string): boolean {
  const a = codePointsOf(s1);
  const b = codePointsOf(s2);
  if (a.length !== b.length) {
    return false;
  }

  const forward = new Map<number, number>();
  const backward = new Map<number, number>();
  for (let i = 0; i < a.length; i++) {
    const mapped = forward.get(a[i]);
    if (mapped === undefined) {
      forward.set(a[i], b[i]);
    } else if (mapped !== b[i]) {
      return false;
    }
    const source = backward.get(b[i]);
    if (source === undefined) {
      backward.set(b[i], a[i]);
    } else if (source !== a[i]) {
      return false;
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

/** Independent oracle: both strings follow the same first-occurrence pattern. */
function pattern(s: string): string {
  const firstSeen = new Map<number, number>();
  let out = "";
  for (const cp of codePointsOf(s)) {
    if (!firstSeen.has(cp)) {
      firstSeen.set(cp, firstSeen.size);
    }
    out += `${firstSeen.get(cp)},`;
  }
  return out;
}

/** Seeded PRNG returning values in [0, 1). */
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

function main(): void {
  const testCases: [string, string, boolean][] = [
    ["abc", "bcd", true],
    ["foo", "bar", false], // 'o' would map to both 'a' and 'r'
    ["egg", "add", true],
    ["ab", "cc", false], // two characters can't map to one
    ["aa", "bb", true],
    ["", "", true],
    ["abc", "ab", false], // lengths differ
    ["a", "a", true], // identity mapping
    ["paper", "title", true],
    ["badc", "baba", false],
    ["ab", "ba", true], // a swap is still one-to-one
  ];

  let number = 0;
  for (const [s1, s2, expected] of testCases) {
    number++;
    const result = hasOneToOneMapping(s1, s2);
    check(number, result === expected, `s1="${s1}", s2="${s2}" | Expected: ${expected}, Got: ${result}`);
  }

  // Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
  // the first-occurrence-pattern oracle.
  number++;
  const smileA = "\u{1F600}";
  const smileB = "\u{1F601}";
  check(
    number,
    hasOneToOneMapping(smileA + smileB, "ab") &&
      !hasOneToOneMapping(smileA + smileB, "aa") &&
      !hasOneToOneMapping(smileA + smileA, "ab") &&
      !hasOneToOneMapping(smileA, "ab"),
    "emoji count as single characters (they share a high surrogate)",
  );

  number++;
  const rng = mulberry32(58);
  let bad = 0;
  let trues = 0;
  for (let round = 0; round < 3000; round++) {
    const length = nextInt(rng, 7);
    let x = "";
    let y = "";
    for (let i = 0; i < length; i++) {
      x += String.fromCharCode(97 + nextInt(rng, 3));
      y += String.fromCharCode(112 + nextInt(rng, 3));
    }
    const oracle = pattern(x) === pattern(y);
    trues += oracle ? 1 : 0;
    if (hasOneToOneMapping(x, y) !== oracle) {
      bad++;
    }
  }
  check(
    number,
    bad === 0 && trues > 100,
    `3000 seeded random string pairs agree with the first-occurrence-pattern oracle (${trues} isomorphic) | Mismatches: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
