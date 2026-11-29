/*
 * This problem was asked by Google.
 *
 * Given a string, return the length of the longest palindromic subsequence in the string.
 *
 * For example, given the following string:
 *
 * MAPTPTMTPA
 * Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
 *
 * Your algorithm should run in O(n^2) time and space.
 */

export {};

/** Fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..j] (inclusive). */
function buildTable(s: string): number[][] {
  const n: number = s.length;
  const best: number[][] = [];
  for (let i = 0; i < n; i++) {
    best.push(new Array<number>(n).fill(0));
  }
  for (let i = n - 1; i >= 0; i--) {
    best[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      if (s.charAt(i) === s.charAt(j)) {
        best[i][j] = 2 + (i + 1 <= j - 1 ? best[i + 1][j - 1] : 0);
      } else {
        best[i][j] = Math.max(best[i + 1][j], best[i][j - 1]);
      }
    }
  }
  return best;
}

/**
 * Interval DP. best[i][j] is the length of the longest palindromic subsequence of s[i..j] (inclusive):
 * - i == j: 1 (a single character);
 * - s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);
 * - otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).
 *
 * An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
 * are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by UTF-16
 * code units.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2)
 */
function longestPalindromicSubsequence(s: string): number {
  const n: number = s.length;
  if (n === 0) {
    return 0;
  }
  return buildTable(s)[0][n - 1];
}

/** The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself. */
function palindromicSubsequence(s: string): string {
  const n: number = s.length;
  if (n === 0) {
    return "";
  }
  const best: number[][] = buildTable(s);
  let left = "";
  let right = "";
  let i = 0;
  let j = n - 1;
  while (i <= j) {
    if (i === j) {
      left += s.charAt(i);
      break;
    }
    if (s.charAt(i) === s.charAt(j)) {
      left += s.charAt(i);
      right += s.charAt(j);
      i++;
      j--;
    } else if (best[i + 1][j] >= best[i][j - 1]) {
      i++;
    } else {
      j--;
    }
  }
  return left + reverseString(right);
}

function reverseString(text: string): string {
  return text.split("").reverse().join("");
}

/** Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse. */
function longestPalindromicSubsequenceByLcs(s: string): number {
  const reverse: string = reverseString(s);
  let previous: number[] = new Array<number>(s.length + 1).fill(0);
  for (let a = 0; a < s.length; a++) {
    const current: number[] = new Array<number>(s.length + 1).fill(0);
    for (let j = 1; j <= reverse.length; j++) {
      current[j] = s.charAt(a) === reverse.charAt(j - 1)
        ? previous[j - 1] + 1
        : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }
  return previous[s.length];
}

/** Second oracle for short strings (at most 30 characters): test every subsequence. */
function longestPalindromicSubsequenceByBruteForce(s: string): number {
  if (s.length > 30) {
    throw new Error("brute force is only meant for short strings");
  }
  let best = 0;
  for (let mask = 0; mask < (1 << s.length); mask++) {
    let piece = "";
    for (let i = 0; i < s.length; i++) {
      if (((mask >> i) & 1) === 1) {
        piece += s.charAt(i);
      }
    }
    if (isPalindrome(piece)) {
      best = Math.max(best, piece.length);
    }
  }
  return best;
}

function isPalindrome(text: string): boolean {
  for (let i = 0, j = text.length - 1; i < j; i++, j--) {
    if (text.charAt(i) !== text.charAt(j)) {
      return false;
    }
  }
  return true;
}

function isSubsequence(candidate: string, s: string): boolean {
  let pos = 0;
  for (let i = 0; i < s.length && pos < candidate.length; i++) {
    if (s.charAt(i) === candidate.charAt(pos)) {
      pos++;
    }
  }
  return pos === candidate.length;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a: number = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t: number = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function randomString(rng: () => number, alphabet: string, length: number): string {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += alphabet.charAt(nextInt(rng, alphabet.length));
  }
  return sb;
}

function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  let result: number = longestPalindromicSubsequence("MAPTPTMTPA");
  check(1, result === 7, `prompt example | Expected: 7, Got: ${result}`);

  const palindrome: string = palindromicSubsequence("MAPTPTMTPA");
  check(2, palindrome.length === 7 && isPalindrome(palindrome) && isSubsequence(palindrome, "MAPTPTMTPA"),
    `a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: ${palindrome}`);

  const texts: string[] = ["", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa"];
  const expecteds: number[] = [0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4];
  let testNumber = 2;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    result = longestPalindromicSubsequence(texts[i]);
    check(testNumber, result === expecteds[i] && expecteds[i] === longestPalindromicSubsequenceByLcs(texts[i]),
      `"${texts[i]}" | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng: () => number = mulberry32(196);
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const text: string = randomString(rng, "abcd", nextInt(rng, 13));
    const length: number = longestPalindromicSubsequence(text);
    const built: string = palindromicSubsequence(text);
    if (length !== longestPalindromicSubsequenceByBruteForce(text) || length !== longestPalindromicSubsequenceByLcs(text)
      || built.length !== length || !isPalindrome(built) || !isSubsequence(built, text)) {
      bad.push(text);
    }
  }
  check(testNumber, bad.length === 0, "1500 seeded random strings: the length equals brute force and the "
    + "LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: "
    + fmt(bad.slice(0, Math.min(3, bad.length))));

  testNumber++;
  const text: string = randomString(rng, "abc", 1500);
  check(testNumber, longestPalindromicSubsequence(text) === longestPalindromicSubsequenceByLcs(text),
    "a 1500-character string (2.25 million table cells) agrees with the LCS method");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
