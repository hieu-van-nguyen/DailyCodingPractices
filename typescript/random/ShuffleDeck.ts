/*
 * This problem was asked by Facebook.
 *
 * Given a function that generates perfectly random numbers between 1 and k
 * (inclusive), where k is an input, write a function that shuffles a deck
 * of cards represented as an array using only swaps.
 *
 * It should run in O(N) time.
 *
 * Hint: Make sure each one of the 52! permutations of the deck is equally
 * likely.
 */

export {};

/** Returns a perfectly random integer in [1, k], inclusive. */
function randK(k: number): number {
  return Math.floor(Math.random() * k) + 1;
}

/**
 * Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly random index in
 * [0, i] (via randKFn(i + 1), which returns 1..i+1) and swap it into position i. Each of the n!
 * orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
 * Shuffles the deck in place and returns the same array; randKFn defaults to randK.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) extra (shuffles in place)
 */
function shuffle<T>(deck: T[], randKFn: (k: number) => number = randK): T[] {
  const n = deck.length;
  for (let i = n - 1; i > 0; i--) {
    const j = randKFn(i + 1) - 1;
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(values: readonly number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  // Deterministic trace on deck=[1,2,3,4]:
  //   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
  //   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
  //   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
  const fixedSequence = [4, 1, 2];
  let position = 0;
  const fakeRandK = (_k: number): number => fixedSequence[position++];
  const deck = [1, 2, 3, 4];
  const result = shuffle(deck, fakeRandK);
  const expected = [3, 2, 1, 4];
  check(1, sameList(result, expected), `Deterministic sequence | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  // Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
  const original: number[] = [];
  for (let i = 1; i <= 52; i++) {
    original.push(i);
  }
  const shuffled = shuffle([...original]);
  const sorted = [...shuffled].sort((a, b) => a - b);
  check(2, sameList(sorted, original), "52-card shuffle is a permutation of the original deck");

  // Edge cases: empty and single-element decks are no-ops.
  const emptyResult = shuffle<number>([]);
  check(3, emptyResult.length === 0, `Empty deck | Expected: [], Got: ${fmt(emptyResult)}`);

  const singleResult = shuffle([7]);
  check(4, sameList(singleResult, [7]), `Single-card deck | Expected: [7], Got: ${fmt(singleResult)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
