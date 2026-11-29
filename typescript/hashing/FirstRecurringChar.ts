/*
 * This problem was asked by Google.
 *
 * Given a string, return the first recurring character in it, or null if
 * there is no recurring character.
 *
 * For example, given the string "acbbac", return "b". Given the string
 * "abcdef", return null
 */

export {};

/**
 * "First recurring" means the character whose second occurrence comes earliest in the string, so
 * "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
 * though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
 * first one already in it.
 *
 * Characters are Unicode code points (not UTF-16 units), so an emoji counts as one character. The result is
 * a one-character string, or null if there is no recurring character.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the number of distinct characters
 */
function firstRecurringChar(s: string): string | null {
  const seen = new Set<number>();
  for (const ch of s) {
    // for...of iterates by code point, like String.codePointAt in the Java version
    const codePoint = ch.codePointAt(0) as number;
    if (seen.has(codePoint)) {
      return String.fromCodePoint(codePoint);
    }
    seen.add(codePoint);
  }
  return null;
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
  const testCases: [string, string | null][] = [
    ["acbbac", "b"],
    ["abcdef", null],
    ["", null],
    ["a", null],
    ["aa", "a"],
    ["abcba", "b"], // 'b' repeats (idx 3) before 'a' does (idx 4)
    ["abab", "a"], // 'a' repeats at idx 2, 'b' at idx 3
    ["Aa", null], // case-sensitive
    ["1231", "1"],
    ["  ", " "], // whitespace counts as a character
    ["\uD83D\uDE00\uD83D\uDE01", null], // two different emoji share a high surrogate: no repeat
    ["\uD83D\uDE00x\uD83D\uDE00", "\uD83D\uDE00"], // the same emoji twice
  ];

  for (let i = 0; i < testCases.length; i++) {
    const [s, expected] = testCases[i];
    const result = firstRecurringChar(s);
    const ok = expected === null ? result === null : expected === result;
    check(i + 1, ok, `s="${s}" | Expected: ${expected}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
