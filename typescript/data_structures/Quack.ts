/*
 * This problem was asked by Google.
 *
 * A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
 *
 * push(x): add a new item x to the left end of the list
 * pop(): remove and return the item on the left end of the list
 * pull(): remove the item on the right end of the list.
 * Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)
 */

export {};

class NoSuchElementError extends Error {}

/**
 * Read as a list from left to right, the quack is: left stack (top = left end), then right stack
 * (bottom -> top = left -> right). push and pop work on the left stack, pull on the right stack, so each is O(1)
 * while its stack has items. When one side runs dry, the third (helper) stack lets us rebalance using only stack
 * moves (pop one, push onto another) and a few integer counters (O(1) extra memory): all the items are on the
 * other stack, and we deal the half of them nearest the empty end across to the empty stack, lifting the other
 * half out of the way onto the helper and back. After that both sides hold about half, so at least n/2 cheap
 * operations must happen before the next rebalance of that size: the O(n) rebalance is paid for by those
 * operations, giving O(1) amortised cost (potential = | left size - right size |). The helper is empty between
 * operations.
 *
 * pull returns the removed item too (the prompt only says to remove it). pop or pull on an empty quack throws
 * NoSuchElementError (the Python IndexError). Items may be null (the stacks are arrays used only
 * at their end).
 *
 * Time Complexity: O(1) amortised for push, pop and pull
 * Space Complexity: O(n) for the items, O(1) beyond the three stacks
 */
class Quack<T> {
  private readonly left: T[] = [];
  private readonly right: T[] = [];
  private readonly helper: T[] = [];
  private moveCount = 0; // element transfers, to measure the amortised cost (a JS count, far below 2^53)

  private move(source: T[], target: T[]): void {
    target.push(source.pop() as T);
    this.moveCount++;
  }

  /** Adds a new item to the left end of the list. */
  push(item: T): void {
    this.left.push(item);
  }

  /** Removes and returns the item on the left end of the list. */
  pop(): T {
    if (this.left.length === 0) {
      if (this.right.length === 0) {
        throw new NoSuchElementError("pop from an empty quack");
      }
      this.rebalance(this.right, this.left);
    }
    return this.left.pop() as T;
  }

  /** Removes and returns the item on the right end of the list. */
  pull(): T {
    if (this.right.length === 0) {
      if (this.left.length === 0) {
        throw new NoSuchElementError("pull from an empty quack");
      }
      this.rebalance(this.left, this.right);
    }
    return this.right.pop() as T;
  }

  /**
   * Move the half of `full` that is nearest to the empty side onto `empty`, keeping the order of
   * everything. In `full` that half is the BOTTOM part, because the empty side's end of the list is at
   * the bottom of the full stack.
   */
  private rebalance(full: T[], empty: T[]): void {
    const n = full.length;
    const keepTop = Math.trunc(n / 2); // items staying in `full` (the far half)
    for (let i = 0; i < keepTop; i++) {
      this.move(full, this.helper); // lift the far half out of the way
    }
    while (full.length > 0) {
      this.move(full, empty); // deal the near half across (this reverses it, as needed)
    }
    while (this.helper.length > 0) {
      this.move(this.helper, full); // put the far half back, order restored
    }
  }

  /** Number of items. */
  size(): number {
    return this.left.length + this.right.length;
  }

  /** Number of element transfers between stacks so far (for measuring the amortised cost). */
  moves(): number {
    return this.moveCount;
  }

  /** For tests: the helper stack must be empty between operations. */
  helperIsEmpty(): boolean {
    return this.helper.length === 0;
  }

  /** Left to right (for inspection and tests). */
  toList(): T[] {
    const result = [...this.left];
    result.reverse();
    result.push(...this.right);
    return result;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [1, 2, null]. */
function fmt(values: ReadonlyArray<unknown>): string {
  return `[${values.map((v) => String(v)).join(", ")}]`;
}

function sameList(a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }
  return true;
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  let quack = new Quack<number>();
  for (let value = 1; value <= 4; value++) {
    quack.push(value); // list is now 4 3 2 1 (left to right)
  }
  let ok = sameList(quack.toList(), [4, 3, 2, 1]) && quack.pop() === 4 && quack.pull() === 1
    && sameList(quack.toList(), [3, 2]);
  check(1, ok, `push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: ${fmt(quack.toList())}`);

  quack = new Quack<number>();
  ok = quack.size() === 0;
  try {
    quack.pop();
    ok = false;
  } catch (e: unknown) {
    if (!(e instanceof NoSuchElementError)) {
      throw e;
    }
    // expected
  }
  try {
    quack.pull();
    ok = false;
  } catch (e: unknown) {
    if (!(e instanceof NoSuchElementError)) {
      throw e;
    }
    // expected
  }
  check(2, ok, "pop and pull on an empty quack throw NoSuchElementException");

  quack = new Quack<number>();
  for (let value = 1; value <= 7; value++) {
    quack.push(value);
  }
  const pulled: number[] = [];
  for (let i = 0; i < 7; i++) {
    pulled.push(quack.pull());
  }
  check(3, sameList(pulled, [1, 2, 3, 4, 5, 6, 7]) && quack.size() === 0,
    `pulling everything returns the oldest first (queue behaviour) | Got: ${fmt(pulled)}`);

  quack = new Quack<number>();
  for (let value = 1; value <= 7; value++) {
    quack.push(value);
  }
  const popped: number[] = [];
  for (let i = 0; i < 7; i++) {
    popped.push(quack.pop());
  }
  check(4, sameList(popped, [7, 6, 5, 4, 3, 2, 1]),
    `popping everything returns the newest first (stack behaviour) | Got: ${fmt(popped)}`);

  let testNumber = 4;
  const configs: number[][] = [[167, 1, 1, 1], [168, 3, 1, 1], [169, 1, 3, 1], [170, 1, 1, 3]];
  for (const config of configs) {
    testNumber++;
    const rng = mulberry32(config[0]);
    const total = config[1] + config[2] + config[3];
    const subject = new Quack<number>();
    const oracle: number[] = []; // index 0 = left end (the Java ArrayDeque's first element)
    let bad: string | null = null;
    for (let step = 0; step < 5000; step++) {
      const roll = nextInt(rng, total);
      const action = roll < config[1] ? 0 : roll < config[1] + config[2] ? 1 : 2; // push, pop, pull
      if (action === 0) {
        subject.push(step);
        oracle.unshift(step);
      } else if (oracle.length === 0) {
        continue;
      } else if (action === 1) {
        if (subject.pop() !== oracle.shift()) {
          bad = `pop mismatch at step ${step}`;
          break;
        }
      } else {
        if (subject.pull() !== oracle.pop()) {
          bad = `pull mismatch at step ${step}`;
          break;
        }
      }
      if (!subject.helperIsEmpty() || !sameList(subject.toList(), oracle)) {
        bad = `state mismatch or helper not empty at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `5000 seeded random operations (weights push/pop/pull = ${config[1]}, ${config[2]}, ${config[3]}) match java.util.ArrayDeque; the helper stack is empty after every operation | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  let measured = new Quack<number>();
  let operations = 0;
  for (let value = 0; value < 20_000; value++) {
    measured.push(value);
    operations++;
  }
  for (let i = 0; i < 10_000; i++) {
    measured.pull();
    measured.pop();
    operations += 2;
  }
  check(testNumber, measured.moves() <= 4 * operations, `alternating pull and pop after 20000 pushes: ${measured.moves()} element moves over ${operations} operations (amortised under 4 per operation)`);

  testNumber++;
  measured = new Quack<number>();
  operations = 0;
  for (let value = 0; value < 1000; value++) {
    measured.push(value);
    operations++;
  }
  for (let i = 0; i < 200_000; i++) { // a pull then a push, over and over, from a full queue-like state
    measured.pull();
    measured.push(0);
    operations += 2;
  }
  for (let i = 0; i < 200_000; i++) { // then a pop and a pull alternating on the same quack
    measured.pop();
    measured.pull();
    measured.push(0);
    measured.push(0);
    operations += 4;
  }
  check(testNumber, measured.moves() <= 4 * operations, `repeated worst-case patterns stay amortised O(1): ${measured.moves()} moves over ${operations} operations`);

  // Extra Java case: null items are ordinary items.
  testNumber++;
  const withNulls = new Quack<string | null>();
  withNulls.push(null);
  withNulls.push("x");
  withNulls.push(null);
  ok = withNulls.size() === 3 && withNulls.pull() === null && "x" === withNulls.pull() && withNulls.pop() === null
    && withNulls.size() === 0;
  check(testNumber, ok, "null items are stored and returned like any other item");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
