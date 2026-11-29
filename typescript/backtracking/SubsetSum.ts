/*
 * This problem was asked by Google.
 *
 * Given a list of integers S and a target number k, write a function that
 * returns a subset of S that adds up to k. If such a subset cannot be
 * made, then return null.
 *
 * Integers can appear more than once in the list. You may assume all
 * numbers in the list are positive.
 *
 * For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
 * [12, 9, 2, 1] since it sums up to 24.
 */

export {};

/**
 * Backtracking over "include this element or don't" for each index in turn, pruning as soon as the running
 * remainder goes negative (valid since every number is positive, so remaining choices can only add more).
 * Returns the first valid subset found (in input order); any correct subset is acceptable per the problem
 * statement. Returns null when no subset adds up to k. The empty list is returned when k is 0.
 *
 * Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
 * Space Complexity: O(n) recursion stack / current subset
 */
function subsetSum(nums: number[], k: number): number[] | null {
  const result: number[] = [];
  if (backtrack(nums, 0, k, result)) {
    return result;
  }
  return null;
}

// Java used long for the remainder; plain numbers stay far below 2^53 here.
function backtrack(nums: number[], index: number, remaining: number, result: number[]): boolean {
  if (remaining === 0) {
    return true;
  }
  if (remaining < 0 || index === nums.length) {
    return false;
  }

  result.push(nums[index]);
  if (backtrack(nums, index + 1, remaining - nums[index], result)) {
    return true;
  }
  result.pop();

  return backtrack(nums, index + 1, remaining, result);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.toString / List.toString style: [1, 2]; null prints as "null". */
function fmt(list: number[] | null): string {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function isValidSubset(nums: number[], k: number, result: number[] | null): boolean {
  if (result === null) {
    return false;
  }
  let sum = 0;
  for (const val of result) {
    sum += val;
  }
  if (sum !== k) {
    return false;
  }
  const remaining: number[] = [...nums];
  for (const val of result) {
    const at = remaining.indexOf(val);
    if (at < 0) {
      return false;
    }
    remaining.splice(at, 1);
  }
  return true;
}

function main(): void {
  const inputs: number[][] = [[12, 1, 61, 5, 9, 2], [1, 2, 3], [5, 5, 5], [], [], [7]];
  const targets = [24, 100, 10, 0, 5, 7];
  const shouldExist = [true, false, true, true, false, true];
  for (let i = 0; i < inputs.length; i++) {
    const result = subsetSum(inputs[i], targets[i]);
    const ok = shouldExist[i] ? isValidSubset(inputs[i], targets[i], result) : result === null;
    check(i + 1, ok, `nums=${fmt(inputs[i])}, k=${targets[i]} | Got: ${fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
