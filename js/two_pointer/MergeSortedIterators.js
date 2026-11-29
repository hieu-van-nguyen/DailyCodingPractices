/*
 * This problem was asked by Two Sigma.
 *
 * Given two sorted iterators, merge it into one iterator.
 *
 * For example, given these two iterators:
 *
 * Iterator<Integer> foo = List.of(5, 10, 15).iterator();
 * Iterator<Integer> bar = List.of(3, 8, 9).iterator();
 *
 * You should be able to do:
 *
 * Iterator<Integer> merged = mergeIterators(foo, bar);
 * while (merged.hasNext()) {
 *     System.out.println(merged.next());
 * }
 *
 * // 3
 * // 5
 * // 8
 * // 9
 * // 10
 * // 15
 *
 * Bonus: Make it work without pulling in the contents of the iterators in memory.
 */

"use strict";

/** Thrown by next() on an exhausted iterator (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** Natural ordering: uses compareTo(other) when the items define it, otherwise < and >. */
function naturalCompare(x, y) {
  if (x !== null && typeof x === "object" && typeof x.compareTo === "function") {
    return x.compareTo(y);
  }
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * Sources may be Java-style iterators (hasNext()/next()) or any JS iterable/iterator; this adapts the latter
 * to hasNext()/next() with a single look-ahead element (still lazy: nothing is read until asked).
 */
function toJavaIterator(source) {
  if (typeof source.hasNext === "function" && typeof source.next === "function") {
    return source;
  }
  const iterator = typeof source[Symbol.iterator] === "function" ? source[Symbol.iterator]() : source;
  let peeked = null;
  return {
    hasNext() {
      if (peeked === null) {
        peeked = iterator.next();
      }
      return !peeked.done;
    },
    next() {
      if (!this.hasNext()) {
        throw new NoSuchElementError("no more elements");
      }
      const value = peeked.value;
      peeked = null;
      return value;
    },
  };
}

/**
 * Returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer merge, with the
 * "pointers" being the iterators themselves). Each next() returns the smaller of the two heads and
 * advances only that iterator (on the following call), so the inputs are consumed lazily, one element at a
 * time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On equal heads the first
 * iterator's element comes first (stable). When one iterator ends, the rest of the other is passed through.
 * Nothing is read from either source until the result is first queried. Items are ordered with `compare`
 * (default: natural ordering, compareTo() if defined, else < / >).
 *
 * Time Complexity: O(n + m) total, O(1) per element produced
 * Space Complexity: O(1)
 */
function mergeIterators(first, second, compare = naturalCompare) {
  if (first === null || first === undefined) {
    throw new TypeError("first");
  }
  if (second === null || second === undefined) {
    throw new TypeError("second");
  }
  return new MergedIterator(toJavaIterator(first), toJavaIterator(second), compare);
}

class MergedIterator {
  constructor(first, second, compare) {
    this.first = first;
    this.second = second;
    this.compare = compare;
    this.a = null;
    this.b = null;
    this.aLoaded = false;
    this.bLoaded = false;
    this.aDone = false;
    this.bDone = false;
  }

  /** Makes sure each head slot holds its next element, unless that source is exhausted. */
  fill() {
    if (!this.aLoaded && !this.aDone) {
      if (this.first.hasNext()) {
        this.a = this.first.next();
        this.aLoaded = true;
      } else {
        this.aDone = true;
      }
    }
    if (!this.bLoaded && !this.bDone) {
      if (this.second.hasNext()) {
        this.b = this.second.next();
        this.bLoaded = true;
      } else {
        this.bDone = true;
      }
    }
  }

  hasNext() {
    this.fill();
    return this.aLoaded || this.bLoaded;
  }

  next() {
    this.fill();
    let result;
    if (this.aLoaded && this.bLoaded) {
      if (this.compare(this.b, this.a) < 0) {
        result = this.b;
        this.b = null;
        this.bLoaded = false;
      } else {
        result = this.a;
        this.a = null;
        this.aLoaded = false;
      }
    } else if (this.aLoaded) {
      result = this.a;
      this.a = null;
      this.aLoaded = false;
    } else if (this.bLoaded) {
      result = this.b;
      this.b = null;
      this.bLoaded = false;
    } else {
      throw new NoSuchElementError("merge exhausted");
    }
    return result;
  }

  *[Symbol.iterator]() {
    while (this.hasNext()) {
      yield this.next();
    }
  }
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced exactly.
class Random {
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

const MAX_VALUE = 2147483647;

/** Equal when the numbers are equal; the tag only shows which source an element came from. */
class Tagged {
  constructor(n, tag) {
    this.n = n;
    this.tag = tag;
  }

  compareTo(other) {
    return this.n < other.n ? -1 : this.n > other.n ? 1 : 0;
  }

  toString() {
    return `Tagged[n=${this.n}, tag=${this.tag}]`;
  }
}

/** Lazy arithmetic progression start, start + step, ... below stop (stop = MAX_VALUE for "infinite"). */
class Range {
  constructor(start, stop, step, pulled) {
    this.current = start;
    this.stop = stop;
    this.step = step;
    this.pulled = pulled;
  }

  hasNext() {
    return this.current < this.stop;
  }

  next() {
    if (!this.hasNext()) {
      throw new NoSuchElementError("range exhausted");
    }
    if (this.pulled !== null) {
      this.pulled[0]++;
    }
    const value = this.current;
    this.current += this.step;
    return value;
  }
}

function drain(iterator) {
  const out = [];
  while (iterator.hasNext()) {
    out.push(iterator.next());
  }
  return out;
}

/** A Java-style iterator over fixed values (List.of(...).iterator()). */
function it(...values) {
  let index = 0;
  return {
    hasNext: () => index < values.length,
    next() {
      if (index >= values.length) {
        throw new NoSuchElementError("no more elements");
      }
      return values[index++];
    },
  };
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function toStr(a) {
  return `[${a.map(String).join(", ")}]`;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function randomSorted(rng) {
  const values = [];
  const length = rng.nextInt(16);
  for (let i = 0; i < length; i++) {
    values.push(rng.nextInt(41) - 20);
  }
  values.sort((a, b) => a - b);
  return values;
}

function runTests() {
  const promptResult = drain(mergeIterators(it(5, 10, 15), it(3, 8, 9)));
  check(1, arraysEqual(promptResult, [3, 5, 8, 9, 10, 15]), `prompt example | Got: ${toStr(promptResult)}`);

  const cases = [
    [[], [], []],
    [[1], [], [1]],
    [[], [2], [2]],
    [[1, 2], [3, 4], [1, 2, 3, 4]],
    [[3, 4], [1, 2], [1, 2, 3, 4]],
    [[1, 1], [1], [1, 1, 1]],
    [[1, 3, 5, 7], [2], [1, 2, 3, 5, 7]],
    [[0, 0], [-1, 0], [-1, 0, 0, 0]],
  ];
  let number = 1;
  for (const c of cases) {
    number++;
    const result = drain(mergeIterators(it(...c[0]), it(...c[1])));
    check(number, arraysEqual(result, c[2]), `${toStr(c[0])} + ${toStr(c[1])} | Expected: ${toStr(c[2])}, Got: ${toStr(result)}`);
  }

  number++;
  const infinite = mergeIterators(new Range(0, MAX_VALUE, 2, null), new Range(1, MAX_VALUE, 2, null));
  const firstTen = [];
  for (let i = 0; i < 10; i++) {
    firstTen.push(infinite.next());
  }
  check(
    number,
    arraysEqual(firstTen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
    `two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: ${toStr(firstTen)}`
  );

  number++;
  const pulledA = [0];
  const pulledB = [0];
  const merged = mergeIterators(new Range(0, 1000, 2, pulledA), new Range(1, 1000, 2, pulledB));
  const taken = [];
  for (let i = 0; i < 5; i++) {
    taken.push(merged.next());
  }
  const totalPulled = pulledA[0] + pulledB[0];
  check(
    number,
    arraysEqual(taken, [0, 1, 2, 3, 4]) && totalPulled <= 7,
    `after taking 5 items only ${totalPulled} source elements were read (nothing is loaded up front)`
  );

  number++;
  const ties = drain(
    mergeIterators(it(new Tagged(1, "a"), new Tagged(2, "a")), it(new Tagged(1, "b"), new Tagged(2, "b")))
  );
  const keyed = drain(mergeIterators(it(1, 2), it(1, 2)));
  check(
    number,
    arraysEqual(keyed, [1, 1, 2, 2]) &&
      ties[0].tag === "a" &&
      ties[1].tag === "b" &&
      ties[2].tag === "a" &&
      ties[3].tag === "b",
    `equal values keep the first iterator's element first (stable) | Got: ${toStr(ties)}`
  );

  number++;
  const rng = new Random(172);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const a = randomSorted(rng);
    const b = randomSorted(rng);
    const expected = a.concat(b).sort((x, y) => x - y);
    if (!arraysEqual(drain(mergeIterators(it(...a), it(...b))), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random sorted inputs equal sorted(a + b) | Bad: ${bad}`);

  number++;
  const words = drain(mergeIterators(it("apple", "melon"), it("banana", "cherry", "zebra")));
  check(
    number,
    arraysEqual(words, ["apple", "banana", "cherry", "melon", "zebra"]),
    `works for any comparable items, e.g. strings | Got: ${toStr(words)}`
  );

  number++;
  const n = 300000;
  const streamed = mergeIterators(new Range(0, n, 2, null), new Range(1, n, 2, null));
  let total = 0;
  let previous = -1;
  let sortedStream = true;
  while (streamed.hasNext()) {
    const value = streamed.next();
    sortedStream = sortedStream && value > previous;
    previous = value;
    total++;
  }
  check(number, total === n && sortedStream, `${n} elements streamed through without building a list`);

  // Extra (Java): an exhausted merge throws NoSuchElementException and null sources are rejected.
  number++;
  const small = mergeIterators(it(1), it());
  small.next();
  const exhaustedThrows = throwsError(() => small.next(), NoSuchElementError);
  const nullRejected = throwsError(() => mergeIterators(null, it()), TypeError);
  check(
    number,
    exhaustedThrows && nullRejected && !small.hasNext(),
    "next() on an exhausted merge throws NoSuchElementError; null sources throw TypeError"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
