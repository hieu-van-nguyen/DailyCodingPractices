/*
 * The Tower of Hanoi is a puzzle game with three rods and n disks, each a
 * different size.
 *
 * All the disks start off on the first rod in a stack. They are ordered by
 * size, with the largest disk on the bottom and the smallest one at the
 * top.
 *
 * The goal of this puzzle is to move all the disks from the first rod to
 * the last rod while following these rules:
 *
 * - You can only move one disk at a time.
 * - A move consists of taking the uppermost disk from one of the stacks
 *   and placing it on top of another stack.
 * - You cannot place a larger disk on top of a smaller disk.
 *
 * Write a function that prints out all the steps necessary to complete the
 * Tower of Hanoi. You should assume that the rods are numbered, with the
 * first rod being 1, the second (auxiliary) rod being 2, and the last
 * (goal) rod being 3.
 *
 * For example, with n = 3, we can do this in 7 moves:
 *
 * Move 1 to 3
 * Move 1 to 2
 * Move 3 to 2
 * Move 1 to 3
 * Move 2 to 1
 * Move 2 to 3
 * Move 1 to 3
 */

export {};

/** A single move as [fromRod, toRod]. */
type Move = [number, number];

/**
 * Moves n disks from rod `source` (default 1) to rod `target` (default 3) using rod `auxiliary` (default 2) as the
 * auxiliary rod; each move is [fromRod, toRod].
 *
 * Divide and conquer: to move n disks from source to target, first move the top n - 1 disks out of the way
 * onto the auxiliary rod, move the largest disk straight to the target, then move the n - 1 disks from the
 * auxiliary rod onto the target. Each level makes two recursive calls, so the total is 2^n - 1 moves, which
 * is the proven minimum.
 *
 * Returns the moves as [fromRod, toRod] pairs. Throws an `Error` if n is negative.
 * The move list holds 2^n - 1 entries, so n is limited by memory (n up to about 25 is comfortable).
 *
 * Time Complexity: O(2^n)
 * Space Complexity: O(n) recursion depth (plus the output)
 */
function hanoiMoves(n: number, source: number = 1, auxiliary: number = 2, target: number = 3): Move[] {
  if (n < 0) {
    throw new Error("n must be non-negative");
  }
  const moves: Move[] = [];
  collect(n, source, auxiliary, target, moves);
  return moves;
}

function collect(n: number, source: number, auxiliary: number, target: number, moves: Move[]): void {
  if (n === 0) {
    return;
  }
  collect(n - 1, source, target, auxiliary, moves);
  moves.push([source, target]);
  collect(n - 1, auxiliary, source, target, moves);
}

/** Prints one line "Move X to Y" per step (through `log`, console.log by default). */
function printHanoi(n: number, log: (s: string) => void = console.log): void {
  for (const move of hanoiMoves(n)) {
    log(`Move ${move[0]} to ${move[1]}`);
  }
}

/**
 * Independent check: replay the moves on real stacks (rods 1..3, disks 1..n with the largest at the bottom)
 * and verify every rule, ending with all disks on rod 3.
 */
function isValidSolution(n: number, moves: Move[]): boolean {
  const rods: number[][] = [[], [], [], []]; // index 0 unused; the end of each array is the top of the stack
  for (let disk = n; disk >= 1; disk--) {
    rods[1].push(disk);
  }
  for (const move of moves) {
    const from = rods[move[0]];
    const to = rods[move[1]];
    if (from === undefined || to === undefined || from.length === 0) {
      return false;
    }
    const disk = from[from.length - 1];
    if (to.length > 0 && to[to.length - 1] < disk) {
      return false;
    }
    to.push(from.pop() as number);
  }
  if (rods[1].length !== 0 || rods[2].length !== 0 || rods[3].length !== n) {
    return false;
  }
  let expectedTop = 1;
  for (let i = rods[3].length - 1; i >= 0; i--) { // from the top of the stack downwards
    if (rods[3][i] !== expectedTop++) {
      return false;
    }
  }
  return true;
}

function show(moves: Move[]): string {
  return "[" + moves.map((m) => `(${m[0]}, ${m[1]})`).join(", ") + "]";
}

function sameMoves(actual: Move[], expected: Move[]): boolean {
  if (actual.length !== expected.length) {
    return false;
  }
  for (let i = 0; i < expected.length; i++) {
    if (actual[i][0] !== expected[i][0] || actual[i][1] !== expected[i][1]) {
      return false;
    }
  }
  return true;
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
  const expected3: Move[] = [[1, 3], [1, 2], [3, 2], [1, 3], [2, 1], [2, 3], [1, 3]];
  let result = hanoiMoves(3);
  check(1, sameMoves(result, expected3), `n=3 matches the prompt | Got: ${show(result)}`);

  result = hanoiMoves(1);
  check(2, sameMoves(result, [[1, 3]]), `n=1 | Expected: [(1, 3)], Got: ${show(result)}`);

  result = hanoiMoves(0);
  check(3, result.length === 0, `n=0 | Expected: [], Got: ${show(result)}`);

  const count = hanoiMoves(10).length;
  check(4, count === 1023, `n=10 needs 2^10 - 1 moves | Expected: 1023, Got: ${count}`);

  // System.out capture -> inject a log function.
  const lines: string[] = [];
  printHanoi(3, (s) => lines.push(s));
  const printed = lines.map((l) => l + "\n").join("");
  const expectedText = "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n";
  check(5, printed === expectedText, `printed output matches the prompt | Got: ${printed.replaceAll("\n", "\\n")}`);

  const valid = isValidSolution(5, hanoiMoves(5));
  check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3");

  let countsOk = true;
  for (let i = 1; i < 9; i++) {
    countsOk = countsOk && hanoiMoves(i).length === (1 << i) - 1;
  }
  check(7, countsOk, "move count is 2^n - 1 for n = 1..8");

  let threw = false;
  try {
    hanoiMoves(-1);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(8, threw, "n=-1 raises IllegalArgumentException");

  // Java-only: the rods can be renamed; the replay oracle also rejects a corrupted solution.
  const renamed = hanoiMoves(2, 3, 2, 1);
  const renamedOk = sameMoves(renamed, [[3, 2], [3, 1], [2, 1]]);
  const broken = hanoiMoves(3);
  const first = broken[0];
  broken[0] = [first[1], first[0]]; // moves from the empty rod 3
  check(9, renamedOk && !isValidSolution(3, broken) && !isValidSolution(3, hanoiMoves(2)),
    "custom rod numbering works and the replay check rejects corrupted or incomplete solutions");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
