/*
 * Find an efficient algorithm to find the smallest distance (measured in
 * number of words) between any two given words in a string.
 *
 * For example, given words "hello", and "world" and a text content of
 * "dog cat hello cat dog dog hello cat world", return 1 because there's
 * only one word "cat" in between the two words.
 */

export {};

/**
 * Single pass, remembering only the most recent position of each target word. Whenever one of them appears,
 * compare it with the last position of the *other* word: that's the closest earlier occurrence of the other
 * word, so checking at every occurrence covers every candidate pair. Distance is the number of words strictly
 * between the two, i.e. |position difference| - 1.
 *
 * If word1 and word2 are the same word, the answer is the smallest gap between two different occurrences of
 * it. Returns null if either word is absent (or a repeated word occurs only once). Matching is exact and
 * case-sensitive on whitespace-separated words.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) beyond the split words
 */
function minWordDistance(text: string, word1: string, word2: string): number | null {
  const words = splitWords(text);
  let last1: number | null = null;
  let last2: number | null = null;
  let best: number | null = null;
  const same = word1 === word2;

  for (let position = 0; position < words.length; position++) {
    const word = words[position];
    if (same) {
      if (word === word1) {
        if (last1 !== null) {
          best = smaller(best, position - last1 - 1);
        }
        last1 = position;
      }
      continue;
    }

    if (word === word1) {
      last1 = position;
      if (last2 !== null) {
        best = smaller(best, position - last2 - 1);
      }
    } else if (word === word2) {
      last2 = position;
      if (last1 !== null) {
        best = smaller(best, position - last1 - 1);
      }
    }
  }
  return best;
}

function smaller(best: number | null, gap: number): number {
  return best === null ? gap : Math.min(best, gap);
}

/** Java's Character.isWhitespace(c) || Character.isSpaceChar(c): Zs/Zl/Zp plus the ASCII control separators. */
const SPACE_CHAR = /^[\p{Zs}\p{Zl}\p{Zp}\t\n\u000B\f\r\u001C-\u001F]$/u;

/** Splits on runs of whitespace (like Python's str.split()); no empty words are produced. */
function splitWords(text: string): string[] {
  const words: string[] = [];
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const space = SPACE_CHAR.test(text.charAt(i));
    if (space) {
      if (start >= 0) {
        words.push(text.substring(start, i));
        start = -1;
      }
    } else if (start < 0) {
      start = i;
    }
  }
  if (start >= 0) {
    words.push(text.substring(start));
  }
  return words;
}

/** Independent oracle: every pair of distinct positions holding the two words. */
function minWordDistanceBruteForce(text: string, word1: string, word2: string): number | null {
  const words = splitWords(text);
  let best: number | null = null;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const pair = (words[i] === word1 && words[j] === word2)
        || (words[i] === word2 && words[j] === word1);
      if (pair) {
        best = smaller(best, j - i - 1);
      }
    }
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

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function main(): void {
  const text = "dog cat hello cat dog dog hello cat world";
  const cases: [string, string, string, number | null][] = [
    [text, "hello", "world", 1],
    [text, "world", "hello", 1],          // argument order doesn't matter
    ["a b", "a", "b", 0],                 // adjacent words
    ["a x y z b", "a", "b", 3],
    ["a x b y a", "a", "b", 1],           // both 'a's are one word away from 'b'
    ["a b x x x a", "a", "b", 0],
    [text, "hello", "missing", null],
    [text, "missing", "hello", null],
    ["", "a", "b", null],
    ["a x a", "a", "a", 1],               // same word: gap between its two occurrences
    ["a a", "a", "a", 0],
    ["a x y", "a", "a", null],            // one occurrence can't pair with itself
    ["hello world", "hell", "world", null],   // substring is not a word match
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const [txt, w1, w2, expected] = c;
    const result = minWordDistance(txt, w1, w2);
    check(number, result === expected, `text="${txt}", "${w1}" vs "${w2}" | Expected: ${expected}, Got: ${result}`);
  }

  // Extra (Java): random texts over a tiny vocabulary against the all-pairs oracle; irregular whitespace.
  number++;
  const rng = mulberry32(23);
  const vocabulary = ["a", "b", "c", "d"];
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    let sb = "";
    const length = nextInt(rng, 12);
    for (let i = 0; i < length; i++) {
      sb += vocabulary[nextInt(rng, vocabulary.length)] + (i % 3 === 0 ? " \t " : " ");
    }
    const w1 = vocabulary[nextInt(rng, vocabulary.length)];
    const w2 = vocabulary[nextInt(rng, vocabulary.length)];
    if (minWordDistance(sb, w1, w2) !== minWordDistanceBruteForce(sb, w1, w2)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random texts match the all-pairs oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
