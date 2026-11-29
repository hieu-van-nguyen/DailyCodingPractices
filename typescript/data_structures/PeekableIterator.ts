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
 * class PeekableIterator<T> {
 *     constructor(iterator: HasNextIterator<T>) { }
 *     peek(): T { }
 *     next(): T { }
 *     hasNext(): boolean { }
 * }
 */

export {};

class NoSuchElementError extends Error {}

/** The Java-style iterator shape the prompt assumes: next() and hasNext(). */
interface HasNextIterator<T> {
  hasNext(): boolean;
  next(): T;
}

/** Private sentinel marking "buffer empty" (distinct from every real element, including null/undefined). */
const EMPTY: unique symbol = Symbol("empty");

/**
 * Wraps an iterator and buffers at most one element. peek() pulls the next element out of the underlying
 * iterator into the buffer (only if the buffer is empty) and returns it without consuming it; next() returns the
 * buffered element if there is one, otherwise reads straight from the underlying iterator. Repeated peek() calls
 * therefore return the same value and never advance the iteration.
 *
 * peek() and next() throw NoSuchElementError (the Python StopIteration) when the iterator is
 * exhausted. A private sentinel marks "buffer empty", so null elements are handled correctly.
 *
 * Time Complexity: O(1) per operation
 * Space Complexity: O(1)
 */
class PeekableIterator<T> implements HasNextIterator<T> {
  private readonly iterator: HasNextIterator<T>;
  private buffer: T | typeof EMPTY = EMPTY;

  constructor(iterator: HasNextIterator<T>) {
    this.iterator = iterator;
  }

  /** Returns the element next() would return, without consuming it. */
  peek(): T {
    if (this.buffer === EMPTY) {
      this.buffer = this.iterator.next();
    }
    return this.buffer as T;
  }

  next(): T {
    if (this.buffer !== EMPTY) {
      const value = this.buffer as T;
      this.buffer = EMPTY;
      return value;
    }
    return this.iterator.next();
  }

  hasNext(): boolean {
    return this.buffer !== EMPTY || this.iterator.hasNext();
  }
}

// --- Test Suite ---

/** The underlying iterator the prompt assumes: next() and hasNext(). */
class ListIterator<E> implements HasNextIterator<E> {
  private readonly items: E[];
  private position = 0;

  constructor(items: ReadonlyArray<E>) {
    this.items = [...items];
  }

  hasNext(): boolean {
    return this.position < this.items.length;
  }

  next(): E {
    if (!this.hasNext()) {
      throw new NoSuchElementError();
    }
    return this.items[this.position++];
  }
}

/** Adapts a built-in JavaScript iterator (the analogue of java.util.List.iterator()) to hasNext()/next(). */
class NativeIterator<E> implements HasNextIterator<E> {
  private readonly source: Iterator<E>;
  private lookahead: IteratorResult<E>;

  constructor(iterable: Iterable<E>) {
    this.source = iterable[Symbol.iterator]();
    this.lookahead = this.source.next();
  }

  hasNext(): boolean {
    return !this.lookahead.done;
  }

  next(): E {
    if (this.lookahead.done) {
      throw new NoSuchElementError();
    }
    const value = this.lookahead.value;
    this.lookahead = this.source.next();
    return value;
  }
}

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

function main(): void {
  const p = new PeekableIterator<number>(new ListIterator<number>([1, 2, 3]));

  // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
  // advances on peek().
  const sequence: number[] = [];
  sequence.push(p.peek());
  sequence.push(p.peek());
  sequence.push(p.next());
  sequence.push(p.peek());
  sequence.push(p.next());
  check(1, sameList(sequence, [1, 1, 1, 2, 2]),
    `peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: ${fmt(sequence)}`);

  check(2, p.hasNext() && p.next() === 3, "last element still available");
  check(3, !p.hasNext(), "hasNext false once exhausted");

  try {
    p.peek();
    check(4, false, "peek() when exhausted | Expected: NoSuchElementException, Got: no exception");
  } catch (e: unknown) {
    check(4, e instanceof NoSuchElementError, "peek() when exhausted throws NoSuchElementException");
  }
  try {
    p.next();
    check(5, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
  } catch (e: unknown) {
    check(5, e instanceof NoSuchElementError, "next() when exhausted throws NoSuchElementException");
  }

  const q = new PeekableIterator<number>(new ListIterator<number>([10, 20]));
  let ok = q.hasNext() && q.peek() === 10 && q.hasNext() && q.next() === 10;
  check(6, ok, "hasNext is true with a peeked element buffered");

  // peek of the final element, then hasNext must still be true until consumed.
  q.peek();
  ok = q.hasNext() && q.next() === 20 && !q.hasNext();
  check(7, ok, "final element peeked, then consumed");

  const r = new PeekableIterator<number>(new ListIterator<number>([]));
  check(8, !r.hasNext(), "empty iterator");

  const s = new PeekableIterator<number | null>(new ListIterator<number | null>([null, 0]));
  const seen: Array<number | null> = [];
  seen.push(s.peek());
  seen.push(s.next());
  seen.push(s.peek());
  seen.push(s.next());
  check(9, sameList(seen, [null, null, 0, 0]) && !s.hasNext(),
    `null and 0 elements are not mistaken for 'empty' | Got: ${fmt(seen)}`);

  // Extra Java case: a peeked element is not lost when the iterator is used as a plain iterator.
  const words = new PeekableIterator<string>(new NativeIterator<string>(["a", "b", "c"]));
  words.peek();
  let joined = "";
  while (words.hasNext()) {
    joined += words.next();
  }
  check(10, joined === "abc", `wrapping a java.util.Iterator after a peek still yields every element | Got: ${joined}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
