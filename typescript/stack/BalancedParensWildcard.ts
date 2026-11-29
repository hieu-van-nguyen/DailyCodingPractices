/*
 * This problem was asked by Microsoft.
 *
 * You're given a string consisting solely of (, ), and *. * can represent
 * either a (, ), or an empty string. Determine whether the parentheses are
 * balanced.
 *
 * For example, (()* and (*) are balanced. )*( is not balanced
 *
 * (See BalancedBrackets.ts for the plain version with no wildcard and
 * several bracket types.)
 */

export {};

/**
 * Track the *range* of possible open-parenthesis counts after each character, as [low, high]:
 * - '(' : both bounds +1
 * - ')' : both bounds -1
 * - '*' : low -1 (acts as ')'), high +1 (acts as '(')
 *
 * `high` is the most opens we could have; if it ever goes negative, even treating every '*' as '('
 * there are too many ')', so fail. `low` is clamped at 0 since a negative count means "treat that '*'
 * as empty instead". At the end, 0 must be reachable, i.e. low == 0. As in the Python version, any character
 * other than '(' and ')' is treated like '*'.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isBalanced(s: string): boolean {
  let low = 0;
  let high = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i);
    if (ch === "(") {
      low++;
      high++;
    } else if (ch === ")") {
      low--;
      high--;
    } else {
      low--;
      high++;
    }
    if (high < 0) {
      return false;
    }
    low = Math.max(low, 0);
  }
  return low === 0;
}

/** Independent oracle (exponential): try every way of turning each '*' into '(', ')' or nothing. */
function isBalancedByBruteForce(s: string): boolean {
  return tryFrom(s, 0, 0);
}

function tryFrom(s: string, index: number, open: number): boolean {
  if (open < 0) {
    return false;
  }
  if (index === s.length) {
    return open === 0;
  }
  const ch = s.charAt(index);
  if (ch === "(") {
    return tryFrom(s, index + 1, open + 1);
  }
  if (ch === ")") {
    return tryFrom(s, index + 1, open - 1);
  }
  return tryFrom(s, index + 1, open + 1) || tryFrom(s, index + 1, open - 1) || tryFrom(s, index + 1, open);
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
  const inputs: string[] = [
    "(()*", "(*)", ")*(", "", "*", "***",
    "(((***", // each of the 3 stars acts as ')'
    "(((**", // 3 opens but only 2 stars to close them
    "(", ")", "(*", "*)", "(*))", "(()",
    "())*", // the stars come too late to help the early ')'
    "*(", // a star before '(' can't close it
  ];
  const expected: boolean[] = [
    true, true, false, true, true, true, true, false, false, false, true, true, true, false, false, false,
  ];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = isBalanced(inputs[i]);
    check(number, result === expected[i], `s="${inputs[i]}" | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra check: the range algorithm agrees with the exhaustive oracle on every string up to length 8.
  number++;
  const alphabet: string[] = ["(", ")", "*"];
  let mismatches = 0;
  let checked = 0;
  for (let length = 0; length <= 8; length++) {
    const total = Math.pow(3, length);
    for (let code = 0; code < total; code++) {
      let s = "";
      let rest = code;
      for (let i = 0; i < length; i++) {
        s += alphabet[rest % 3];
        rest = Math.trunc(rest / 3);
      }
      checked++;
      if (isBalanced(s) !== isBalancedByBruteForce(s)) {
        mismatches++;
      }
    }
  }
  check(
    number,
    mismatches === 0,
    `${checked} strings of '(', ')' and '*' (every one up to length 8) match the exhaustive oracle | Mismatches: ${mismatches}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
