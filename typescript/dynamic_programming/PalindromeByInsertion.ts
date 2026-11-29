/*
 * This problem was asked by Quora.
 *
 * Given a string, find the palindrome that can be made by inserting the
 * fewest number of characters as possible anywhere in the word. If there is
 * more than one palindrome of minimum length that can be made, return the
 * lexicographically earliest one (the first one alphabetically).
 *
 * For example, given the string "race", you should return "ecarace", since
 * we can add three letters to it (which is the smallest amount to make a
 * palindrome). There are seven other palindromes that can be made from
 * "race" by adding three letters, but "ecarace" comes first alphabetically.
 *
 * As another example, given the string "google", you should return
 * "elgoogle".
 */

export {};

/**
 * Recursive, memoized construction over the range [i, j] of the
 * original string. When s[i] == s[j], they can anchor the outer pair of
 * the palindrome directly, so recurse on the inner range. Otherwise one
 * character must be inserted: either mirror s[i] onto the far end
 * (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
 * mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
 * candidates keep every original character in its original order --
 * only a single new character is added at this level. Whichever
 * candidate is shorter wins; ties are broken lexicographically
 * (JS string comparison is by UTF-16 unit, like Java's compareTo).
 *
 * Time Complexity: O(n^2) states, each doing O(n) string concatenation
 * -> O(n^3) worst case.
 * Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
 */
function shortestPalindrome(s: string): string {
  if (s.length === 0) {
    return "";
  }
  return build(s, 0, s.length - 1, new Map<number, string>());
}

function build(s: string, i: number, j: number, memo: Map<number, string>): string {
  if (i > j) {
    return "";
  }
  if (i === j) {
    return s.charAt(i);
  }
  const key = i * s.length + j; // far below 2^53
  const cached = memo.get(key);
  if (cached !== undefined) {
    return cached;
  }

  let result: string;
  if (s.charAt(i) === s.charAt(j)) {
    result = s.charAt(i) + build(s, i + 1, j - 1, memo) + s.charAt(j);
  } else {
    const insertAfter = s.charAt(i) + build(s, i + 1, j, memo) + s.charAt(i);
    const insertBefore = s.charAt(j) + build(s, i, j - 1, memo) + s.charAt(j);
    if (insertAfter.length < insertBefore.length) {
      result = insertAfter;
    } else if (insertBefore.length < insertAfter.length) {
      result = insertBefore;
    } else {
      result = insertAfter <= insertBefore ? insertAfter : insertBefore;
    }
  }

  memo.set(key, result);
  return result;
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
  const testCases: [string, string][] = [
    ["race", "ecarace"],
    ["google", "elgoogle"],
    ["", ""],
    ["a", "a"],
    ["aa", "aa"],
    ["ab", "aba"],
  ];

  for (let i = 0; i < testCases.length; i++) {
    const result = shortestPalindrome(testCases[i][0]);
    check(i + 1, result === testCases[i][1], `Input: '${testCases[i][0]}' | Expected: '${testCases[i][1]}', Got: '${result}'`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
