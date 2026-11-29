/*
 * This problem was asked by Slack.
 *
 * You are given a string formed by concatenating several words corresponding to
 * the integers zero through nine and then anagramming.
 *
 * For example, the input could be 'niesevehrtfeev', which is an anagram of
 * 'threefiveseven'. Note that there can be multiple instances of each integer.
 *
 * Given this string, return the original integers in sorted order. In the
 * example above, this would be 357
 */

export {};

const WORDS: readonly string[] = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** (digit, a letter that identifies it among the digits not yet removed). */
const DECODE_DIGITS: readonly number[] = [0, 2, 4, 6, 8, 1, 3, 5, 7, 9];
const DECODE_MARKERS: readonly string[] = ["z", "w", "u", "x", "g", // letters unique to one word
  "o", "h", "f", "s", "i"]; // unique once the earlier digits are gone

const CODE_A = "a".charCodeAt(0);

/**
 * Each digit is recognised by a letter that no other remaining word has: z only in zero, w only in two,
 * u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in three
 * (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
 * (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word
 * from the letter counts, and move on. Returns the digits in sorted order as a string
 * ("niesevehrtfeev" -> "357"; the empty string -> "").
 *
 * Throws Error if the string is null/undefined, contains anything but lower-case
 * ASCII letters, or is not an anagram of concatenated digit words (a word's letters cannot be removed, or
 * letters are left over at the end).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function originalDigits(scrambled: string | null | undefined): string {
  if (scrambled === null || scrambled === undefined) {
    throw new Error("expected a string of lower-case letters");
  }
  const letters: number[] = new Array<number>(26).fill(0);
  for (let i = 0; i < scrambled.length; i++) {
    const c = scrambled.charCodeAt(i);
    if (c < 97 || c > 122) {
      throw new Error("expected a string of lower-case letters");
    }
    letters[c - CODE_A]++;
  }
  const copies: number[] = new Array<number>(10).fill(0);
  for (let step = 0; step < DECODE_DIGITS.length; step++) {
    const digit = DECODE_DIGITS[step];
    const times = letters[DECODE_MARKERS[step].charCodeAt(0) - CODE_A];
    copies[digit] = times;
    for (const letter of WORDS[digit]) {
      const idx = letter.charCodeAt(0) - CODE_A;
      letters[idx] -= times;
      if (letters[idx] < 0) {
        throw new Error("not an anagram of digit words");
      }
    }
  }
  for (const count of letters) {
    if (count !== 0) {
      throw new Error("not an anagram of digit words");
    }
  }
  const result: string[] = [];
  for (let digit = 0; digit < 10; digit++) {
    for (let i = 0; i < copies[digit]; i++) {
      result.push(String(digit));
    }
  }
  return result.join("");
}

/**
 * Independent oracle: exhaustive search over how many copies of each word to remove (words tried in
 * increasing digit order), with memoisation on the remaining letter counts. Returns the digit string or
 * `null` when no decomposition exists.
 */
function originalDigitsBySearch(scrambled: string): string | null {
  const keySet = new Set<string>();
  for (const word of WORDS) {
    for (const c of word) {
      keySet.add(c);
    }
  }
  for (let i = 0; i < scrambled.length; i++) {
    keySet.add(scrambled.charAt(i));
  }
  const keys: string[] = [...keySet].sort();
  const start: number[] = new Array<number>(keys.length).fill(0);
  for (let i = 0; i < scrambled.length; i++) {
    start[keys.indexOf(scrambled.charAt(i))]++;
  }
  const wordCounts: number[][] = [];
  for (let d = 0; d < 10; d++) {
    const row: number[] = new Array<number>(keys.length).fill(0);
    for (const c of WORDS[d]) {
      row[keys.indexOf(c)]++;
    }
    wordCounts.push(row);
  }
  return solve(start, 0, wordCounts, new Map<string, string | null>());
}

function solve(
  remaining: number[],
  firstDigit: number,
  wordCounts: number[][],
  memo: Map<string, string | null>,
): string | null {
  let empty = true;
  for (const count of remaining) {
    if (count !== 0) {
      empty = false;
      break;
    }
  }
  if (empty) {
    return "";
  }
  const memoKey = "[" + remaining.join(", ") + "]|" + firstDigit;
  if (memo.has(memoKey)) {
    return memo.get(memoKey) ?? null;
  }
  let answer: string | null = null;
  for (let digit = firstDigit; digit < 10 && answer === null; digit++) {
    const after: number[] = new Array<number>(remaining.length).fill(0);
    let possible = true;
    for (let i = 0; i < remaining.length; i++) {
      after[i] = remaining[i] - wordCounts[digit][i];
      if (after[i] < 0) {
        possible = false;
        break;
      }
    }
    if (!possible) {
      continue;
    }
    const rest = solve(after, digit, wordCounts, memo);
    if (rest !== null) {
      answer = digit + rest;
    }
  }
  memo.set(memoKey, answer);
  return answer;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG returning values in [0, 1). The stream differs from java.util.Random. */
function mulberry32(seed: number): () => number {
  let a = seed | 0;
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

function reverse(s: string): string {
  return s.split("").reverse().join("");
}

function shuffledWords(rng: () => number, digits: readonly number[]): string {
  const letters: string[] = [];
  for (const d of digits) {
    for (const c of WORDS[d]) {
      letters.push(c);
    }
  }
  // Fisher-Yates shuffle.
  for (let i = letters.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = letters[i];
    letters[i] = letters[j];
    letters[j] = tmp;
  }
  return letters.join("");
}

function sortedDigits(digits: readonly number[]): string {
  return [...digits].sort((a, b) => a - b).join("");
}

function throwsIllegalArgument(text: string | null): boolean {
  try {
    originalDigits(text);
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

function main(): void {
  let result = originalDigits("niesevehrtfeev");
  check(1, result === "357", `prompt example: 'niesevehrtfeev' | Expected: 357, Got: ${result}`);

  const cases: [string, string][] = [
    ["", ""], ["zero", "0"], ["orez", "0"], ["owt", "2"], ["eno" + "owt", "12"], ["enin", "9"],
    [reverse("eightnineeight"), "889"], [reverse(WORDS.join("")), "0123456789"],
    [reverse("zeroone"), "01"], ["nnnniiee", "99"],
  ];
  let number = 1;
  for (const c of cases) {
    number++;
    result = originalDigits(c[0]);
    check(number, result === c[1] && result === originalDigitsBySearch(c[0]),
      `'${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  number++;
  const rng = mulberry32(163);
  let bad = 0;
  const seen = new Set<number>();
  for (let round = 0; round < 3000; round++) {
    const digits: number[] = [];
    const count = nextInt(rng, 13);
    for (let i = 0; i < count; i++) {
      digits.push(nextInt(rng, 10));
    }
    const text = shuffledWords(rng, digits);
    for (const d of digits) {
      seen.add(d);
    }
    if (originalDigits(text) !== sortedDigits(digits)) {
      bad++;
    }
  }
  check(number, bad === 0 && seen.size === 10,
    `3000 seeded random multisets of digit words, shuffled: the sorted digits are recovered | Bad: ${bad}`);

  number++;
  bad = 0;
  for (let round = 0; round < 600; round++) {
    const digits: number[] = [];
    const count = 1 + nextInt(rng, 4);
    for (let i = 0; i < count; i++) {
      digits.push(nextInt(rng, 10));
    }
    const text = shuffledWords(rng, digits);
    if (originalDigits(text) !== originalDigitsBySearch(text)) {
      bad++;
    }
  }
  check(number, bad === 0, `600 short cases agree with the exhaustive-search decoder | Bad: ${bad}`);

  number++;
  const invalid = ["abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeon", "ZERO", "ze ro", "0", "zero1"];
  const accepted: string[] = [];
  let agree = true;
  for (const text of invalid) {
    if (!throwsIllegalArgument(text)) {
      accepted.push(text);
    }
    if (/^[a-z]*$/.test(text)) {
      agree = originalDigitsBySearch(text) === null && agree;
    }
  }
  check(number, accepted.length === 0 && agree,
    "strings that are not anagrams of digit words (or not lower-case letters) raise IllegalArgumentException; "
    + "the search oracle finds no decomposition for the letter-only ones | Accepted: [" + accepted.join(", ") + "]");

  number++;
  // Python rejects non-string input (None, 357, ['zero']); Java's nearest equivalents are null and non-ASCII letters.
  const errors: string[] = [];
  for (const badInput of [null, "z\u00e9ro", "\u0437ero"]) {
    if (!throwsIllegalArgument(badInput)) {
      errors.push(String(badInput));
    }
  }
  check(number, errors.length === 0,
    `null and non-ASCII input raise IllegalArgumentException | Accepted: [${errors.join(", ")}]`);

  number++;
  let text = "";
  let expected = "";
  for (let d = 0; d < 10; d++) {
    text += WORDS[d].repeat(20_000);
    expected += String(d).repeat(20_000);
  }
  check(number, originalDigits(text) === expected, "200000 digit words (about 750000 letters) in linear time");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
