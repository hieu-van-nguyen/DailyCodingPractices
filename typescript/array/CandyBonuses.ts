/*
 * This problem was asked by Atlassian.
 *
 * MegaCorp wants to give bonuses to its employees based on how many lines of
 * codes they have written. They would like to give the smallest positive
 * amount to each worker consistent with the constraint that if a developer
 * has written more lines of code than their neighbor, they should receive
 * more money.
 *
 * Given an array representing a line of seats of employees at MegaCorp,
 * determine how much each one should get paid.
 *
 * For example, given [10, 40, 200, 1000, 60, 30], you should return
 * [1, 2, 3, 4, 2, 1].
 */

export {};

/**
 * Returns the smallest positive pay for each worker such that anyone who wrote more lines than a neighbour
 * is paid more than that neighbour.
 *
 * Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
 * right: whoever wrote more than the person on their left gets one more than that person. Right to left:
 * whoever wrote more than the person on their right must also get more than that person, so take the
 * larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
 * and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
 * Equal neighbours impose no constraint.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function bonuses(linesOfCode: readonly number[]): number[] {
  const n = linesOfCode.length;
  const pay: number[] = new Array<number>(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (linesOfCode[i] > linesOfCode[i - 1]) {
      pay[i] = pay[i - 1] + 1;
    }
  }
  for (let i = n - 2; i >= 0; i--) {
    if (linesOfCode[i] > linesOfCode[i + 1]) {
      pay[i] = Math.max(pay[i], pay[i + 1] + 1);
    }
  }
  return pay;
}

/**
 * Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain.
 */
function bonusesByRelaxation(linesOfCode: readonly number[]): number[] {
  const n = linesOfCode.length;
  const pay: number[] = new Array<number>(n).fill(1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      for (let j = i - 1; j <= i + 1; j += 2) {
        if (j >= 0 && j < n && linesOfCode[i] > linesOfCode[j] && pay[i] <= pay[j]) {
          pay[i] = pay[j] + 1;
          changed = true;
        }
      }
    }
  }
  return pay;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function main(): void {
  const testCases: number[][][] = [
    [[10, 40, 200, 1000, 60, 30], [1, 2, 3, 4, 2, 1]],
    [[], []],
    [[5], [1]],
    [[1, 2, 3, 4], [1, 2, 3, 4]],
    [[4, 3, 2, 1], [4, 3, 2, 1]],
    [[5, 5, 5], [1, 1, 1]], // equal neighbours: no constraint
    [[1, 3, 2, 2, 1], [1, 2, 1, 2, 1]],
    [[1, 2, 2], [1, 2, 1]],
    [[3, 1, 2, 1, 3], [2, 1, 2, 1, 2]],
    [[1, 3, 4, 5, 2], [1, 2, 3, 4, 1]],
  ];

  let testNumber = 0;
  for (const testCase of testCases) {
    testNumber++;
    const result = bonuses(testCase[0]);
    check(testNumber, arraysEqual(result, testCase[1]), `lines=${fmt(testCase[0])}`
      + ` | Expected: ${fmt(testCase[1])}, Got: ${fmt(result)}`);
  }

  testNumber++;
  const rng = mulberry32(93);
  let bad = 0;
  let firstBad = "";
  for (let round = 0; round < 500; round++) {
    const lines: number[] = new Array<number>(nextInt(rng, 13)).fill(0);
    for (let i = 0; i < lines.length; i++) {
      lines[i] = nextInt(rng, 7);
    }
    const result = bonuses(lines);
    let valid = true;
    for (const p of result) {
      if (p < 1) {
        valid = false;
      }
    }
    for (let i = 0; i + 1 < lines.length; i++) {
      if (lines[i] > lines[i + 1]) {
        valid = valid && result[i] > result[i + 1];
      } else if (lines[i] < lines[i + 1]) {
        valid = valid && result[i] < result[i + 1];
      }
    }
    if (!arraysEqual(result, bonusesByRelaxation(lines)) || !valid) {
      if (bad === 0) {
        firstBad = fmt(lines);
      }
      bad++;
    }
  }
  check(testNumber, bad === 0,
    `500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: ${bad === 0 ? "[]" : firstBad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
