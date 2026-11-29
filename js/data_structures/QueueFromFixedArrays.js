/*
 * This problem was asked by Netflix.
 *
 * Implement a queue using a set of fixed-length arrays.
 *
 * The queue should support enqueue, dequeue, and getSize operations.
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Thrown by dequeue() on an empty queue (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** One fixed-length array of slots plus a link to the next block. */
class Block {
  constructor(size) {
    this.slots = new Array(size).fill(null); // created once, never resized
    this.next = null;
  }
}

/**
 * A linked chain of fixed-length arrays ("blocks") -- the JS port of the Python FixedArrayQueue. Every
 * block is an array of exactly blockSize slots, created once and never resized, plus a link to the next block.
 * - enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
 *   linked on.
 * - dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
 *   its slots are consumed (it is then garbage collected, so memory follows the queue size).
 * - when the queue becomes empty both positions are reset so the remaining block is reused.
 * At most ceil(size / blockSize) + 1 blocks exist at any time. The size is tracked explicitly, so null is a
 * perfectly valid item.
 *
 * The constructor throws RangeError unless blockSize is an integer of at least 1.
 *
 * Time Complexity: O(1) per operation (amortised over the cheap block allocation)
 * Space Complexity: O(n) for n queued items
 */
class QueueFromFixedArrays {
  #blockSize;
  #head;
  #tail;
  #headIndex = 0; // next slot to read in the head block
  #tailIndex = 0; // next slot to write in the tail block
  #size = 0;

  constructor(blockSize = 4) {
    if (typeof blockSize !== "number" || !Number.isInteger(blockSize) || blockSize < 1) {
      throw new RangeError("block_size must be a positive integer");
    }
    this.#blockSize = blockSize;
    const first = new Block(blockSize);
    this.#head = first;
    this.#tail = first;
  }

  enqueue(item) {
    if (this.#tailIndex === this.#blockSize) {
      const block = new Block(this.#blockSize);
      this.#tail.next = block;
      this.#tail = block;
      this.#tailIndex = 0;
    }
    this.#tail.slots[this.#tailIndex] = item;
    this.#tailIndex++;
    this.#size++;
  }

  /** Removes and returns the oldest item; throws NoSuchElementError when the queue is empty. */
  dequeue() {
    if (this.#size === 0) {
      throw new NoSuchElementError("dequeue from an empty queue");
    }
    const array = this.#head.slots;
    const item = array[this.#headIndex];
    array[this.#headIndex] = null; // do not keep the item alive
    this.#headIndex++;
    this.#size--;
    if (this.#size === 0) {
      this.#head = this.#tail; // reuse the last block from the start
      this.#headIndex = 0;
      this.#tailIndex = 0;
    } else if (this.#headIndex === this.#blockSize) {
      this.#head = this.#head.next;
      this.#headIndex = 0;
    }
    return item;
  }

  getSize() {
    return this.#size;
  }

  /** Lengths of the arrays currently in use (all equal to blockSize). */
  blockLengths() {
    const lengths = [];
    for (let block = this.#head; block !== null; block = block.next) {
      lengths.push(block.slots.length);
    }
    return lengths;
  }
}

// --- Test Suite ---

/** Deque with O(1) operations at both ends (oracle for the random tests; stands in for java.util.ArrayDeque). */
class Deque {
  #items = new Map();
  #head = 0;
  #tail = 0;

  isEmpty() {
    return this.#head === this.#tail;
  }

  size() {
    return this.#tail - this.#head;
  }

  addLast(value) {
    this.#items.set(this.#tail++, value);
  }

  pollFirst() {
    if (this.isEmpty()) return null;
    const value = this.#items.get(this.#head);
    this.#items.delete(this.#head++);
    return value;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class SeededRandom {
  #state;

  constructor(seed) {
    this.#state = seed >>> 0;
  }

  #next32() {
    this.#state = (this.#state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.#state ^ (this.#state >>> 15), 1 | this.#state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.#next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.#next32() / 4294967296;
  }

  nextBoolean() {
    return this.#next32() >= 2147483648;
  }
}

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function show(list) {
  return `[${list.map((v) => (typeof v === "string" ? JSON.stringify(v) : String(v))).join(", ")}]`;
}

function runTests() {
  const queue = new QueueFromFixedArrays(3);
  for (let value = 1; value <= 8; value++) {
    queue.enqueue(value);
  }
  const first = [];
  for (let i = 0; i < 3; i++) {
    first.push(queue.dequeue());
  }
  check(1, isDeepStrictEqual(first, [1, 2, 3]) && queue.getSize() === 5,
    `enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: ${show(first)}, size ${queue.getSize()}`);

  const fresh = new QueueFromFixedArrays();
  let ok = fresh.getSize() === 0;
  if (!throwsError(() => fresh.dequeue(), NoSuchElementError)) ok = false;
  check(2, ok, "a new queue has size 0 and dequeue on it throws NoSuchElementError");

  const mixed = new QueueFromFixedArrays(2);
  const items = [null, 0, false, "", null];
  for (const item of items) {
    mixed.enqueue(item);
  }
  const got = items.map(() => mixed.dequeue());
  let same = true;
  for (let i = 0; i < items.length; i++) {
    same = same && Object.is(items[i], got[i]); // strict identity also checks the types are preserved
  }
  check(3, same, `null, 0, false and "" are real items, returned with their types (size is tracked, not `
    + `inferred from slots) | Got: ${show(got)}`);

  // Java could only feed ints; JS can also feed the wrong types the Python test used (2.5, "3", true, null, NaN).
  const accepted = [];
  for (const bad of [0, -1, -2147483648, 2.5, "3", true, null, NaN]) {
    if (!throwsError(() => new QueueFromFixedArrays(bad), RangeError)) {
      accepted.push(bad);
    }
  }
  check(4, accepted.length === 0, `invalid block sizes throw RangeError | Accepted: ${show(accepted)}`);

  let testNumber = 4;
  for (const blockSize of [1, 2, 3, 7, 64]) {
    testNumber++;
    const rng = new SeededRandom(160 + blockSize);
    const q = new QueueFromFixedArrays(blockSize);
    const oracle = new Deque();
    let bad = null;
    for (let step = 0; step < 6000; step++) {
      if (!oracle.isEmpty() && rng.nextDouble() < 0.48) {
        if (q.dequeue() !== oracle.pollFirst()) {
          bad = `dequeue differs at step ${step}`;
          break;
        }
      } else {
        const value = rng.nextInt(100);
        q.enqueue(value);
        oracle.addLast(value);
      }
      const lengths = q.blockLengths();
      let allFixed = true;
      for (const length of lengths) {
        allFixed = allFixed && length === blockSize;
      }
      if (q.getSize() !== oracle.size() || lengths.length > Math.trunc((oracle.size() + blockSize - 1) / blockSize) + 1
        || !allFixed) {
        bad = `size or block invariant broken at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `block size ${blockSize}: 6000 seeded random operations match `
      + `a deque oracle; every block stays a fixed-length array and the block count stays within `
      + `ceil(size/${blockSize}) + 1 | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  const big = new QueueFromFixedArrays(4);
  for (let value = 0; value < 10000; value++) {
    big.enqueue(value);
  }
  const peak = big.blockLengths().length;
  let drainedInOrder = true;
  for (let value = 0; value < 10000; value++) {
    drainedInOrder = (big.dequeue() === value) && drainedInOrder;
  }
  check(testNumber, drainedInOrder && peak === 2500 && big.blockLengths().length === 1 && big.getSize() === 0,
    `10000 items use 2500 blocks and drain back to one reusable block | Peak ${peak}, now `
    + `${big.blockLengths().length}`);

  testNumber++;
  const steady = new QueueFromFixedArrays(4);
  let most = 0;
  for (let value = 0; value < 100000; value++) {
    steady.enqueue(value);
    if (value >= 2) {
      steady.dequeue();
    }
    most = Math.max(most, steady.blockLengths().length);
  }
  check(testNumber, most <= 2 && steady.getSize() === 2,
    `100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does `
    + `not grow with traffic) | Max blocks: ${most}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
