/*
 * This problem was asked by Google.
 *
 * Given a string which we can delete at most k, return whether you can
 * make a palindrome.
 *
 * For example, given 'waterrfetawx' and a k of 2, you could delete f and x
 * to get 'waterretaw'
 */

export {};

/**
 * The fewest deletions that turn s into a palindrome is
 * len(s) - LPS(s), where LPS is the length of the longest palindromic
 * SUBSEQUENCE (keep that subsequence, delete everything else). LPS(s)
 * equals the longest common subsequence of s and its reverse, computed
 * here with a single rolling DP row. Characters are compared as UTF-16 units.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
function canMakePalindrome(s: string, k: number): boolean {
  const n = s.length;
  const reversed = s.split("").reverse().join("");

  let previous: number[] = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    const current: number[] = new Array<number>(n + 1).fill(0);
    for (let j = 1; j <= n; j++) {
      if (s.charAt(i - 1) === reversed.charAt(j - 1)) {
        current[j] = previous[j - 1] + 1;
      } else {
        current[j] = Math.max(previous[j], current[j - 1]);
      }
    }
    previous = current;
  }

  const lps = previous[n];
  return n - lps <= k;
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
  const testCases: [string, number, boolean][] = [
    ["waterrfetawx", 2, true],
    ["waterrfetawx", 1, false],     // needs both the f and the x removed
    ["abc", 2, true],
    ["abc", 1, false],
    ["", 0, true],
    ["racecar", 0, true],           // already a palindrome
    ["ab", 0, false],
    ["abcdeca", 2, true],           // keep "acdca"
    ["abcdeca", 1, false],
  ];

  for (let i = 0; i < testCases.length; i++) {
    const [s, k, expected] = testCases[i];
    const result = canMakePalindrome(s, k);
    check(i + 1, result === expected, `s='${s}', k=${k} | Expected: ${expected}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
