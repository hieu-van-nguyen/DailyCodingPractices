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

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Thrown by pop()/pull() on an empty quack (Java's NoSuchElementException, the Python IndexError). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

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
 * NoSuchElementError (the Python IndexError). Items may be null (the stacks are arrays used only at their end).
 *
 * Time Complexity: O(1) amortised for push, pop and pull
 * Space Complexity: O(n) for the items, O(1) beyond the three stacks
 */
class Quack {
  #left = [];
  #right = [];
  #helper = [];
  #moves = 0; // element transfers, to measure the amortised cost

  #move(source, target) {
    target.push(source.pop());
    this.#moves++;
  }

  /** Adds a new item to the left end of the list. */
  push(item) {
    this.#left.push(item);
  }

  /** Removes and returns the item on the left end of the list. */
  pop() {
    if (this.#left.length === 0) {
      if (this.#right.length === 0) {
        throw new NoSuchElementError("pop from an empty quack");
      }
      this.#rebalance(this.#right, this.#left);
    }
    return this.#left.pop();
  }

  /** Removes and returns the item on the right end of the list. */
  pull() {
    if (this.#right.length === 0) {
      if (this.#left.length === 0) {
        throw new NoSuchElementError("pull from an empty quack");
      }
      this.#rebalance(this.#left, this.#right);
    }
    return this.#right.pop();
  }

  /**
   * Move the half of `full` that is nearest to the empty side onto `empty`, keeping the order of
   * everything. In `full` that half is the BOTTOM part, because the empty side's end of the list is at
   * the bottom of the full stack.
   */
  #rebalance(full, empty) {
    const n = full.length;
    const keepTop = Math.trunc(n / 2); // items staying in `full` (the far half)
    for (let i = 0; i < keepTop; i++) {
      this.#move(full, this.#helper); // lift the far half out of the way
    }
    while (full.length > 0) {
      this.#move(full, empty); // deal the near half across (this reverses it, as needed)
    }
    while (this.#helper.length > 0) {
      this.#move(this.#helper, full); // put the far half back, order restored
    }
  }

  /** Number of items. */
  size() {
    return this.#left.length + this.#right.length;
  }

  /** Number of element transfers between stacks so far (for measuring the amortised cost). */
  moves() {
    return this.#moves;
  }

  /** For tests: the helper stack must be empty between operations. */
  helperIsEmpty() {
    return this.#helper.length === 0;
  }

  /** Left to right (for inspection and tests). */
  toList() {
    return [...this.#left].reverse().concat(this.#right);
  }
}

// --- Test Suite ---

/** Deque with O(1) operations at both ends (oracle for the random tests; stands in for java.util.ArrayDeque). */
class Deque {
  #items = new Map();
  #head = 0; // index of the first element
  #tail = 0; // index one past the last element

  isEmpty() {
    return this.#head === this.#tail;
  }

  size() {
    return this.#tail - this.#head;
  }

  addFirst(value) {
    this.#items.set(--this.#head, value);
  }

  pollFirst() {
    if (this.isEmpty()) return null;
    const value = this.#items.get(this.#head);
    this.#items.delete(this.#head++);
    return value;
  }

  pollLast() {
    if (this.isEmpty()) return null;
    const value = this.#items.get(this.#tail - 1);
    this.#items.delete(--this.#tail);
    return value;
  }

  toArray() {
    const result = [];
    for (let i = this.#head; i < this.#tail; i++) {
      result.push(this.#items.get(i));
    }
    return result;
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
  return `[${list.map(String).join(", ")}]`;
}

function runTests() {
  let quack = new Quack();
  for (let value = 1; value <= 4; value++) {
    quack.push(value); // list is now 4 3 2 1 (left to right)
  }
  let ok = isDeepStrictEqual(quack.toList(), [4, 3, 2, 1]) && quack.pop() === 4 && quack.pull() === 1
    && isDeepStrictEqual(quack.toList(), [3, 2]);
  check(1, ok, `push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: ${show(quack.toList())}`);

  quack = new Quack();
  ok = quack.size() === 0;
  if (!throwsError(() => quack.pop(), NoSuchElementError)) ok = false;
  if (!throwsError(() => quack.pull(), NoSuchElementError)) ok = false;
  check(2, ok, "pop and pull on an empty quack throw NoSuchElementError");

  quack = new Quack();
  for (let value = 1; value <= 7; value++) {
    quack.push(value);
  }
  const pulled = [];
  for (let i = 0; i < 7; i++) {
    pulled.push(quack.pull());
  }
  check(3, isDeepStrictEqual(pulled, [1, 2, 3, 4, 5, 6, 7]) && quack.size() === 0,
    `pulling everything returns the oldest first (queue behaviour) | Got: ${show(pulled)}`);

  quack = new Quack();
  for (let value = 1; value <= 7; value++) {
    quack.push(value);
  }
  const popped = [];
  for (let i = 0; i < 7; i++) {
    popped.push(quack.pop());
  }
  check(4, isDeepStrictEqual(popped, [7, 6, 5, 4, 3, 2, 1]),
    `popping everything returns the newest first (stack behaviour) | Got: ${show(popped)}`);

  let testNumber = 4;
  const configs = [[167, 1, 1, 1], [168, 3, 1, 1], [169, 1, 3, 1], [170, 1, 1, 3]];
  for (const config of configs) {
    testNumber++;
    const rng = new SeededRandom(config[0]);
    const total = config[1] + config[2] + config[3];
    const subject = new Quack();
    const oracle = new Deque();
    let bad = null;
    for (let step = 0; step < 5000; step++) {
      const roll = rng.nextInt(total);
      const action = roll < config[1] ? 0 : roll < config[1] + config[2] ? 1 : 2; // push, pop, pull
      if (action === 0) {
        subject.push(step);
        oracle.addFirst(step);
      } else if (oracle.isEmpty()) {
        continue;
      } else if (action === 1) {
        if (subject.pop() !== oracle.pollFirst()) {
          bad = `pop mismatch at step ${step}`;
          break;
        }
      } else if (subject.pull() !== oracle.pollLast()) {
        bad = `pull mismatch at step ${step}`;
        break;
      }
      if (!subject.helperIsEmpty() || !isDeepStrictEqual(subject.toList(), oracle.toArray())) {
        bad = `state mismatch or helper not empty at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `5000 seeded random operations (weights push/pop/pull = ${config[1]}, `
      + `${config[2]}, ${config[3]}) match a deque oracle; the helper stack is empty after `
      + `every operation | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  let measured = new Quack();
  let operations = 0;
  for (let value = 0; value < 20000; value++) {
    measured.push(value);
    operations++;
  }
  for (let i = 0; i < 10000; i++) {
    measured.pull();
    measured.pop();
    operations += 2;
  }
  check(testNumber, measured.moves() <= 4 * operations, `alternating pull and pop after 20000 pushes: `
    + `${measured.moves()} element moves over ${operations} operations (amortised under 4 per operation)`);

  testNumber++;
  measured = new Quack();
  operations = 0;
  for (let value = 0; value < 1000; value++) {
    measured.push(value);
    operations++;
  }
  for (let i = 0; i < 200000; i++) { // a pull then a push, over and over, from a full queue-like state
    measured.pull();
    measured.push(0);
    operations += 2;
  }
  for (let i = 0; i < 200000; i++) { // then a pop and a pull alternating on the same quack
    measured.pop();
    measured.pull();
    measured.push(0);
    measured.push(0);
    operations += 4;
  }
  check(testNumber, measured.moves() <= 4 * operations, `repeated worst-case patterns stay amortised O(1): `
    + `${measured.moves()} moves over ${operations} operations`);

  // Extra case: null items are ordinary items.
  testNumber++;
  const withNulls = new Quack();
  withNulls.push(null);
  withNulls.push("x");
  withNulls.push(null);
  ok = withNulls.size() === 3 && withNulls.pull() === null && withNulls.pull() === "x" && withNulls.pop() === null
    && withNulls.size() === 0;
  check(testNumber, ok, "null items are stored and returned like any other item");

  if (failures > 0) process.exitCode = 1;
}

runTests();
