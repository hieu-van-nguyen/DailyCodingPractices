/*
 * This problem was asked by Goldman Sachs.
 *
 * You are given N identical eggs and access to a building with k floors.
 * Your task is to find the lowest floor that will cause an egg to break, if
 * dropped from that floor. Once an egg breaks, it cannot be dropped again.
 * If an egg breaks when dropped from the xth floor, you can assume it will
 * also break when dropped from any floor greater than x.
 *
 * Write an algorithm that finds the minimum number of trial drops it will
 * take, in the worst case, to identify this floor.
 *
 * For example, if N = 1 and k = 5, we will need to try dropping the egg at
 * every floor, beginning with the first, until we reach the fifth floor, so
 * our solution will be 5.
 */

export {};

/**
 * Turn the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be that
 * number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
 * drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
 * from is settled by this very drop:
 *
 *     f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
 *
 * The answer is the smallest m with f(m, eggs) >= floors. The count grows quickly, so m stays small: at most
 * `floors`, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
 * increasing m. (Having more eggs than floors never helps, so the row length is capped at `floors`;
 * this only avoids allocating a huge array for absurd egg counts.)
 *
 * Returns 0 for 0 floors. Throws an Error if eggs < 1 or floors < 0.
 *
 * Covered counts stay below 2 * floors + 1 before the loop stops, so plain numbers (< 2^53) are exact here
 * (Java used long).
 *
 * Time Complexity: O(eggs * m) where m is the answer (m <= floors)
 * Space Complexity: O(eggs)
 */
function minTrials(eggs: number, floors: number): number {
  if (eggs < 1 || floors < 0) {
    throw new Error("need at least one egg and a non-negative number of floors");
  }

  const usable: number = Math.max(1, Math.min(eggs, floors));
  const covered: number[] = new Array<number>(usable + 1).fill(0); // covered[e] = floors resolvable with the current m drops and e eggs
  let drops = 0;
  while (covered[usable] < floors) {
    drops++;
    for (let e = usable; e > 0; e--) {
      covered[e] = covered[e - 1] + covered[e] + 1;
    }
  }
  return drops;
}

/**
 * Independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop from and taking the
 * worse of (egg breaks, egg survives).
 */
function minTrialsClassic(eggs: number, floors: number): number {
  const table: number[][] = [];
  for (let e = 0; e <= eggs; e++) {
    table.push(new Array<number>(floors + 1).fill(0));
  }
  for (let f = 1; f <= floors; f++) {
    table[1][f] = f;
  }
  for (let e = 2; e <= eggs; e++) {
    for (let f = 1; f <= floors; f++) {
      let best = 2147483647;
      for (let x = 1; x <= f; x++) {
        best = Math.min(best, Math.max(table[e - 1][x - 1], table[e][f - x]));
      }
      table[e][f] = 1 + best;
    }
  }
  return eggs >= 1 ? table[eggs][floors] : 0;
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
  const cases: number[][] = [
    [1, 5, 5], // prompt example: linear search
    [1, 1, 1],
    [1, 100, 100],
    [2, 36, 8], // 1 + 2 + ... + 8 = 36
    [2, 100, 14], // the well-known answer
    [3, 14, 4],
    [2, 1, 1],
    [5, 0, 0],
    [10, 100, 7], // enough eggs for plain binary search: ceil(log2(101)) = 7
    [100, 1000, 10], // still binary search: ceil(log2(1001)) = 10
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = minTrials(c[0], c[1]);
    check(number, result === c[2], `eggs=${c[0]}, floors=${c[1]} | Expected: ${c[2]}, Got: ${result}`);
  }

  number++;
  let bad = "";
  for (let e = 1; e <= 5; e++) {
    for (let f = 0; f <= 30; f++) {
      if (minTrials(e, f) !== minTrialsClassic(e, f)) {
        bad += `(${e}, ${f}) `;
      }
    }
  }
  check(number, bad.length === 0, `eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: ${bad}`);

  number++;
  const big = minTrials(2, 1_000_000_000);
  const ok = (big * (big + 1)) / 2 >= 1_000_000_000 && 1_000_000_000 > ((big - 1) * big) / 2;
  check(number, ok, `two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: ${big}`);

  const invalid: number[][] = [
    [0, 5],
    [2, -1],
  ];
  for (const c of invalid) {
    number++;
    try {
      minTrials(c[0], c[1]);
      check(number, false, `eggs=${c[0]}, floors=${c[1]} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      check(number, e instanceof Error, `eggs=${c[0]}, floors=${c[1]} raises IllegalArgumentException`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
