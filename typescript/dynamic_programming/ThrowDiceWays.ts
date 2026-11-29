/*
 * This problem was asked by Spotify.
 *
 * Write a function, throwDice(N, faces, total), that determines how many
 * ways it is possible to throw N dice with some number of faces each to get a
 * specific total.
 *
 * For example, throwDice(3, 6, 7) should equal 15
 */

export {};

/**
 * Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is what
 * gives 15 for three six-sided dice summing to 7.
 *
 * DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
 * value 1..faces, so
 *
 *     new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
 *
 * a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed,
 * so one die costs O(total) rather than O(total * faces). Sums above `total` are never needed and are
 * not stored. The counts are bigints because they grow like faces^n (the tests use 6^60).
 *
 * n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Throws
 * Error for negative n or faces; a negative total has 0 ways. The table holds total + 1
 * entries, so total must fit an array length.
 *
 * Time Complexity: O(n * total)
 * Space Complexity: O(total)
 */
function throwDice(n: number, faces: number, total: number): bigint {
  if (n < 0 || faces < 0) {
    throw new IllegalArgumentError("n and faces must not be negative");
  }
  if (total < 0) {
    return 0n;
  }

  let ways: bigint[] = new Array<bigint>(total + 1).fill(0n);
  ways[0] = 1n;
  for (let die = 0; die < n; die++) {
    const next: bigint[] = new Array<bigint>(total + 1).fill(0n);
    let window = 0n; // sum of ways[t - faces .. t - 1]
    for (let t = 0; t <= total; t++) {
      next[t] = window;
      window += ways[t];
      if (t - faces >= 0) {
        window -= ways[t - faces];
      }
    }
    ways = next;
  }
  return ways[total];
}

/** Independent oracle: enumerate every outcome (a plain recursion over the dice). */
function throwDiceBruteForce(n: number, faces: number, total: number): number {
  if (n === 0) {
    return total === 0 ? 1 : 0;
  }
  let count = 0;
  for (let face = 1; face <= faces; face++) {
    count += throwDiceBruteForce(n - 1, faces, total - face);
  }
  return count;
}

/** Thrown for invalid arguments (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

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
    [3, 6, 7],
    [2, 6, 7],
    [1, 6, 3],
    [1, 6, 7],
    [2, 6, 12],
    [2, 6, 13],
    [3, 6, 10],
    [3, 6, 3],
    [3, 6, 18],
    [3, 6, 2],
    [4, 6, 14],
    [2, 2, 3],
    [5, 1, 5],
    [0, 6, 0],
    [0, 6, 1],
    [3, 0, 0],
    [2, 6, -1],
  ];
  const expecteds = [15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0];
  let number = 0;
  for (let i = 0; i < cases.length; i++) {
    number++;
    const result = throwDice(cases[i][0], cases[i][1], cases[i][2]);
    check(
      number,
      result === BigInt(expecteds[i]),
      `throwDice(${cases[i][0]}, ${cases[i][1]}, ${cases[i][2]}) | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  number++;
  let bad: string[] = [];
  for (let n = 0; n < 5; n++) {
    for (let faces = 0; faces < 6; faces++) {
      for (let total = -1; total < 27; total++) {
        if (throwDice(n, faces, total) !== BigInt(throwDiceBruteForce(n, faces, total))) {
          bad.push(`(${n}, ${faces}, ${total})`);
        }
      }
    }
  }
  check(
    number,
    bad.length === 0,
    `n 0..4, faces 0..5, every total: matches full enumeration | Bad: [${bad.slice(0, 3).join(", ")}]`,
  );

  number++;
  bad = [];
  for (let n = 1; n < 7; n++) {
    for (let faces = 1; faces < 8; faces++) {
      for (let total = 0; total < n * faces + 3; total++) {
        if (throwDice(n, faces, total) !== throwDice(n, faces, n * (faces + 1) - total)) {
          bad.push(`(${n}, ${faces}, ${total})`);
        }
      }
    }
  }
  check(
    number,
    bad.length === 0,
    `symmetry: total t and N*(faces+1) - t have equally many ways | Bad: [${bad.slice(0, 3).join(", ")}]`,
  );

  number++;
  const n = 60;
  const faces = 6;
  let everything = 0n;
  for (let total = 0; total <= n * faces; total++) {
    everything += throwDice(n, faces, total);
  }
  check(number, everything === BigInt(faces) ** BigInt(n), "60 dice: counts over all totals add up to exactly 6^60");

  number++;
  const invalidArgs: number[][] = [
    [-1, 6, 3],
    [2, -1, 3],
  ];
  for (const args2 of invalidArgs) {
    const label = `(${args2[0]}, ${args2[1]}, ${args2[2]})`;
    try {
      throwDice(args2[0], args2[1], args2[2]);
      check(number, false, `${label} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        throw e;
      }
      check(number, true, `${label} raises IllegalArgumentException`);
    }
    number++;
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
