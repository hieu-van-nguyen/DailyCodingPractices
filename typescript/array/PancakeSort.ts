/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a list, sort it using this method: reverse(lst, i, j), which
 * reverses lst from i to j
 */

export {};

/** The reversal primitive, as a pluggable operation so callers can count or inspect the calls. */
type Reverser = (lst: number[], i: number, j: number) => void;

/**
 * The one allowed primitive: reverses lst[i..j] (inclusive) in place.
 */
function reverse(lst: number[], i: number, j: number): void {
  while (i < j) {
    const tmp = lst[i];
    lst[i] = lst[j];
    lst[j] = tmp;
    i++;
    j--;
  }
}

/**
 * Selection sort driven only by reversals (pancake sorting). For each position `end` from the back of the
 * array down to 1: find the index of the largest element in lst[0..end], reverse lst[0..index] to bring it to the
 * front, then reverse lst[0..end] to drop it into its final place at `end`. All mutation goes through
 * `reverseFn`, so a caller can count or inspect the operations. If the maximum is already in place no
 * reversals are made for that position. By default the `reverse` primitive is used.
 *
 * Mutates `lst` in place and returns it. Uses at most 2(n - 1) reversals.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(1)
 */
function sortWithReverse(lst: number[], reverseFn: Reverser = reverse): number[] {
  for (let end = lst.length - 1; end > 0; end--) {
    let maxIndex = 0;
    for (let k = 1; k <= end; k++) {
      if (lst[k] > lst[maxIndex]) {
        maxIndex = k;
      }
    }
    if (maxIndex === end) {
      continue;
    }
    if (maxIndex !== 0) {
      reverseFn(lst, 0, maxIndex);
    }
    reverseFn(lst, 0, end);
  }
  return lst;
}

// --- Test Suite ---

/** Java-style Arrays.toString / List.toString. */
function fmt(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(fmt).join(", ")}]`;
  }
  return String(v);
}

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const testCases: number[][] = [
    [3, 1, 2],
    [5, 4, 3, 2, 1],
    [1, 2, 3, 4, 5],
    [],
    [7],
    [2, 2, 1, 1],
    [9, -3, 5, 0, -3, 12],
    [4, 3, 5, 1, 2],
  ];

  let number = 0;
  for (const lst of testCases) {
    number++;
    const original = lst.slice();
    const sortedCopy = lst.slice().sort((a, b) => a - b);
    const result = sortWithReverse(lst);
    const ok = result === lst && arraysEqual(result, sortedCopy);
    check(number, ok, `${fmt(original)} | Expected: ${fmt(sortedCopy)}, Got: ${fmt(result)}`);
  }

  // Every mutation must route through reverse(): a spy that records the
  // calls and applies them to a shadow array must reproduce the result.
  number++;
  const calls: number[][] = [];
  const spy: Reverser = (lst, i, j) => {
    calls.push([i, j]);
    reverse(lst, i, j);
  };

  const data = [4, 3, 5, 1, 2];
  sortWithReverse(data, spy);
  const replay = [4, 3, 5, 1, 2];
  for (const call of calls) {
    reverse(replay, call[0], call[1]);
  }
  const ok =
    arraysEqual(replay, data) &&
    arraysEqual(data, [1, 2, 3, 4, 5]) &&
    calls.length > 0 &&
    calls.length <= 2 * (data.length - 1);
  check(
    number,
    ok,
    `replaying only the recorded reverse() calls reproduces the sort (${calls.length} calls, limit 2(n-1)=${2 * (data.length - 1)})`,
  );

  number++;
  calls.length = 0;
  sortWithReverse([1, 2, 3], spy);
  check(number, calls.length === 0, `already-sorted input makes no reversals | Got: ${calls.length} calls`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
