/*
 * This problem was asked by Google.
 *
 * The power set of a set is the set of all its subsets. Write a function
 * that, given a set, generates its power set.
 *
 * For example, given the set {1, 2, 3}, it should return
 * {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
 *
 * You may also use a list or array to represent a set.
 */

export {};

/**
 * Iterative doubling: starting from just the empty subset, each new element doubles the collection of
 * subsets built so far by adding a copy of every existing subset with that element appended. The input
 * is read in iteration order and is not modified; each subset keeps that order.
 *
 * Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
 * Space Complexity: O(n * 2^n) for the output
 */
function powerSet<T>(elements: Iterable<T>): T[][] {
  const subsets: T[][] = [[]];
  for (const elem of elements) {
    const size = subsets.length;
    for (let i = 0; i < size; i++) {
      const extended: T[] = [...subsets[i]];
      extended.push(elem);
      subsets.push(extended);
    }
  }
  return subsets;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString style: [1, 2, 3]. */
function fmt(list: number[]): string {
  return `[${list.join(", ")}]`;
}

/** Canonical key of a subset treated as a set (sorted, duplicates removed). */
function subsetKey(subset: number[]): string {
  return [...new Set(subset)].sort((a, b) => a - b).join(",");
}

/** Canonical key of a set of subsets. */
function setOfSetsKey(subsets: number[][]): string {
  return [...new Set(subsets.map(subsetKey))].sort().join("|");
}

function main(): void {
  const inputs: number[][] = [[1, 2, 3], [], [1]];
  const expected: number[][][] = [
    [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]],
    [[]],
    [[], [1]],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const elements = inputs[i];
    const result = powerSet(elements);
    const countOk = result.length === 2 ** elements.length;
    const sameSets = setOfSetsKey(result) === setOfSetsKey(expected[i]);
    check(
      i + 1,
      sameSets && countOk,
      `Input: ${fmt(elements)} | Expected ${2 ** elements.length} subsets, Got ${result.length}`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
