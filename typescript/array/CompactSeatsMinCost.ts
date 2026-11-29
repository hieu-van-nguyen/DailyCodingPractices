/*
 * This problem was asked by Walmart Labs.
 *
 * There are M people sitting in a row of N seats, where M < N. Your task is
 * to redistribute people such that there are no gaps between any of them,
 * while keeping overall movement to a minimum.
 *
 * For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
 * 1], where 0 represents an empty seat and 1 represents a person. In this
 * case, one solution would be to place the person on the right in the fourth
 * seat. We can consider the cost of a solution to be the sum of the absolute
 * distance each person must move, so that the cost here would be five.
 *
 * Given an input such as the one above, return the lowest possible cost of
 * moving people to remove all gaps.
 */

export {};

/**
 * Returns the lowest total distance people must move so that nobody has a gap between them.
 *
 * The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
 * other never helps (swapping two people who cross can only shorten the total distance), so the i-th
 * person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
 * q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
 * classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
 * which keeps the block inside the row.
 *
 * `seats` holds 0s and 1s (Error otherwise). With nobody seated the cost is 0.
 * The cost is a number (every value stays far below 2^53, so no bigint needed).
 *
 * Time Complexity: O(N)
 * Space Complexity: O(M)
 */
function minMoveCost(seats: readonly number[]): number {
  const shifted = shiftedPositions(seats);
  if (shifted.length === 0) {
    return 0;
  }
  const median = shifted[Math.trunc(shifted.length / 2)]; // the q_i are already sorted
  let cost = 0;
  for (const q of shifted) {
    cost += Math.abs(q - median);
  }
  return cost;
}

/**
 * One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
 */
function compactedArrangement(seats: readonly number[]): number[] {
  const shifted = shiftedPositions(seats);
  if (shifted.length === 0) {
    return seats.slice();
  }
  const start = shifted[Math.trunc(shifted.length / 2)];
  const arrangement: number[] = new Array<number>(seats.length).fill(0);
  for (let index = 0; index < shifted.length; index++) {
    arrangement[start + index] = 1;
  }
  return arrangement;
}

/** The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row. */
function shiftedPositions(seats: readonly number[]): number[] {
  let people = 0;
  for (const seat of seats) {
    if (seat !== 0 && seat !== 1) {
      throw new Error("seats must be 0 or 1");
    }
    people += seat;
  }
  const shifted: number[] = new Array<number>(people).fill(0);
  let index = 0;
  for (let position = 0; position < seats.length; position++) {
    if (seats[position] === 1) {
      shifted[index] = position - index;
      index++;
    }
  }
  return shifted;
}

/**
 * Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
 * block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
 */
function minMoveCostByAssignment(seats: readonly number[]): number {
  let m = 0;
  for (const seat of seats) {
    m += seat;
  }
  const n = seats.length;
  if (m === 0) {
    return 0;
  }
  const people: number[] = [];
  for (let i = 0; i < n; i++) {
    if (seats[i] === 1) {
      people.push(i);
    }
  }
  let best = Infinity; // stands in for Long.MAX_VALUE
  for (let start = 0; start <= n - m; start++) {
    best = Math.min(best, cheapestAssignment(people, start, 0, new Array<boolean>(m).fill(false)));
  }
  return best;
}

/** Cheapest way to send people[index..] to the still-unused slots of the block that starts at `start`. */
function cheapestAssignment(people: readonly number[], start: number, index: number, used: boolean[]): number {
  if (index === people.length) {
    return 0;
  }
  let best = Infinity;
  for (let slot = 0; slot < people.length; slot++) {
    if (!used[slot]) {
      used[slot] = true;
      const rest = cheapestAssignment(people, start, index + 1, used);
      used[slot] = false;
      best = Math.min(best, Math.abs(people[index] - (start + slot)) + rest);
    }
  }
  return best;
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

function occupied(row: readonly number[]): number[] {
  const spots: number[] = [];
  for (let i = 0; i < row.length; i++) {
    if (row[i] === 1) {
      spots.push(i);
    }
  }
  return spots;
}

function gapFree(spots: readonly number[]): boolean {
  return spots.length === 0 || spots[spots.length - 1] - spots[0] === spots.length - 1;
}

function totalMovement(people: readonly number[], spots: readonly number[]): number {
  let moved = 0;
  for (let i = 0; i < Math.min(people.length, spots.length); i++) {
    moved += Math.abs(people[i] - spots[i]);
  }
  return moved;
}

function main(): void {
  const seats: number[] = [0, 1, 1, 0, 1, 0, 0, 0, 1];
  const result = minMoveCost(seats);
  check(1, result === 5, `prompt example | Expected: 5, Got: ${result}`);

  const arrangement = compactedArrangement(seats);
  const positions = occupied(arrangement);
  const moved = totalMovement(occupied(seats), positions);
  check(2, gapFree(positions) && positions.length === 4 && moved === 5,
    `the arrangement returned is gap-free, has everyone, and costs 5 | Got: ${fmt(arrangement)}`);

  const rows: number[][] = [[], [0, 0, 0], [1, 0, 0], [1, 1, 1, 0], // already together
    [0, 1, 1, 0], [1, 0, 1], [1, 0, 0, 1], [1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 0, 1], [1, 0, 0, 1, 0, 0, 1]];
  const expectedCosts: number[] = [0, 0, 0, 0, 0, 1, 2, 4, 4, 4];
  let testNumber = 2;
  for (let i = 0; i < rows.length; i++) {
    testNumber++;
    const got = minMoveCost(rows[i]);
    const oracle = minMoveCostByAssignment(rows[i]);
    check(testNumber, got === expectedCosts[i] && expectedCosts[i] === oracle, `seats=${fmt(rows[i])}`
      + ` | Expected: ${expectedCosts[i]}, Got: ${got}, exhaustive: ${oracle}`);
  }

  testNumber++;
  const rng = mulberry32(124);
  let bad = 0;
  let firstBad = "[]";
  for (let round = 0; round < 800; round++) {
    const row: number[] = new Array<number>(nextInt(rng, 10)).fill(0);
    for (let i = 0; i < row.length; i++) {
      row[i] = nextInt(rng, 2);
    }
    const cost = minMoveCost(row);
    const people = occupied(row);
    const spots = occupied(compactedArrangement(row));
    if (cost !== minMoveCostByAssignment(row) || spots.length !== people.length || !gapFree(spots)
      || totalMovement(people, spots) !== cost) {
      if (bad === 0) {
        firstBad = fmt(row);
      }
      bad++;
    }
  }
  check(testNumber, bad === 0,
    `800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: ${bad === 0 ? "[]" : firstBad}`);

  testNumber++;
  try {
    minMoveCost([1, 2, 0]);
    check(testNumber, false, "seat value 2 | Expected: IllegalArgumentException");
  } catch (e: unknown) {
    check(testNumber, e instanceof Error, "values other than 0 and 1 raise IllegalArgumentException");
  }

  testNumber++;
  const big: number[] = new Array<number>(100_000).fill(0);
  for (let i = 0; i < big.length; i += 2) {
    big[i] = 1;
  }
  let expectedBig = 0; // the q_i are 0, 1, 2, ..., 49999 here
  for (let q = 0; q < 50_000; q++) {
    expectedBig += Math.abs(q - 25_000);
  }
  const bigCost = minMoveCost(big);
  check(testNumber, bigCost === expectedBig, `100000 seats are handled in linear time (cost ${bigCost})`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
