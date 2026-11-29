/*
 * This problem was asked by Amazon.
 *
 * Implement a stack API using only a heap. A stack implements the
 * following methods:
 *
 * push(item), which adds an element to the stack
 * pop(), which removes and returns the most recently added element (or
 * throws an error if there is nothing on the stack)
 * Recall that a heap has the following operations:
 *
 * push(item), which adds a new key to the heap
 * pop(), which removes and returns the max value of the heap
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Thrown when popping from an empty structure (Java's NoSuchElementException). */
class NoSuchElementError extends Error {}

/**
 * The only structure the stack may use: push(item) and pop() returning the maximum. It is a small binary
 * max-heap (Java's PriorityQueue with a reversed comparator). The heap holds plain numeric keys.
 */
class MaxHeap {
  constructor() {
    this.data = [];
  }

  push(item) {
    const a = this.data;
    let k = a.length;
    a.push(item);
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (item <= a[parent]) break;
      a[k] = a[parent];
      k = parent;
    }
    a[k] = item;
  }

  /** Removes and returns the maximum; throws NoSuchElementError when empty. */
  pop() {
    const a = this.data;
    if (a.length === 0) {
      throw new NoSuchElementError("pop from empty heap");
    }
    const top = a[0];
    const last = a.pop();
    const n = a.length;
    if (n > 0) {
      let k = 0;
      const half = n >> 1;
      while (k < half) {
        let child = 2 * k + 1;
        if (child + 1 < n && a[child + 1] > a[child]) child++;
        if (last >= a[child]) break;
        a[k] = a[child];
        k = child;
      }
      a[k] = last;
    }
    return top;
  }

  size() {
    return this.data.length;
  }
}

/**
 * "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
 * sequence number and the heap is ordered by that number: the newest push always has the largest number and
 * therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
 * key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
 * arbitrary, even non-comparable (or null) values.
 *
 * pop() on an empty stack throws NoSuchElementError (Python: IndexError).
 *
 * Time Complexity: O(log n) per push/pop
 * Space Complexity: O(n)
 */
class HeapStack {
  constructor() {
    this.heap = new MaxHeap();
    this.values = new Map();
    this.counter = 0;
  }

  push(item) {
    this.counter++;
    this.values.set(this.counter, item);
    this.heap.push(this.counter);
  }

  pop() {
    if (this.heap.size() === 0) {
      throw new NoSuchElementError("pop from empty stack");
    }
    const key = this.heap.pop();
    const value = this.values.get(key);
    this.values.delete(key);
    return value;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function show(value) {
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed | 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function runTests() {
  const s = new HeapStack();
  s.push("a");
  s.push("b");
  s.push("c");
  const got = [s.pop(), s.pop(), s.pop()];
  check(1, arraysEqual(got, ["c", "b", "a"]), `LIFO order | Expected: [c, b, a], Got: ${show(got)}`);

  // Interleaved push/pop is the shape that catches an implementation that only works for
  // push-all-then-pop-all.
  const t = new HeapStack();
  t.push(1);
  t.push(2);
  const first = t.pop();
  t.push(3);
  t.push(4);
  const rest = [];
  for (let i = 0; i < 3; i++) {
    rest.push(t.pop());
  }
  check(
    2,
    first === 2 && arraysEqual(rest, [4, 3, 1]),
    `interleaved push/pop | Expected: 2 then [4, 3, 1], Got: ${first} then ${show(rest)}`
  );

  // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
  // values would get this wrong).
  const u = new HeapStack();
  for (const value of [50, 10, 99, 1]) {
    u.push(value);
  }
  const gotU = [];
  for (let i = 0; i < 4; i++) {
    gotU.push(u.pop());
  }
  check(3, arraysEqual(gotU, [1, 99, 10, 50]), `order follows arrival, not value | Expected: [1, 99, 10, 50], Got: ${show(gotU)}`);

  // Duplicates.
  const v = new HeapStack();
  v.push("x");
  v.push("x");
  check(4, v.pop() === "x" && v.pop() === "x", "duplicate values both returned");

  check(5, throwsError(() => new HeapStack().pop(), NoSuchElementError), "pop on empty throws NoSuchElementError");

  // Emptying the stack and reusing it.
  const w = new HeapStack();
  w.push(1);
  w.pop();
  const emptied = throwsError(() => w.pop(), NoSuchElementError);
  w.push(7);
  check(6, emptied && w.pop() === 7, "pop after emptying throws, and the stack is reusable after being emptied");

  // Arbitrary (non-numeric, non-comparable) values work, including null.
  const x = new HeapStack();
  const map = new Map();
  map.set("k", 1);
  x.push(map);
  x.push(null);
  check(7, x.pop() === null && isDeepStrictEqual(map, x.pop()), "non-comparable values (map, null)");

  // Larger run against a plain list used as a reference stack.
  const rng = new Random(3);
  const heapStack = new HeapStack();
  const reference = [];
  let ok = true;
  for (let step = 0; step < 500; step++) {
    if (reference.length > 0 && rng.nextDouble() < 0.45) {
      ok = ok && heapStack.pop() === reference.pop();
    } else {
      const value = rng.nextInt(1001);
      heapStack.push(value);
      reference.push(value);
    }
  }
  check(8, ok, "500 seeded random operations agree with a plain list stack");

  if (failures > 0) process.exitCode = 1;
}

runTests();
