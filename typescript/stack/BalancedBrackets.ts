/*
 * This problem was asked by Facebook.
 *
 * Given a string of round, curly, and square open and closing brackets,
 * return whether the brackets are balanced (well-formed).
 *
 * For example, given the string "([])[]({})", you should return true.
 *
 * Given the string "([)]" or "((()", you should return false.
 */

export {};

/**
 * Push every opening bracket. On a closing bracket, it must match the bracket on top of the stack (LIFO
 * order); any mismatch, or a closing bracket with nothing left to match, means the string is invalid.
 * Leftover openers at the end also mean the string is invalid. Any other character is ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function isBalanced(s: string): boolean {
  const stack: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    let opener = "";
    switch (c) {
      case ")":
        opener = "(";
        break;
      case "]":
        opener = "[";
        break;
      case "}":
        opener = "{";
        break;
      default:
        opener = "";
    }
    if (c === "(" || c === "[" || c === "{") {
      stack.push(c);
    } else if (opener !== "") {
      if (stack.length === 0 || stack.pop() !== opener) {
        return false;
      }
    }
  }
  return stack.length === 0;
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
  const inputs: string[] = ["([])[]({})", "([)]", "((()", "", "()", "(]", "([{}])", ")(", "(((())))"];
  const expected: boolean[] = [true, false, false, true, true, false, true, false, true];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = isBalanced(inputs[i]);
    check(number, result === expected[i], `Input: "${inputs[i]}" | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra checks: other characters are ignored, and very deep nesting works (the stack is iterative).
  number++;
  check(
    number,
    isBalanced("a(b[c]{d}e)f") && !isBalanced("a(b]c") && isBalanced("no brackets at all"),
    "characters other than brackets are ignored",
  );

  number++;
  const depth = 500_000;
  const deep = "([{".repeat(depth) + "}])".repeat(depth);
  check(number, isBalanced(deep) && !isBalanced(deep + ")"), `${3 * depth} nested brackets without recursion`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
