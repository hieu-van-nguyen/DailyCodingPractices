/*
 * This problem was asked by Google.
 *
 * Given a string of words delimited by spaces, reverse the words in
 * string. For example, given "hello world here", return "here world hello"
 *
 * Follow-up: given a mutable string representation, can you perform this
 * operation in-place?
 */

export {};

/**
 * Split on single spaces and join the pieces back in reverse order. Splitting on ' ' (rather than any
 * whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function reverseWords(s: string): string {
  const pieces: string[] = s.split(" ");
  return pieces.reverse().join(" ");
}

function reverseRange(chars: string[], lo: number, hi: number): void {
  while (lo < hi) {
    const tmp = chars[lo];
    chars[lo] = chars[hi];
    chars[hi] = tmp;
    lo++;
    hi--;
  }
}

/**
 * Follow-up, for a mutable array of characters (an array of one-character strings): reverse the entire
 * buffer (which reverses word order but also spells every word backwards), then reverse each word on its
 * own to fix its spelling. Only swaps -- no extra buffer.
 *
 * Mutates `chars` and returns it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function reverseWordsInPlace(chars: string[]): string[] {
  const n = chars.length;
  reverseRange(chars, 0, n - 1);

  let i = 0;
  while (i < n) {
    if (chars[i] === " ") {
      i++;
      continue;
    }
    let j = i;
    while (j < n && chars[j] !== " ") {
      j++;
    }
    reverseRange(chars, i, j - 1);
    i = j;
  }
  return chars;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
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

function main(): void {
  const testCases: string[][] = [
    ["hello world here", "here world hello"],
    ["single", "single"],
    ["", ""],
    ["a b", "b a"],
    ["a  b", "b  a"], // repeated space preserved in mirrored place
  ];

  let testNumber = 0;
  for (const testCase of testCases) {
    testNumber++;
    const result = reverseWords(testCase[0]);
    check(testNumber, result === testCase[1], `reverseWords("${testCase[0]}") | Expected: "${testCase[1]}", Got: "${result}"`);
  }

  for (const testCase of testCases) {
    testNumber++;
    const chars = testCase[0].split("");
    const result = reverseWordsInPlace(chars);
    check(
      testNumber,
      result === chars && chars.join("") === testCase[1],
      `in place "${testCase[0]}" | Expected: "${testCase[1]}", Got: "${chars.join("")}", same object: ${result === chars}`,
    );
  }

  // Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
  testNumber++;
  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const chars: string[] = new Array<string>(nextInt(rng, 12));
    for (let i = 0; i < chars.length; i++) {
      chars[i] = "ab ".charAt(nextInt(rng, 3));
    }
    const s = chars.join("");
    const copy = chars.slice();
    if (reverseWordsInPlace(copy).join("") !== reverseWords(s)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `2000 seeded random strings: in-place version matches reverseWords | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
