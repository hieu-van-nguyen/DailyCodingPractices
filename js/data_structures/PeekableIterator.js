/*
 * This problem was asked by Google.
 *
 * Given an iterator with methods next() and hasNext(), create a wrapper
 * iterator, PeekableIterator (named PeekableInterface in the original prompt),
 * which also implements peek(). peek shows the next element that would be
 * returned on next().
 *
 * Here is the interface:
 *
 * public class PeekableIterator<T> {
 *     public PeekableIterator(Iterator<T> iterator) { }
 *     public T peek() { }
 *     public T next() { }
 *     public boolean hasNext() { }
 * }
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Thrown when next()/peek() is called on an exhausted iterator (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** Marks "buffer empty", so null/undefined/0 elements are handled correctly. */
const EMPTY = Symbol("empty");

/**
 * Wraps an iterator (any object with next() and hasNext()) and buffers at most one element. peek() pulls the
 * next element out of the underlying iterator into the buffer (only if the buffer is empty) and returns it
 * without consuming it; next() returns the buffered element if there is one, otherwise reads straight from the
 * underlying iterator. Repeated peek() calls therefore return the same value and never advance the iteration.
 *
 * peek() and next() throw whatever the underlying iterator throws (NoSuchElementError, the Python StopIteration)
 * when it is exhausted. A private sentinel marks "buffer empty", so null elements are handled correctly. The
 * wrapper also implements the JS iterator protocol ([Symbol.iterator]).
 *
 * Time Complexity: O(1) per operation
 * Space Complexity: O(1)
 */
class PeekableIterator {
  #iterator;
  #buffer = EMPTY;

  constructor(iterator) {
    this.#iterator = iterator;
  }

  /** Returns the element next() would return, without consuming it. */
  peek() {
    if (this.#buffer === EMPTY) {
      this.#buffer = this.#iterator.next();
    }
    return this.#buffer;
  }

  next() {
    if (this.#buffer !== EMPTY) {
      const value = this.#buffer;
      this.#buffer = EMPTY;
      return value;
    }
    return this.#iterator.next();
  }

  hasNext() {
    return this.#buffer !== EMPTY || this.#iterator.hasNext();
  }

  *[Symbol.iterator]() {
    while (this.hasNext()) {
      yield this.next();
    }
  }
}

// --- Test Suite ---

/** The underlying iterator the prompt assumes: next() and hasNext(). */
class ListIterator {
  #items;
  #position = 0;

  constructor(items) {
    this.#items = [...items];
  }

  hasNext() {
    return this.#position < this.#items.length;
  }

  next() {
    if (!this.hasNext()) {
      throw new NoSuchElementError("no more elements");
    }
    return this.#items[this.#position++];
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
  const p = new PeekableIterator(new ListIterator([1, 2, 3]));

  // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
  // advances on peek().
  const sequence = [];
  sequence.push(p.peek());
  sequence.push(p.peek());
  sequence.push(p.next());
  sequence.push(p.peek());
  sequence.push(p.next());
  check(1, isDeepStrictEqual(sequence, [1, 1, 1, 2, 2]),
    `peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: ${show(sequence)}`);

  check(2, p.hasNext() && p.next() === 3, "last element still available");
  check(3, !p.hasNext(), "hasNext false once exhausted");

  check(4, throwsError(() => p.peek(), NoSuchElementError), "peek() when exhausted throws NoSuchElementError");
  check(5, throwsError(() => p.next(), NoSuchElementError), "next() when exhausted throws NoSuchElementError");

  const q = new PeekableIterator(new ListIterator([10, 20]));
  let ok = q.hasNext() && q.peek() === 10 && q.hasNext() && q.next() === 10;
  check(6, ok, "hasNext is true with a peeked element buffered");

  // peek of the final element, then hasNext must still be true until consumed.
  q.peek();
  ok = q.hasNext() && q.next() === 20 && !q.hasNext();
  check(7, ok, "final element peeked, then consumed");

  const r = new PeekableIterator(new ListIterator([]));
  check(8, !r.hasNext(), "empty iterator");

  const s = new PeekableIterator(new ListIterator([null, 0]));
  const seen = [];
  seen.push(s.peek());
  seen.push(s.next());
  seen.push(s.peek());
  seen.push(s.next());
  check(9, isDeepStrictEqual(seen, [null, null, 0, 0]) && !s.hasNext(),
    `null and 0 elements are not mistaken for 'empty' | Got: ${show(seen)}`);

  // Extra case: a peeked element is not lost when the wrapper is consumed through the JS iterator protocol
  // (Java: used as a java.util.Iterator).
  const words = new PeekableIterator(new ListIterator(["a", "b", "c"]));
  words.peek();
  let joined = "";
  for (const word of words) {
    joined += word;
  }
  check(10, joined === "abc", `wrapping an iterator and consuming it after a peek still yields every element | Got: ${joined}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
