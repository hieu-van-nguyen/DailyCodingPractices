/*
 * This problem was asked by Google.
 *
 * The game of Nim is played as follows. Starting with three heaps, each
 * containing a variable number of items, two players take turns removing one
 * or more items from a single pile. The player who eventually is forced to
 * take the last stone loses. For example, if the initial heap sizes are 3, 4,
 * and 5, a game could be played as shown below:
 *
 *   A  |  B  |  C
 * -----------------
 *   3  |  4  |  5
 *   3  |  1  |  3
 *   3  |  1  |  3
 *   0  |  1  |  3
 *   0  |  1  |  0
 *   0  |  0  |  0
 *
 * In other words, to start, the first player takes three items from pile B.
 * The second player responds by removing two stones from pile C. The game
 * continues in this way until player one takes last stone and loses.
 *
 * Given a list of non-zero starting values [a, b, c], and assuming optimal
 * play, determine whether the first player has a forced win.
 */

export {};

/**
 * This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
 * Sprague-Grundy result with one exception:
 * - if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
 *   XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
 *   single-stone heaps);
 * - if every heap has at most one stone, the players are forced to alternate taking single stones, so the
 *   player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
 *   last stone).
 *
 * An all-empty position counts as a win for the player to move, because the previous player just took the
 * last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
 * heap size throws an Error (the Python non-integer checks have no counterpart here).
 *
 * Time Complexity: O(number of heaps)
 * Space Complexity: O(1)
 */
function firstPlayerWins(heaps: number[]): boolean {
  for (const h of heaps) {
    if (h < 0) {
      throw new Error("heap sizes must be non-negative integers");
    }
  }
  let allAtMostOne = true;
  let sum = 0; // Java long; heap sums stay far below 2^53
  for (const h of heaps) {
    if (h > 1) {
      allAtMostOne = false;
    }
    sum += h;
  }
  if (allAtMostOne) {
    return sum % 2 === 0;
  }
  let xor = 0;
  for (const h of heaps) {
    xor ^= h;
  }
  return xor !== 0;
}

/** Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored). */
function firstPlayerWinsBySearch(heaps: number[]): boolean {
  return wins(sortedKey(heaps), new Map<string, boolean>());
}

function sortedKey(heaps: number[]): number[] {
  return heaps.slice().sort((a, b) => a - b);
}

function wins(state: number[], memo: Map<string, boolean>): boolean {
  const memoKey = state.join(",");
  const cached = memo.get(memoKey);
  if (cached !== undefined) {
    return cached;
  }
  let result: boolean;
  let total = 0;
  for (const h of state) {
    total += h;
  }
  if (total === 0) {
    result = true; // the opponent just took the last stone
  } else {
    result = false;
    outer: for (let i = 0; i < state.length; i++) {
      const size = state[i];
      for (let take = 1; take <= size; take++) {
        const after = state.slice();
        after[i] = size - take;
        if (!wins(sortedKey(after), memo)) {
          result = true;
          break outer;
        }
      }
    }
  }
  memo.set(memoKey, result);
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(heaps: number[]): string {
  return `[${heaps.join(", ")}]`;
}

/** Calls `visit` for every heap vector of the given length with entries in [0, maxSize]. */
function forEachPosition(length: number, maxSize: number, visit: (heaps: number[]) => void): void {
  const heaps: number[] = new Array<number>(length).fill(0);
  while (true) {
    visit(heaps.slice());
    let i = length - 1;
    while (i >= 0 && heaps[i] === maxSize) {
      heaps[i] = 0;
      i--;
    }
    if (i < 0) {
      return;
    }
    heaps[i]++;
  }
}

function main(): void {
  const first = firstPlayerWins([3, 4, 5]);
  check(1, first, `the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: ${first}`);

  const testCases: [number[], boolean][] = [
    [[1], false], // forced to take the only (last) stone
    [[2], true], // take one, leaving the opponent the last stone
    [[1, 1], true], // take one; the opponent must take the last
    [[1, 1, 1], false],
    [[2, 2], false], // XOR 0
    [[1, 2], true],
    [[1, 1, 2], true], // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
    [[3, 3], false],
    [[1, 2, 3], false],
    [[4, 5, 6], true],
    [[7], true],
    [[2, 1, 1], true],
  ];
  let number = 1;
  for (const testCase of testCases) {
    number++;
    const heaps = testCase[0];
    const expected = testCase[1];
    const result = firstPlayerWins(heaps);
    const oracle = firstPlayerWinsBySearch(heaps);
    check(
      number,
      result === expected && oracle === expected,
      `heaps=${fmt(heaps)} | Expected: ${expected}, Got: ${result}, search says: ${oracle}`,
    );
  }

  number++;
  const bad: string[] = [];
  for (let count = 1; count < 5; count++) {
    forEachPosition(count, 4, (heaps) => {
      if (firstPlayerWins(heaps) !== firstPlayerWinsBySearch(heaps)) {
        bad.push(fmt(heaps));
      }
    });
  }
  check(
    number,
    bad.length === 0,
    `every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: [${bad.slice(0, 3).join(", ")}]`,
  );

  number++;
  const bad7: string[] = [];
  forEachPosition(7, 2, (heaps) => {
    if (firstPlayerWins(heaps) !== firstPlayerWinsBySearch(heaps)) {
      bad7.push(fmt(heaps));
    }
  });
  check(
    number,
    bad7.length === 0,
    "every position of 7 heaps of size 0-2, where the single-stone rule matters most" +
      ` | Bad: [${bad7.slice(0, 3).join(", ")}]`,
  );

  number++;
  const badOrder: string[] = [];
  for (const h of [[3, 4, 5], [1, 2, 3], [5, 5, 1], [0, 0, 6]]) {
    const reversed = h.slice().reverse();
    if (firstPlayerWins(h) !== firstPlayerWins(reversed)) {
      badOrder.push(fmt(h));
    }
  }
  check(number, badOrder.length === 0, `the order of the heaps does not matter | Bad: [${badOrder.join(", ")}]`);

  // Python checks that negative, fractional and non-numeric sizes raise ValueError; the number[] type rules
  // out the latter two, so only the negative sizes are checked here (-2147483648 is Integer.MIN_VALUE).
  number++;
  const errors: string[] = [];
  for (const heaps of [[-1, 2], [2, -1], [-2147483648]]) {
    try {
      firstPlayerWins(heaps);
      errors.push(fmt(heaps));
    } catch (e: unknown) {
      // expected
    }
  }
  check(number, errors.length === 0, `negative sizes raise an Error | Accepted: [${errors.join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
