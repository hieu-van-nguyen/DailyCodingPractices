/*
 * This problem was asked by Google.
 *
 * Given a word W and a string S, find all starting indices in S which are
 * anagrams of W.
 *
 * For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
 */

export {};

/**
 * Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
 * incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
 * window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
 * real entries. Characters are UTF-16 chars.
 *
 * An empty W has no meaningful anagram positions, so it returns an empty list.
 *
 * Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
 * compares two small count tables)
 * Space Complexity: O(k)
 */
function findAnagramIndices(w: string, s: string): number[] {
  const size = w.length;
  const indices: number[] = [];
  if (size === 0 || size > s.length) {
    return indices;
  }

  const need = new Map<string, number>();
  for (let i = 0; i < size; i++) {
    const ch = w.charAt(i);
    need.set(ch, (need.get(ch) ?? 0) + 1);
  }
  const window = new Map<string, number>();
  for (let i = 0; i < size; i++) {
    const ch = s.charAt(i);
    window.set(ch, (window.get(ch) ?? 0) + 1);
  }

  for (let start = 0; start <= s.length - size; start++) {
    if (start > 0) {
      const leaving = s.charAt(start - 1);
      const remaining = (window.get(leaving) ?? 0) - 1;
      if (remaining === 0) {
        window.delete(leaving);
      } else {
        window.set(leaving, remaining);
      }
      const entering = s.charAt(start + size - 1);
      window.set(entering, (window.get(entering) ?? 0) + 1);
    }
    if (mapsEqual(window, need)) {
      indices.push(start);
    }
  }
  return indices;
}

function mapsEqual(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    if (b.get(key) !== value) {
      return false;
    }
  }
  return true;
}

/** Independent oracle: sort every window and compare it with the sorted word. */
function findAnagramIndicesBySorting(w: string, s: string): number[] {
  const indices: number[] = [];
  const size = w.length;
  if (size === 0 || size > s.length) {
    return indices;
  }
  const sortedW = w.split("").sort().join("");
  for (let start = 0; start + size <= s.length; start++) {
    const window = s.substring(start, start + size).split("").sort().join("");
    if (window === sortedW) {
      indices.push(start);
    }
  }
  return indices;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [1, 2]. */
function fmt(values: readonly number[]): string {
  return `[${values.join(", ")}]`;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

function main(): void {
  const ws = ["ab", "aa", "abc", "", "a", "abc", "ab"];
  const ss = ["abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"];
  const expecteds: number[][] = [
    [0, 3, 4],
    [0, 1, 2], // overlapping matches
    [], // W longer than S
    [],
    [],
    [0, 6],
    [0, 1, 2],
  ];

  let number = 0;
  for (let i = 0; i < ws.length; i++) {
    number++;
    const result = findAnagramIndices(ws[i], ss[i]);
    check(number, arraysEqual(result, expecteds[i]), `W="${ws[i]}", S="${ss[i]}" | Expected: `
      + `${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Extra (Java): seeded random strings match the sort-every-window oracle.
  number++;
  const rng = mulberry32(33);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    let w = "";
    let s = "";
    const wl = nextInt(rng, 5);
    const sl = nextInt(rng, 16);
    for (let i = 0; i < wl; i++) {
      w += String.fromCharCode(97 + nextInt(rng, 3));
    }
    for (let i = 0; i < sl; i++) {
      s += String.fromCharCode(97 + nextInt(rng, 3));
    }
    if (!arraysEqual(findAnagramIndices(w, s), findAnagramIndicesBySorting(w, s))) {
      bad++;
    }
  }
  check(number, bad === 0, "1000 seeded random strings match sorting every window | Bad: " + bad);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
