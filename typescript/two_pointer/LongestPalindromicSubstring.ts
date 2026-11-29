/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the longest palindromic contiguous substring. If
 * there are more than one with the maximum length, return any one.
 *
 * For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
 * The longest palindromic substring of "bananas" is "anana".
 */

export {};

/**
 * Expand around center: every palindrome has either a single character center (odd length) or a gap between
 * two characters as its center (even length). Trying both kinds of center for every position and growing
 * outward with two pointers while characters match finds the longest palindrome without the O(n^2) space a
 * full DP table would need. A null or empty string gives "". Characters are compared as UTF-16 chars.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(1) (excluding the returned substring)
 */
function longestPalindromicSubstring(s: string | null): string {
  if (s === null || s === undefined || s.length === 0) {
    return "";
  }

  let start = 0;
  let end = 0;

  for (let i = 0; i < s.length; i++) {
    const odd = expand(s, i, i);
    if (odd[1] - odd[0] > end - start) {
      start = odd[0];
      end = odd[1];
    }

    const even = expand(s, i, i + 1);
    if (even[1] - even[0] > end - start) {
      start = even[0];
      end = even[1];
    }
  }

  return s.substring(start, end + 1);
}

/** Grows outward from (left, right) while the characters match; returns the last valid bounds. */
function expand(s: string, left: number, right: number): [number, number] {
  while (left >= 0 && right < s.length && s.charAt(left) === s.charAt(right)) {
    left--;
    right++;
  }
  return [left + 1, right - 1];
}

/** Independent oracle: length of the longest palindromic substring by checking every substring. */
function longestPalindromeLengthBruteForce(s: string): number {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      if (j - i + 1 > best && isPalindrome(s.substring(i, j + 1))) {
        best = j - i + 1;
      }
    }
  }
  return best;
}

function isPalindrome(s: string): boolean {
  return s.split("").reverse().join("") === s;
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
  const cases: [string, string][] = [
    ["aabcdcb", "bcdcb"],
    ["bananas", "anana"],
    ["", ""],
    ["a", "a"],
    ["aa", "aa"],
    ["ab", "a"],         // any single character is a valid longest palindrome
    ["racecar", "racecar"],
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const s = c[0];
    const expectedOneOption = c[1];
    const result = longestPalindromicSubstring(s);
    const ok = isPalindrome(result) && result.length === expectedOneOption.length && s.includes(result);
    check(number, ok, `Input: "${s}" | Got: "${result}" (len ${result.length}, expected len ${expectedOneOption.length})`);
  }

  // Extra (Java): random strings over a tiny alphabet against the every-substring oracle; null gives "".
  number++;
  const rng = mulberry32(5);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    let s = "";
    const length = nextInt(rng, 20);
    for (let i = 0; i < length; i++) {
      s += "abc".charAt(nextInt(rng, 3));
    }
    const result = longestPalindromicSubstring(s);
    if (!isPalindrome(result) || !s.includes(result) || result.length !== longestPalindromeLengthBruteForce(s)) {
      bad++;
    }
  }
  check(number, bad === 0 && longestPalindromicSubstring(null).length === 0,
    `500 seeded random strings match the every-substring oracle; null gives "" | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
