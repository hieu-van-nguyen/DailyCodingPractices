/*
 * This problem was asked by Netflix.
 *
 * Implement a queue using a set of fixed-length arrays.
 *
 * The queue should support enqueue, dequeue, and getSize operations.
 */

export {};

class NoSuchElementError extends Error {}
class IllegalArgumentError extends Error {}

class Block {
  readonly slots: unknown[];
  next: Block | null = null;

  constructor(size: number) {
    this.slots = new Array<unknown>(size).fill(null); // fixed length, never resized
  }
}

/**
 * A linked chain of fixed-length arrays ("blocks") -- the TypeScript port of the Python `FixedArrayQueue`. Every
 * block is an array of exactly blockSize slots, created once and never resized, plus a link to the next block.
 * - enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
 *   linked on.
 * - dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
 *   its slots are consumed (it is then garbage collected, so memory follows the queue size).
 * - when the queue becomes empty both positions are reset so the remaining block is reused.
 *
 * At most ceil(size / blockSize) + 1 blocks exist at any time. The size is tracked explicitly, so null is a
 * perfectly valid item.
 *
 * Time Complexity: O(1) per operation (amortised over the cheap block allocation)
 * Space Complexity: O(n) for n queued items
 */
class QueueFromFixedArrays<T> {
  private readonly blockSize: number;
  private head: Block;
  private tail: Block;
  private headIndex = 0; // next slot to read in the head block
  private tailIndex = 0; // next slot to write in the tail block
  private count = 0;

  /** Throws IllegalArgumentError unless blockSize is at least 1. */
  constructor(blockSize: number = 4) {
    if (blockSize < 1) {
      throw new IllegalArgumentError("block_size must be a positive integer");
    }
    this.blockSize = blockSize;
    const first = new Block(blockSize);
    this.head = first;
    this.tail = first;
  }

  enqueue(item: T): void {
    if (this.tailIndex === this.blockSize) {
      const block = new Block(this.blockSize);
      this.tail.next = block;
      this.tail = block;
      this.tailIndex = 0;
    }
    this.tail.slots[this.tailIndex] = item;
    this.tailIndex++;
    this.count++;
  }

  /** Removes and returns the oldest item; throws NoSuchElementError when the queue is empty. */
  dequeue(): T {
    if (this.count === 0) {
      throw new NoSuchElementError("dequeue from an empty queue");
    }
    const array = this.head.slots;
    const item = array[this.headIndex] as T;
    array[this.headIndex] = null; // do not keep the item alive
    this.headIndex++;
    this.count--;
    if (this.count === 0) {
      this.head = this.tail; // reuse the last block from the start
      this.headIndex = 0;
      this.tailIndex = 0;
    } else if (this.headIndex === this.blockSize) {
      this.head = this.head.next as Block;
      this.headIndex = 0;
    }
    return item;
  }

  getSize(): number {
    return this.count;
  }

  /** Lengths of the arrays currently in use (all equal to blockSize). */
  blockLengths(): number[] {
    const lengths: number[] = [];
    for (let block: Block | null = this.head; block !== null; block = block.next) {
      lengths.push(block.slots.length);
    }
    return lengths;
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

/** Java List/Arrays toString style: [1, 2, null]. */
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
  const queue = new QueueFromFixedArrays<number>(3);
  for (let value = 1; value <= 8; value++) {
    queue.enqueue(value);
  }
  const first: number[] = [];
  for (let i = 0; i < 3; i++) {
    first.push(queue.dequeue());
  }
  check(1, sameList(first, [1, 2, 3]) && queue.getSize() === 5,
    `enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: ${fmt(first)}, size ${queue.getSize()}`);

  const fresh = new QueueFromFixedArrays<number>();
  let ok = fresh.getSize() === 0;
  try {
    fresh.dequeue();
    ok = false;
  } catch (expected: unknown) {
    if (!(expected instanceof NoSuchElementError)) {
      throw expected;
    }
    // expected
  }
  check(2, ok, "a new queue has size 0 and dequeue on it throws NoSuchElementException");

  const mixed = new QueueFromFixedArrays<unknown>(2);
  const items: unknown[] = [null, 0, false, "", null];
  for (const item of items) {
    mixed.enqueue(item);
  }
  const got: unknown[] = new Array<unknown>(items.length);
  for (let i = 0; i < got.length; i++) {
    got[i] = mixed.dequeue();
  }
  let same = true;
  for (let i = 0; i < items.length; i++) {
    // typeof stands in for Java's getClass() comparison
    same = same && Object.is(items[i], got[i]) && (items[i] === null || typeof items[i] === typeof got[i]);
  }
  check(3, same, `null, 0, false and "" are real items, returned with their types (size is tracked, not inferred from slots) | Got: ${fmt(got)}`);

  const accepted: number[] = [];
  for (const bad of [0, -1, -2147483648]) {
    try {
      new QueueFromFixedArrays<number>(bad);
      accepted.push(bad);
    } catch (expected: unknown) {
      if (!(expected instanceof IllegalArgumentError)) {
        throw expected;
      }
      // expected
    }
  }
  // The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an int parameter.
  check(4, accepted.length === 0, `invalid block sizes throw IllegalArgumentException | Accepted: ${fmt(accepted)}`);

  let testNumber = 4;
  for (const blockSize of [1, 2, 3, 7, 64]) {
    testNumber++;
    const rng = mulberry32(160 + blockSize);
    const q = new QueueFromFixedArrays<number>(blockSize);
    const oracle: number[] = [];
    let oracleHead = 0; // queue with a head index: never shift() in the hot loop
    let bad: string | null = null;
    for (let step = 0; step < 6000; step++) {
      if (oracle.length - oracleHead > 0 && rng() < 0.48) {
        if (q.dequeue() !== oracle[oracleHead++]) {
          bad = `dequeue differs at step ${step}`;
          break;
        }
      } else {
        const value = nextInt(rng, 100);
        q.enqueue(value);
        oracle.push(value);
      }
      const oracleSize = oracle.length - oracleHead;
      const lengths = q.blockLengths();
      let allFixed = true;
      for (const length of lengths) {
        allFixed = allFixed && length === blockSize;
      }
      if (q.getSize() !== oracleSize || lengths.length > Math.trunc((oracleSize + blockSize - 1) / blockSize) + 1
        || !allFixed) {
        bad = `size or block invariant broken at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `block size ${blockSize}: 6000 seeded random operations match ArrayDeque; every block stays a fixed-length array and the block count stays within ceil(size/${blockSize}) + 1 | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  const big = new QueueFromFixedArrays<number>(4);
  for (let value = 0; value < 10_000; value++) {
    big.enqueue(value);
  }
  const peak = big.blockLengths().length;
  let drainedInOrder = true;
  for (let value = 0; value < 10_000; value++) {
    drainedInOrder = drainedInOrder && big.dequeue() === value;
  }
  check(testNumber, drainedInOrder && peak === 2500 && big.blockLengths().length === 1 && big.getSize() === 0,
    `10000 items use 2500 blocks and drain back to one reusable block | Peak ${peak}, now ${big.blockLengths().length}`);

  testNumber++;
  const steady = new QueueFromFixedArrays<number>(4);
  let most = 0;
  for (let value = 0; value < 100_000; value++) {
    steady.enqueue(value);
    if (value >= 2) {
      steady.dequeue();
    }
    most = Math.max(most, steady.blockLengths().length);
  }
  check(testNumber, most <= 2 && steady.getSize() === 2,
    `100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does not grow with traffic) | Max blocks: ${most}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
