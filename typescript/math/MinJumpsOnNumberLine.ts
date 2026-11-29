/*
 * This problem was asked by Flipkart.
 *
 * Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
 *
 * On the ith jump, you may move exactly i places to the left or right.
 *
 * Find a path with the fewest number of jumps required to get from 0 to N.
 */

export {};

const LONG_MIN = -9223372036854775808n;

function absBig(x: bigint): bigint {
  return x < 0n ? -x : x;
}

/**
 * Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
 * from 0 to n.
 * 1. Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
 *    the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
 *    values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.
 * 2. So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
 *    jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
 *    and a k with the wrong parity cannot hit it exactly).
 * 3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
 *    j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
 *    (every value from 0 to the full sum is a subset sum).
 *
 * A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. Long.MIN_VALUE (and any
 * value outside the 64-bit range) is rejected with an Error (its absolute value does not fit in a long; the
 * Python "n must be an integer" type check has no counterpart here). n and the path use bigint to mirror
 * Java's 64-bit long. The returned path has about sqrt(2|n|) entries, so |n| must be small enough for that
 * array to fit in memory.
 *
 * Time Complexity: O(sqrt(|n|))
 * Space Complexity: O(sqrt(|n|)) for the path
 */
function minJumpPath(n: bigint): bigint[] {
  if (n === LONG_MIN || BigInt.asIntN(64, n) !== n) {
    throw new Error("n must be an integer with a representable absolute value");
  }
  const target = absBig(n);
  let k = 0;
  let total = 0n;
  while (total < target || (total - target) % 2n !== 0n) {
    k++;
    total += BigInt(k);
  }
  let flip = (total - target) / 2n;
  const jumps: bigint[] = new Array<bigint>(k).fill(0n); // jumps[i] is jump number i + 1
  for (let size = k; size >= 1; size--) {
    const big = BigInt(size);
    if (big <= flip) {
      flip -= big;
      jumps[size - 1] = -big;
    } else {
      jumps[size - 1] = big;
    }
  }
  if (n < 0n) {
    for (let i = 0; i < k; i++) {
      jumps[i] = -jumps[i];
    }
  }
  return jumps;
}

/** Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps. */
function minJumpCountByBfs(n: bigint): number {
  let positions = new Set<bigint>([0n]);
  let jumps = 0;
  while (!positions.has(n)) {
    jumps++;
    const step = BigInt(jumps);
    const next = new Set<bigint>();
    for (const p of positions) {
      next.add(p + step);
      next.add(p - step);
    }
    positions = next;
  }
  return jumps;
}

function isValidPath(path: bigint[], n: bigint): boolean {
  let sum = 0n;
  for (let i = 0; i < path.length; i++) {
    if (absBig(path[i]) !== BigInt(i + 1)) {
      return false;
    }
    sum += path[i];
  }
  return sum === n;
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
  const testCases: [bigint, number][] = [
    [0n, 0], [1n, 1], [2n, 3], [3n, 2], [4n, 3], [5n, 5], [6n, 3], [7n, 5], [8n, 4], [9n, 5], [10n, 4],
    [-3n, 2], [-7n, 5],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    const path = minJumpPath(n);
    const valid = isValidPath(path, n);
    check(
      number,
      path.length === testCase[1] && path.length === minJumpCountByBfs(absBig(n)) && valid,
      `N=${n} | Expected ${testCase[1]} jumps, Got: [${path.join(", ")}]`,
    );
  }

  number++;
  const bad: bigint[] = [];
  for (let n = -120n; n <= 120n; n++) {
    const path = minJumpPath(n);
    if (!isValidPath(path, n) || path.length !== minJumpCountByBfs(absBig(n))) {
      bad.push(n);
    }
  }
  check(
    number,
    bad.length === 0,
    "every N from -120 to 120: a valid path (jump i has size i, total is N) with the " +
      `fewest jumps found by breadth-first search | Bad: [${bad.slice(0, 5).join(", ")}]`,
  );

  number++;
  const big = 1_000_000_000_000n + 7n;
  const bigPath = minJumpPath(big);
  check(
    number,
    isValidPath(bigPath, big) && bigPath.length < 1_500_000,
    `N = 10^12 + 7 in O(sqrt N) steps: ${bigPath.length} jumps, valid`,
  );

  // Python checks that non-integers (2.5, "3", None, True) raise ValueError; the type system rules those
  // out, so the nearest meaningful check is the one unrepresentable long value.
  number++;
  let raised = false;
  try {
    minJumpPath(LONG_MIN);
  } catch (e: unknown) {
    raised = true;
  }
  check(number, raised, "Long.MIN_VALUE (absolute value not representable) raises an Error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
