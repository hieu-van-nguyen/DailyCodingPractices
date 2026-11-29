/*
 * This problem was asked by Yelp.
 *
 * Given a mapping of digits to letters (as in a phone number), and a digit
 * string, return all possible letters the number could represent. You can
 * assume each valid number in the mapping is a single digit.
 *
 * For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
 * "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
 *
 * (Normalized the prompt's mapping to all-string keys -- the original text
 * mixed a string key "2" with an int key 3.)
 */

export {};

const DEFAULT_MAPPING: ReadonlyMap<string, readonly string[]> = new Map<string, readonly string[]>([
  ["2", ["a", "b", "c"]],
  ["3", ["d", "e", "f"]],
  ["4", ["g", "h", "i"]],
  ["5", ["j", "k", "l"]],
  ["6", ["m", "n", "o"]],
  ["7", ["p", "q", "r", "s"]],
  ["8", ["t", "u", "v"]],
  ["9", ["w", "x", "y", "z"]],
]);

/**
 * Backtracking: build up one combination at a time, choosing each possible letter for the current digit
 * before recursing into the rest of the digit string. The order digits/letters are explored in directly
 * produces the combinations in lexicographic order. A null/undefined mapping means DEFAULT_MAPPING;
 * an empty digit string returns an empty array; a digit missing from the mapping has no letters, so the
 * result is empty.
 *
 * Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
 * Space Complexity: O(n) recursion depth, plus O(4^n) for the output
 */
function letterCombinations(digits: string, mapping?: ReadonlyMap<string, readonly string[]> | null): string[] {
  const map = mapping ?? DEFAULT_MAPPING;
  const result: string[] = [];
  if (digits.length === 0) {
    return result;
  }
  backtrack(digits, 0, "", map, result);
  return result;
}

function backtrack(
  digits: string,
  index: number,
  current: string,
  mapping: ReadonlyMap<string, readonly string[]>,
  result: string[],
): void {
  if (index === digits.length) {
    result.push(current);
    return;
  }
  for (const letter of mapping.get(digits.charAt(index)) ?? []) {
    backtrack(digits, index + 1, current + letter, mapping, result);
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [a, b]. */
function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  const inputs = ["23", "", "2", "7"];
  const expected: string[][] = [
    ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"],
    [],
    ["a", "b", "c"],
    ["p", "q", "r", "s"],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const result = letterCombinations(inputs[i]!);
    check(i + 1, fmt(result) === fmt(expected[i]!), `digits='${inputs[i]}' | Expected: ${fmt(expected[i]!)}, Got: ${fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
