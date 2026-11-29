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

export {};

/** Java-style iterator (named JIterator to avoid clashing with the built-in global Iterator). */
interface JIterator<T> {
  hasNext(): boolean;
  next(): T;
}

/** Thrown where Java throws NoSuchElementException. */
class NoSuchElementError extends Error {
}

/** Natural ordering of numbers/strings (Java's Comparable for Integer / String). */
function naturalOrder<T extends number | string>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer merge, with the
 * "pointers" being the iterators themselves). Each `next()` returns the smaller of the two heads and
 * advances only that iterator (on the following call), so the inputs are consumed lazily, one element at a
 * time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On equal heads the first
 * iterator's element comes first (stable). When one iterator ends, the rest of the other is passed through.
 * Nothing is read from either source until the result is first queried.
 *
 * `compare` replaces Java's Comparable: it defaults to the natural order of numbers and strings.
 * A null source throws TypeError (Java: NullPointerException).
 *
 * Time Complexity: O(n + m) total, O(1) per element produced
 * Space Complexity: O(1)
 */
function mergeIterators<T>(first: JIterator<T>, second: JIterator<T>,
                           compare: (a: T, b: T) => number = naturalOrder as unknown as (a: T, b: T) => number): JIterator<T> {
  if (first === null || first === undefined) {
    throw new TypeError("first");
  }
  if (second === null || second === undefined) {
    throw new TypeError("second");
  }
  return new MergedIterator<T>(first, second, compare);
}

class MergedIterator<T> implements JIterator<T> {
  private readonly first: JIterator<T>;
  private readonly second: JIterator<T>;
  private readonly compare: (a: T, b: T) => number;
  private a: T | undefined = undefined;
  private b: T | undefined = undefined;
  private aLoaded: boolean = false;
  private bLoaded: boolean = false;
  private aDone: boolean = false;
  private bDone: boolean = false;

  constructor(first: JIterator<T>, second: JIterator<T>, compare: (a: T, b: T) => number) {
    this.first = first;
    this.second = second;
    this.compare = compare;
  }

  /** Makes sure each head slot holds its next element, unless that source is exhausted. */
  private fill(): void {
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

  hasNext(): boolean {
    this.fill();
    return this.aLoaded || this.bLoaded;
  }

  next(): T {
    this.fill();
    let result: T;
    if (this.aLoaded && this.bLoaded) {
      if (this.compare(this.b as T, this.a as T) < 0) {
        result = this.b as T;
        this.b = undefined;
        this.bLoaded = false;
      } else {
        result = this.a as T;
        this.a = undefined;
        this.aLoaded = false;
      }
    } else if (this.aLoaded) {
      result = this.a as T;
      this.a = undefined;
      this.aLoaded = false;
    } else if (this.bLoaded) {
      result = this.b as T;
      this.b = undefined;
      this.bLoaded = false;
    } else {
      throw new NoSuchElementError("merged iterator exhausted");
    }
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

/** Equal when the numbers are equal; the tag only shows which source an element came from. */
class Tagged {
  readonly n: number;
  readonly tag: string;

  constructor(n: number, tag: string) {
    this.n = n;
    this.tag = tag;
  }

  toString(): string {
    return `Tagged[n=${this.n}, tag=${this.tag}]`;
  }
}

function compareTagged(a: Tagged, b: Tagged): number {
  return a.n < b.n ? -1 : a.n > b.n ? 1 : 0;
}

/** Lazy arithmetic progression start, start + step, ... below stop (stop = 2147483647 for "infinite"). */
class Range implements JIterator<number> {
  private readonly step: number;
  private readonly stop: number;
  private readonly pulled: number[] | null;
  private current: number;

  constructor(start: number, stop: number, step: number, pulled: number[] | null) {
    this.current = start;
    this.stop = stop;
    this.step = step;
    this.pulled = pulled;
  }

  hasNext(): boolean {
    return this.current < this.stop;
  }

  next(): number {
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

const INT_MAX = 2147483647;

function drain<T>(iterator: JIterator<T>): T[] {
  const out: T[] = [];
  while (iterator.hasNext()) {
    out.push(iterator.next());
  }
  return out;
}

/** Iterator over a snapshot of the given values (List.of(...).iterator()). */
function listIterator<T>(values: readonly T[]): JIterator<T> {
  let index = 0;
  return {
    hasNext: (): boolean => index < values.length,
    next: (): T => {
      if (index >= values.length) {
        throw new NoSuchElementError("list iterator exhausted");
      }
      return values[index++];
    },
  };
}

function it(...values: number[]): JIterator<number> {
  return listIterator(values);
}

function listEquals<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java List.toString() style: [a, b]. */
function fmt<T>(list: readonly T[]): string {
  return `[${list.map((x) => String(x)).join(", ")}]`;
}

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function randomSorted(rng: () => number): number[] {
  const values: number[] = [];
  const length = nextInt(rng, 16);
  for (let i = 0; i < length; i++) {
    values.push(nextInt(rng, 41) - 20);
  }
  values.sort((x, y) => x - y);
  return values;
}

function main(): void {
  const promptResult = drain(mergeIterators(it(5, 10, 15), it(3, 8, 9)));
  check(1, listEquals(promptResult, [3, 5, 8, 9, 10, 15]), `prompt example | Got: ${fmt(promptResult)}`);

  const cases: [number[], number[], number[]][] = [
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
    const result = drain(mergeIterators(listIterator(c[0]), listIterator(c[1])));
    check(number, listEquals(result, c[2]), `${fmt(c[0])} + ${fmt(c[1])} | Expected: ${fmt(c[2])}, Got: ${fmt(result)}`);
  }

  number++;
  const infinite = mergeIterators(new Range(0, INT_MAX, 2, null), new Range(1, INT_MAX, 2, null));
  const firstTen: number[] = [];
  for (let i = 0; i < 10; i++) {
    firstTen.push(infinite.next());
  }
  check(number, listEquals(firstTen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
    `two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: ${fmt(firstTen)}`);

  number++;
  const pulledA = [0];
  const pulledB = [0];
  const merged = mergeIterators(new Range(0, 1000, 2, pulledA), new Range(1, 1000, 2, pulledB));
  const taken: number[] = [];
  for (let i = 0; i < 5; i++) {
    taken.push(merged.next());
  }
  const totalPulled = pulledA[0] + pulledB[0];
  check(number, listEquals(taken, [0, 1, 2, 3, 4]) && totalPulled <= 7,
    `after taking 5 items only ${totalPulled} source elements were read (nothing is loaded up front)`);

  number++;
  const ties = drain(mergeIterators<Tagged>(
    listIterator([new Tagged(1, "a"), new Tagged(2, "a")]),
    listIterator([new Tagged(1, "b"), new Tagged(2, "b")]), compareTagged));
  const keyed = drain(mergeIterators(it(1, 2), it(1, 2)));
  check(number, listEquals(keyed, [1, 1, 2, 2]) && ties[0].tag === "a"
      && ties[1].tag === "b" && ties[2].tag === "a"
      && ties[3].tag === "b",
    `equal values keep the first iterator's element first (stable) | Got: ${fmt(ties)}`);

  number++;
  const rng = mulberry32(172);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const a = randomSorted(rng);
    const b = randomSorted(rng);
    const expected = [...a, ...b];
    expected.sort((x, y) => x - y);
    if (!listEquals(drain(mergeIterators(listIterator(a), listIterator(b))), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random sorted inputs equal sorted(a + b) | Bad: ${bad}`);

  number++;
  const words = drain(mergeIterators(
    listIterator(["apple", "melon"]), listIterator(["banana", "cherry", "zebra"])));
  check(number, listEquals(words, ["apple", "banana", "cherry", "melon", "zebra"]),
    `works for any comparable items, e.g. strings | Got: ${fmt(words)}`);

  number++;
  const n = 300_000;
  const streamed = mergeIterators(new Range(0, n, 2, null), new Range(1, n, 2, null));
  let total = 0;
  let previous = -1;
  let sortedStream = true;
  while (streamed.hasNext()) {
    const value = streamed.next();
    sortedStream = (value > previous) && sortedStream;
    previous = value;
    total++;
  }
  check(number, total === n && sortedStream, `${n} elements streamed through without building a list`);

  // Extra (Java): an exhausted merge throws NoSuchElementError and null sources are rejected.
  number++;
  const small = mergeIterators(it(1), it());
  small.next();
  let exhaustedThrows = false;
  try {
    small.next();
  } catch (e: unknown) {
    exhaustedThrows = e instanceof NoSuchElementError;
  }
  let nullRejected = false;
  try {
    mergeIterators(null as unknown as JIterator<number>, it());
  } catch (e: unknown) {
    nullRejected = e instanceof TypeError;
  }
  check(number, exhaustedThrows && nullRejected && !small.hasNext(),
    "next() on an exhausted merge throws NoSuchElementError; null sources throw TypeError (NullPointerException)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
