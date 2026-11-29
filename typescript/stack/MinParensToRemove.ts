/*
 * This problem was asked by Google.
 *
 * Given a string of parentheses, write a function to compute the minimum
 * number of parentheses to be removed to make the string valid (i.e. each
 * open parenthesis is eventually closed).
 *
 * For example, given the string "()())()", you should return 1. Given the
 * string ")(", you should return 2, since we must remove all of them.
 */

export {};

/**
 * A stack tracks unmatched '(' characters. Every ')' either matches the most recent unmatched '(' (pop it) or
 * is itself unmatched (no '(' to pair with, so it must be removed). Whatever '(' remains on the stack at the
 * end never found a match either and must also be removed. The total removal count is the unmatched ')' seen
 * plus whatever is left on the stack. Characters other than parentheses are ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function minRemovalsToValid(s: string): number {
  const stack: string[] = [];
  let unmatchedClose = 0;

  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === "(") {
      stack.push(c);
    } else if (c === ")") {
      if (stack.length > 0) {
        stack.pop();
      } else {
        unmatchedClose++;
      }
    }
  }

  return unmatchedClose + stack.length;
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
  const inputs: string[] = ["()())()", ")(", "", "()", "(((", ")))", "()()()"];
  const expecteds: number[] = [1, 2, 0, 0, 3, 3, 0];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = minRemovalsToValid(inputs[i]);
    check(number, result === expecteds[i], `s="${inputs[i]}" | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const ignored = minRemovalsToValid("a(b)c)d(");
  check(number, ignored === 2, `non-parenthesis characters are ignored | Expected: 2, Got: ${ignored}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
