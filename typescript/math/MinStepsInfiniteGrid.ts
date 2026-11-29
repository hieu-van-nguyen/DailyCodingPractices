/*
 * This problem was asked by Google.
 *
 * You are in an infinite 2D grid where you can move in any of the 8
 * directions:
 *
 * (x,y) to
 *    (x+1, y),
 *    (x - 1, y),
 *    (x, y+1),
 *    (x, y-1),
 *    (x-1, y-1),
 *    (x+1,y+1),
 *    (x-1,y+1),
 *    (x+1,y-1)
 *
 * You are given a sequence of points and the order in which you need to
 * cover the points. Give the minimum number of steps in which you can
 * achieve it. You start from the first point.
 *
 * Example:
 *
 * Input: [(0, 0), (1, 1), (1, 2)]
 * Output: 2
 *
 * It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
 * move from (1, 1) to (1, 2).
 */

export {};

/**
 * With diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
 * max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
 * then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
 * obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
 * no steps. Each point is an [x, y] pair (otherwise Error); the total is checked so it cannot silently
 * exceed the exactly-representable integer range (the Java long uses Math.addExact; here every value is a
 * number kept below 2^53 and an overflow check throws RangeError).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function minSteps(points: number[][]): number {
  let total = 0;
  for (const point of points) {
    if (point === null || point === undefined || point.length !== 2) {
      throw new Error("each point must be an [x, y] pair");
    }
  }
  for (let i = 1; i < points.length; i++) {
    const dx = Math.abs(points[i][0] - points[i - 1][0]);
    const dy = Math.abs(points[i][1] - points[i - 1][1]);
    total += Math.max(dx, dy);
    if (!Number.isSafeInteger(total)) {
      throw new RangeError("overflow");
    }
  }
  return total;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.deepToString style, e.g. [[0, 0], [1, 1]]. */
function deepToString(points: number[][]): string {
  return `[${points.map((p) => `[${p.join(", ")}]`).join(", ")}]`;
}

function main(): void {
  const inputs: number[][][] = [
    [[0, 0], [1, 1], [1, 2]],
    [],
    [[3, 4]],
    [[0, 0], [0, 0]], // repeated point costs nothing
    [[0, 0], [3, 3]], // pure diagonal
    [[0, 0], [5, 2]], // diagonal then straight
    [[0, 0], [-4, 7]], // negative coordinates
    [[0, 0], [2, 1], [-1, -3], [0, 0]], // revisiting the start
  ];
  const expecteds: number[] = [2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3];

  for (let i = 0; i < inputs.length; i++) {
    const result = minSteps(inputs[i]);
    check(i + 1, result === expecteds[i], `points=${deepToString(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
