/*
 * This problem was asked by Twitter.
 *
 * A permutation can be specified by an array P, where P[i] represents the
 * location of the element at i in the permutation. For example, [2, 1, 0]
 * represents the permutation where elements at the index 0 and 2 are
 * swapped.
 *
 * Given an array and a permutation, apply the permutation to the array. For
 * example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
 * return ["c", "b", "a"]
 */

export {};

/**
 * Applies the permutation to the items and returns a new list.
 *
 * Reading: permutation[i] is the NEW position of the element currently at index i, so
 * result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
 * distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
 * with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
 * The wording "location of the element at i" supports the reading used here.)
 *
 * The input list is not modified. Throws Error if the lengths differ or the
 * permutation is not a rearrangement of 0..n-1.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function applyPermutation<T>(items: readonly T[], permutation: readonly number[]): T[] {
  const n = items.length;
  if (permutation.length !== n || !isRearrangement(permutation)) {
    throw new Error("permutation must contain each index 0..n-1 exactly once");
  }

  const result: T[] = new Array<T>(n);
  for (let i = 0; i < n; i++) {
    result[permutation[i]] = items[i];
  }
  return result;
}

function isRearrangement(permutation: readonly number[]): boolean {
  const seen: boolean[] = new Array<boolean>(permutation.length).fill(false);
  for (const destination of permutation) {
    if (destination < 0 || destination >= permutation.length || seen[destination]) {
      return false;
    }
    seen[destination] = true;
  }
  return true;
}

/**
 * The permutation that undoes `permutation`: inverse[permutation[i]] = i.
 */
function invertPermutation(permutation: readonly number[]): number[] {
  const inverse: number[] = new Array<number>(permutation.length).fill(0);
  for (let i = 0; i < permutation.length; i++) {
    inverse[permutation[i]] = i;
  }
  return inverse;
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

/** Collections.shuffle algorithm (Fisher-Yates from the end). */
function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length; i > 1; i--) {
    const j = nextInt(rng, i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

function listEquals<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function main(): void {
  let result: string[] = applyPermutation(["a", "b", "c"], [2, 1, 0]);
  check(1, listEquals(result, ["c", "b", "a"]), `prompt example | Expected: [c, b, a], Got: ${fmt(result)}`);

  result = applyPermutation(["a", "b", "c"], [1, 2, 0]);
  check(2, listEquals(result, ["c", "a", "b"]),
    `a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: ${fmt(result)}`);

  check(3, applyPermutation([], []).length === 0, "empty");
  check(4, listEquals(applyPermutation([5, 6, 7], [0, 1, 2]), [5, 6, 7]), "identity permutation");

  const letters: string[] = ["w", "x", "y", "z"];
  const permutation: number[] = [3, 0, 2, 1];
  const ok = listEquals(applyPermutation(applyPermutation(letters, permutation), invertPermutation(permutation)), letters);
  check(5, ok, "the inverse permutation restores the original");

  const source: string[] = ["a", "b", "c"];
  applyPermutation(source, [2, 1, 0]);
  check(6, listEquals(source, ["a", "b", "c"]), "input is not modified");

  const badItems: number[][] = [[1, 2, 3], [1, 2, 3], [1, 2]];
  const badPermutations: number[][] = [[0, 0, 1], [0, 1], [1, 2]];
  for (let c = 0; c < badItems.length; c++) {
    const number = 7 + c;
    const items: number[] = [...badItems[c]];
    const bad = fmt(badPermutations[c]);
    try {
      applyPermutation(items, badPermutations[c]);
      check(number, false, `invalid permutation ${bad} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      check(number, e instanceof Error, `invalid permutation ${bad} raises IllegalArgumentException`);
    }
  }

  const rng = mulberry32(32);
  let badCount = 0;
  let firstBad = "[]";
  for (let round = 0; round < 200; round++) {
    const n = nextInt(rng, 10);
    const items: number[] = [];
    const order: number[] = [];
    for (let i = 0; i < n; i++) {
      items.push(nextInt(rng, 100));
      order.push(i);
    }
    shuffle(order, rng);
    const p: number[] = order.slice();
    const placed = applyPermutation(items, p);
    let good = true;
    for (let i = 0; i < n; i++) {
      if (placed[p[i]] !== items[i]) {
        good = false;
      }
    }
    if (!good) {
      if (badCount === 0) {
        firstBad = `${fmt(items)} with ${fmt(p)}`;
      }
      badCount++;
    }
  }
  check(10, badCount === 0,
    `200 seeded random permutations place every element where P says | Bad: ${badCount === 0 ? "[]" : firstBad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
