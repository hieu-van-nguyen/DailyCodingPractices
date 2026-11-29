/*
 * This problem was asked by Google.
 *
 * The edit distance between two strings refers to the minimum number of
 * character insertions, deletions, and substitutions required to change one
 * string to the other. For example, the edit distance between "kitten" and
 * "sitting" is three: substitute the "k" for "s", substitute the "e" for
 * "i", and append a "g".
 *
 * Given two strings, compute the edit distance between them.
 */

export {};

/**
 * Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
 * (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
 * at a time since each row only depends on the row above it. Strings are compared char by char (UTF-16 code
 * units).
 *
 * Time Complexity: O(len(a) * len(b))
 * Space Complexity: O(len(b))
 */
function editDistance(a: string, b: string): number {
  if (a === b) {
    return 0;
  }

  let prev: number[] = new Array<number>(b.length + 1).fill(0);
  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    const curr: number[] = new Array<number>(b.length + 1).fill(0);
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      if (a.charAt(i - 1) === b.charAt(j - 1)) {
        curr[j] = prev[j - 1];
      } else {
        curr[j] = 1 + Math.min(prev[j - 1], Math.min(prev[j], curr[j - 1]));
      }
    }
    prev = curr;
  }

  return prev[b.length];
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
  const pairs: string[][] = [
    ["kitten", "sitting"],
    ["", ""],
    ["", "abc"],
    ["abc", ""],
    ["abc", "abc"],
    ["horse", "ros"],
    ["intention", "execution"],
  ];
  const expected: number[] = [3, 0, 3, 3, 0, 3, 5];
  for (let i = 0; i < pairs.length; i++) {
    const result = editDistance(pairs[i][0], pairs[i][1]);
    check(i + 1, result === expected[i], `a='${pairs[i][0]}', b='${pairs[i][1]}' | Expected: ${expected[i]}, Got: ${result}`);
  }

  const number = pairs.length + 1;
  check(
    number,
    editDistance("sunday", "saturday") === editDistance("saturday", "sunday") && editDistance("sunday", "saturday") === 3,
    "the distance is symmetric (sunday <-> saturday = 3)",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
