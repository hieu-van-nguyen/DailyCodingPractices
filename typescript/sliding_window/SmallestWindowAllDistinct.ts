/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the length of the smallest window that contains every
 * distinct character. Characters may appear more than once in the window.
 *
 * For example, given "jiujitsu", you should return 5, corresponding to the
 * final five letters.
 */

export {};

/** A window's length together with its text (the Python version returns the tuple (length, window)). */
interface Window {
  readonly length: number;
  readonly text: string;
}

function sameWindow(a: Window, b: Window): boolean {
  return a.length === b.length && a.text === b.text;
}

function fmtWindow(w: Window): string {
  return `Window[length=${w.length}, text=${w.text}]`;
}

/**
 * Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
 * window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
 * record its size and then shrink it from the left as far as it still holds all D (dropping a character that
 * occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
 * shrinking). Every character is added once and removed at most once.
 *
 * Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
 * "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
 * Characters are UTF-16 code units.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(D)
 */
function smallestWindow(text: string): Window {
  const all = new Set<string>();
  for (let i = 0; i < text.length; i++) {
    all.add(text.charAt(i));
  }
  const distinct = all.size;
  const counts = new Map<string, number>();
  let held = 0;
  let bestLength = 2147483647;
  let bestStart = 0;
  let left = 0;
  for (let right = 0; right < text.length; right++) {
    const c = text.charAt(right);
    const count = (counts.get(c) ?? 0) + 1;
    counts.set(c, count);
    if (count === 1) {
      held++;
    }
    while (held === distinct) {
      if (right - left + 1 < bestLength) {
        bestLength = right - left + 1;
        bestStart = left;
      }
      const leaving = text.charAt(left);
      const remaining = (counts.get(leaving) ?? 0) - 1;
      counts.set(leaving, remaining);
      if (remaining === 0) {
        held--;
      }
      left++;
    }
  }
  if (text.length === 0) {
    return { length: 0, text: "" };
  }
  return { length: bestLength, text: text.substring(bestStart, bestStart + bestLength) };
}

/**
 * The number the prompt asks for.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(D)
 */
function smallestWindowLength(text: string): number {
  return smallestWindow(text).length;
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const x of a) {
    if (!b.has(x)) {
      return false;
    }
  }
  return true;
}

/**
 * Independent oracle: examine every substring from shortest to longest and take the first that has every
 * distinct character.
 */
function smallestWindowByBruteForce(text: string): Window {
  const distinct = new Set<string>();
  for (let i = 0; i < text.length; i++) {
    distinct.add(text.charAt(i));
  }
  for (let length = 1; length <= text.length; length++) {
    for (let start = 0; start + length <= text.length; start++) {
      const inside = new Set<string>();
      for (let i = start; i < start + length; i++) {
        inside.add(text.charAt(i));
      }
      if (sameSet(inside, distinct)) {
        return { length, text: text.substring(start, start + length) };
      }
    }
  }
  return { length: 0, text: "" };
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

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const result = smallestWindow("jiujitsu");
  const ok =
    sameWindow(result, { length: 5, text: "ujits" }) &&
    new Set(["j", "i", "t", "s", "u"]).size === 5 &&
    "jitsu".length === result.length;
  check(
    1,
    ok,
    "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two " +
      `shortest; the leftmost, 'ujits', is returned | Got: ${fmtWindow(result)}`,
  );

  const texts = ["", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb"];
  const expecteds: Window[] = [
    { length: 0, text: "" },
    { length: 1, text: "a" },
    { length: 1, text: "a" },
    { length: 3, text: "abc" },
    { length: 3, text: "abc" },
    { length: 4, text: "dbca" },
    { length: 9, text: "abbbbbbbc" },
    { length: 2, text: "ab" },
    { length: 3, text: "zyx" },
    { length: 2, text: "ab" },
  ];
  let number = 1;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const text = texts[i] as string;
    const expected = expecteds[i] as Window;
    const got = smallestWindow(text);
    const oracle = smallestWindowByBruteForce(text);
    check(
      number,
      got.length === oracle.length && sameWindow(got, expected),
      `"${text}" | Expected: ${fmtWindow(expected)}, Got: ${fmtWindow(got)}, brute force: ${fmtWindow(oracle)}`,
    );
  }

  number++;
  check(number, smallestWindowLength("jiujitsu") === 5, "the length helper returns just the number");

  number++;
  const rng = mulberry32(132);
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + nextInt(rng, 5);
    let text = "";
    const length = nextInt(rng, 15);
    for (let i = 0; i < length; i++) {
      text += String.fromCharCode(97 + nextInt(rng, alphabet));
    }
    if (!sameWindow(smallestWindow(text), smallestWindowByBruteForce(text))) {
      bad.push(text);
    }
  }
  check(
    number,
    bad.length === 0,
    "1500 seeded random strings match trying every substring (length and leftmost " +
      `window) | Bad: [${bad.slice(0, 3).join(", ")}]`,
  );

  number++;
  const big = "ab".repeat(100_000) + "c" + "ba".repeat(100_000);
  check(number, smallestWindow(big).length === 3, "a 400001-character string is handled in linear time");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
