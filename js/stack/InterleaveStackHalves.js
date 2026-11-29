/*
 * This problem was asked by Google.
 *
 * Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
 *
 * Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
 *
 * For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
 *
 * Hint: Try working backwards from the end state.
 */

"use strict";

/**
 * Minimal FIFO queue (ring buffer with fixed capacity) offering only enqueue, dequeue, size and isEmpty.
 * Capacity is known up front (the stack size), so rotations never grow it.
 */
class Queue {
  constructor(capacity) {
    this.items = new Array(Math.max(capacity, 1));
    this.head = 0;
    this.count = 0;
  }

  enqueue(item) {
    this.items[(this.head + this.count) % this.items.length] = item;
    this.count++;
  }

  dequeue() {
    const item = this.items[this.head];
    this.items[this.head] = undefined;
    this.head = (this.head + 1) % this.items.length;
    this.count--;
    return item;
  }

  size() {
    return this.count;
  }

  isEmpty() {
    return this.count === 0;
  }
}

/**
 * Interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5 on top. The only
 * operations used are push, pop and size on the stack, plus enqueue and dequeue on one helper queue. Working
 * backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen in the order
 * s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is left.
 * 1. Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
 *    s(n-1), ..., s1, s0.
 * 2. Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
 *    rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue it
 *    and push it; the front is then the next element of the old top end: dequeue it and push it (if any is
 *    left).
 * For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
 * stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
 * operations, with no memory besides the one queue.
 *
 * `stack` is either an object with push(item), pop() and size() (the "Stack" interface, nothing else is
 * touched), or a plain JS array used as a stack (top = last element), which is wrapped in such an object.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n) for the queue (the stack itself is reused)
 */
function interleaveStack(stack) {
  if (Array.isArray(stack)) {
    const array = stack;
    stack = {
      push: (item) => {
        array.push(item);
      },
      pop: () => array.pop(),
      size: () => array.length,
    };
  }
  const queue = new Queue(stack.size()); // used only as a queue: enqueue / dequeue
  while (stack.size() > 0) {
    queue.enqueue(stack.pop());
  }
  while (!queue.isEmpty()) {
    for (let i = queue.size() - 1; i > 0; i--) { // bring the back element to the front
      queue.enqueue(queue.dequeue());
    }
    stack.push(queue.dequeue());
    if (!queue.isEmpty()) {
      stack.push(queue.dequeue());
    }
  }
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmtList(list) {
  return `[${list.join(", ")}]`;
}

/** Builds a stack from bottom-to-top items (the last item ends up on top). */
function stackOf(...bottomToTopItems) {
  return [...bottomToTopItems];
}

/** The stack's contents read bottom to top. */
function bottomToTop(stack) {
  return [...stack];
}

/** A stack that offers only push, pop and size (nothing else can even be called on it). */
class StackOnly {
  #items = [];

  push(item) {
    this.#items.push(item);
  }

  pop() {
    return this.#items.pop();
  }

  size() {
    return this.#items.length;
  }
}

function runTests() {
  let stack = stackOf(1, 2, 3, 4, 5);
  interleaveStack(stack);
  check(1, arraysEqual(bottomToTop(stack), [1, 5, 2, 4, 3]),
    `prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: ${fmtList(bottomToTop(stack))}`);

  stack = stackOf(1, 2, 3, 4);
  interleaveStack(stack);
  check(2, arraysEqual(bottomToTop(stack), [1, 4, 2, 3]),
    `prompt example, even length | Expected: [1, 4, 2, 3], Got: ${fmtList(bottomToTop(stack))}`);

  const inputs = [[], ["7"], ["1", "2"], ["1", "2", "3"], ["1", "2", "3", "4", "5", "6"],
    ["a", "b", "c", "d", "e", "f", "g"]];
  const expecteds = [[], ["7"], ["1", "2"], ["1", "3", "2"], ["1", "6", "2", "5", "3", "4"],
    ["a", "g", "b", "f", "c", "e", "d"]];
  let number = 2;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const strings = [];
    for (const item of inputs[i]) {
      strings.push(item);
    }
    interleaveStack(strings);
    check(number, arraysEqual(bottomToTop(strings), expecteds[i]),
      `${fmtList(inputs[i])} | Expected: ${fmtList(expecteds[i])}, Got: ${fmtList(bottomToTop(strings))}`);
  }

  number++;
  const restricted = new StackOnly();
  for (let value = 1; value <= 5; value++) {
    restricted.push(value);
  }
  interleaveStack(restricted);
  const popped = [];
  while (restricted.size() > 0) {
    popped.push(restricted.pop());
  }
  check(number, arraysEqual(popped, [3, 4, 2, 5, 1]),
    `the algorithm runs on a stack that only offers push, pop and size (nothing else is available) | Popped: ${fmtList(popped)}`);

  number++;
  const rng = new SeededRandom(573);
  const bad = [];
  for (let round = 0; round < 500; round++) {
    const n = rng.nextInt(26);
    const items = [];
    for (let i = 0; i < n; i++) {
      items.push(rng.nextInt(100));
    }
    const expected = [];
    for (let i = 0; i < n; i++) {
      expected.push(i % 2 === 0 ? items[Math.trunc(i / 2)] : items[n - 1 - Math.trunc(i / 2)]);
    }
    const s = [];
    for (const item of items) {
      s.push(item);
    }
    interleaveStack(s);
    if (!arraysEqual(bottomToTop(s), expected)) {
      bad.push(items);
    }
  }
  check(number, bad.length === 0,
    `500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: [${bad.slice(0, 1).map(fmtList).join(", ")}]`);

  number++;
  const big = [];
  for (let i = 0; i < 300; i++) {
    big.push(i);
  }
  const same = big;
  interleaveStack(big);
  const sorted = [...bottomToTop(big)].sort((a, b) => a - b);
  const everyOnce = [];
  for (let i = 0; i < 300; i++) {
    everyOnce.push(i);
  }
  check(number, big === same && arraysEqual(sorted, everyOnce),
    "it works in place on the same stack object and keeps every element once");

  if (failures > 0) process.exitCode = 1;
}

runTests();
