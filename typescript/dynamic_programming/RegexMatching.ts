/*
 * This problem was asked by Facebook.
 *
 * Implement regular expression matching with the following special
 * characters:
 *
 * - `.` (period) which matches any single character
 * - `*` (asterisk) which matches zero or more of the preceding element
 *
 * That is, implement a function that takes in a string and a valid regular
 * expression and returns whether or not the string matches the regular
 * expression.
 *
 * For example, given the regular expression "ra." and the string "ray",
 * your function should return true. The same regular expression on the
 * string "raymond" should return false.
 *
 * Given the regular expression ".*at" and the string "chat", your function
 * should return true. The same regular expression on the string "chats"
 * should return false.
 */

export {};

/**
 * Recursive matcher with memoization on (textIndex, patternIndex), matching RegExp full-match
 * semantics (the whole string must be consumed, for patterns using only literals,
 * '.' and '*') without using the regex library. At each pair of indices: if the next pattern token is
 * followed by '*', we either skip it entirely (zero occurrences) or, if the current text character matches,
 * consume one character of text and stay on the same pattern token (one-or-more occurrences). Otherwise we
 * require a direct match and advance both indices by one.
 *
 * Recursion depth is at most about text.length + pattern.length.
 *
 * Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
 * Space Complexity: O(len(text) * len(pattern)) for the memo.
 */
function isMatch(text: string, pattern: string): boolean {
  const memo: (boolean | null)[][] = [];
  for (let i = 0; i <= text.length; i++) {
    memo.push(new Array<boolean | null>(pattern.length + 1).fill(null));
  }
  return match(text, pattern, 0, 0, memo);
}

function matchesChar(text: string, pattern: string, i: number, j: number): boolean {
  return i < text.length && (pattern.charAt(j) === text.charAt(i) || pattern.charAt(j) === ".");
}

function match(text: string, pattern: string, i: number, j: number, memo: (boolean | null)[][]): boolean {
  const cached = memo[i][j];
  if (cached !== null) {
    return cached;
  }
  let result: boolean;
  if (j === pattern.length) {
    result = i === text.length;
  } else if (j + 1 < pattern.length && pattern.charAt(j + 1) === "*") {
    result =
      match(text, pattern, i, j + 2, memo) || (matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j, memo));
  } else {
    result = matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j + 1, memo);
  }
  memo[i][j] = result;
  return result;
}

// --- Test Suite ---

/** Mulberry32 seeded generator (the stream differs from java.util.Random). */
class Rng {
  private next: () => number;

  constructor(seed: number) {
    let a = seed >>> 0;
    this.next = (): number => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextInt(n: number): number {
    return Math.floor(this.next() * n);
  }
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const texts = ["ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab"];
  const patterns = ["ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*"];
  const expected = [true, false, true, false, true, true, true, true, false, true];
  let number = 0;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const result = isMatch(texts[i], patterns[i]);
    check(
      number,
      result === expected[i],
      `text="${texts[i]}", pattern="${patterns[i]}" | Expected: ${expected[i]}, Got: ${result}`,
    );
  }

  // Extra: independent oracle, RegExp full match on random valid patterns (literals, '.', 'x*').
  number++;
  const rng = new Rng(77);
  const tokens = ["a", "b", "c", "."];
  let bad = 0;
  let matched = 0;
  let firstBad: string | null = null;
  for (let round = 0; round < 3000; round++) {
    let pattern = "";
    const tokenCount = rng.nextInt(6);
    for (let t = 0; t < tokenCount; t++) {
      pattern += tokens[rng.nextInt(tokens.length)];
      if (rng.nextInt(3) === 0) {
        pattern += "*";
      }
    }
    let text = "";
    const length = rng.nextInt(8);
    for (let t = 0; t < length; t++) {
      text += String.fromCharCode("a".charCodeAt(0) + rng.nextInt(3));
    }
    const mine = isMatch(text, pattern);
    const oracle = new RegExp(`^(?:${pattern})$`).test(text);
    if (oracle) {
      matched++;
    }
    if (mine !== oracle) {
      bad++;
      if (firstBad === null) {
        firstBad = `text=${text}, pattern=${pattern}`;
      }
    }
  }
  check(
    number,
    bad === 0 && matched > 300,
    "3000 seeded random texts/patterns match RegExp full " +
      `matching (${matched} matches) | Bad: ${bad}${firstBad === null ? "" : ` e.g. ${firstBad}`}`,
  );

  // Extra: the memo keeps pathological patterns polynomial.
  number++;
  const longText = "a".repeat(1500);
  const noMatch = isMatch(longText, "a*a*a*a*a*a*a*b");
  const yesMatch = isMatch(longText + "b", "a*a*a*a*a*a*a*b");
  check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
