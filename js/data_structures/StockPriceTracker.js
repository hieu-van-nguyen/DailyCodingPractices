/*
 * This problem was asked by Two Sigma.
 *
 * You're tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
 *
 * Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
 */

"use strict";

/** Thrown by update/remove on an unknown timestamp (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** Small binary heap taking a comparator (stands in for java.util.PriorityQueue). */
class Heap {
  #items = [];
  #compare;

  constructor(compare) {
    this.#compare = compare;
  }

  isEmpty() {
    return this.#items.length === 0;
  }

  peek() {
    return this.#items.length === 0 ? null : this.#items[0];
  }

  add(item) {
    const items = this.#items;
    let i = items.length;
    items.push(item);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.#compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.#items;
    if (items.length === 0) return null;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.#compare(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.#compare(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/** A heap entry: a price at a timestamp. */
class Entry {
  constructor(price, timestamp) {
    this.price = price;
    this.timestamp = timestamp;
  }
}

// Exact arithmetic on doubles (stands in for java.math.BigDecimal): every finite double is an integer multiple of
// 2^-1074, so it is held as a BigInt count of 2^-1074 units; sums of such counts are exact.
const UNIT_BITS = 1074;
const float64 = new Float64Array(1);
const uint64 = new BigUint64Array(float64.buffer);

/** The exact value of a finite double, as a BigInt number of 2^-1074 units. */
function exactUnits(x) {
  float64[0] = x;
  const bits = uint64[0];
  const exponent = Number((bits >> 52n) & 0x7ffn);
  const fraction = bits & 0xfffffffffffffn;
  const mantissa = exponent === 0 ? fraction : fraction | (1n << 52n);
  const shift = exponent === 0 ? 0 : exponent - 1;
  const units = mantissa << BigInt(shift);
  return bits >> 63n ? -units : units;
}

function bitLength(n) {
  return n.toString(2).length;
}

function pow2(exponent) {
  const half = Math.trunc(exponent / 2);
  return 2 ** half * 2 ** (exponent - half); // split so neither factor over/underflows
}

/** sum (BigInt units of 2^-1074) divided by count, correctly rounded once to the nearest double. */
function exactAverage(sum, count) {
  if (sum === 0n) return 0;
  const negative = sum < 0n;
  const n = negative ? -sum : sum;
  const d = BigInt(count);
  // Scale so the integer quotient has about 66 bits, keeping a sticky bit for everything that is cut off, then
  // let Number(BigInt) round once (to nearest, ties to even).
  const shift = 66 - (bitLength(n) - bitLength(d));
  let numerator;
  let lost = 0n;
  if (shift >= 0) {
    numerator = n << BigInt(shift);
  } else {
    numerator = n >> BigInt(-shift);
    lost = n - (numerator << BigInt(-shift));
  }
  let quotient = numerator / d;
  const sticky = numerator % d !== 0n || lost !== 0n;
  quotient = quotient * 2n + (sticky ? 1n : 0n);
  const value = Number(quotient) * pow2(-(shift + 1 + UNIT_BITS));
  return negative ? -value : value;
}

/**
 * Datapoints live in a Map timestamp -> price, together with a running exact sum (an integer count of 2^-1074
 * units built from the exact binary value of each double, so repeated add/remove never drifts the way a double
 * total would) and a count. average() is therefore O(1). max() and min() use a max-heap and a min-heap of
 * (price, timestamp) entries with lazy deletion: update and remove do not search the heaps; an entry is simply
 * ignored, and popped, when it surfaces on top while the map no longer holds that exact (timestamp, price). Each
 * entry is popped at most once, so every operation is O(log n) amortised.
 *
 * "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
 * price, and a removed point no longer counts. max, min and average return null when there are none. add on an
 * existing timestamp throws RangeError (use update); update or remove on an unknown timestamp throws
 * NoSuchElementError. Prices must be finite numbers (NaN, infinities and non-numbers throw RangeError).
 *
 * Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
 * Space Complexity: O(n + number of updates) until stale heap entries are purged
 */
class StockPriceTracker {
  #prices = new Map();
  // Same ordering as the Python tuples (-price, timestamp) and (price, timestamp).
  #maxHeap = new Heap((a, b) => {
    const ka = -a.price;
    const kb = -b.price;
    return ka < kb ? -1 : ka > kb ? 1 : a.timestamp - b.timestamp;
  });
  #minHeap = new Heap((a, b) => (a.price < b.price ? -1 : a.price > b.price ? 1 : a.timestamp - b.timestamp));
  #total = 0n;

  static #checkPrice(price) {
    if (typeof price !== "number" || !Number.isFinite(price)) {
      throw new RangeError(`price must be a finite number, got ${price}`);
    }
  }

  #push(timestamp, price) {
    const entry = new Entry(price, timestamp);
    this.#maxHeap.add(entry);
    this.#minHeap.add(entry);
  }

  add(timestamp, price) {
    StockPriceTracker.#checkPrice(price);
    if (this.#prices.has(timestamp)) {
      throw new RangeError(`timestamp ${timestamp} already has a price; use update`);
    }
    this.#prices.set(timestamp, price);
    this.#total += exactUnits(price);
    this.#push(timestamp, price);
  }

  update(timestamp, price) {
    StockPriceTracker.#checkPrice(price);
    if (!this.#prices.has(timestamp)) {
      throw new NoSuchElementError(`unknown timestamp ${timestamp}`);
    }
    const old = this.#prices.get(timestamp);
    this.#total += exactUnits(price) - exactUnits(old);
    this.#prices.set(timestamp, price);
    if (price !== old) {
      this.#push(timestamp, price);
    }
  }

  remove(timestamp) {
    if (!this.#prices.has(timestamp)) {
      throw new NoSuchElementError(`unknown timestamp ${timestamp}`);
    }
    const old = this.#prices.get(timestamp);
    this.#prices.delete(timestamp);
    this.#total -= exactUnits(old);
  }

  #isLive(entry) {
    return this.#prices.has(entry.timestamp) && this.#prices.get(entry.timestamp) === entry.price;
  }

  /** Highest current price, or null when the tracker is empty. */
  max() {
    while (!this.#maxHeap.isEmpty() && !this.#isLive(this.#maxHeap.peek())) {
      this.#maxHeap.poll();
    }
    return this.#maxHeap.isEmpty() ? null : this.#maxHeap.peek().price;
  }

  /** Lowest current price, or null when the tracker is empty. */
  min() {
    while (!this.#minHeap.isEmpty() && !this.#isLive(this.#minHeap.peek())) {
      this.#minHeap.poll();
    }
    return this.#minHeap.isEmpty() ? null : this.#minHeap.peek().price;
  }

  /** Average of the current prices (exact sum, one final rounding to double), or null when empty. */
  average() {
    return this.#prices.size === 0 ? null : exactAverage(this.#total, this.#prices.size);
  }

  size() {
    return this.#prices.size;
  }
}

// --- Test Suite ---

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

/** True when the action throws the kind of error the tracker uses for bad input (RangeError / NoSuchElementError). */
function raises(action) {
  try {
    action();
    return false;
  } catch (e) {
    return e instanceof RangeError || e instanceof NoSuchElementError;
  }
}

function runTests() {
  let tracker = new StockPriceTracker();
  let ok = tracker.max() === null && tracker.min() === null && tracker.average() === null && tracker.size() === 0;
  check(1, ok, "an empty tracker has no max, min or average");

  tracker.add(1600000000, 100.0);
  tracker.add(1600000060, 105.5);
  tracker.add(1600000120, 98.25);
  ok = tracker.max() === 105.5 && tracker.min() === 98.25
    && Math.abs(tracker.average() - (100 + 105.5 + 98.25) / 3) < 1e-12;
  check(2, ok, `three datapoints: max 105.5, min 98.25, average ${tracker.average().toFixed(4)}`);

  tracker.update(1600000060, 90.0);
  ok = tracker.max() === 100.0 && tracker.min() === 90.0
    && Math.abs(tracker.average() - (100 + 90 + 98.25) / 3) < 1e-12;
  check(3, ok, `updating the old maximum down to 90 moves max to 100 and min to 90 | Got: ${tracker.max()}, ${tracker.min()}`);

  tracker.remove(1600000000);
  ok = tracker.max() === 98.25 && tracker.min() === 90.0 && tracker.size() === 2;
  check(4, ok, `removing the 100 datapoint leaves max 98.25 | Got: ${tracker.max()}`);

  tracker.update(1600000060, 90.0);
  tracker.update(1600000060, 99.0);
  tracker.update(1600000060, 90.0);
  ok = tracker.min() === 90.0 && tracker.max() === 98.25;
  check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)");

  // The Python test also feeds "9" and True; Java could not express wrong types, so its test uses a NaN update
  // and a -infinity add instead. Those same actions are kept here.
  const t = tracker;
  const actions = [
    () => t.add(1600000060, 1),
    () => t.update(5, 1),
    () => t.remove(5),
    () => t.add(7, NaN),
    () => t.add(7, Infinity),
    () => t.add(7, -Infinity),
    () => t.update(1600000060, NaN),
  ];
  let errors = 0;
  for (const action of actions) {
    if (raises(action)) {
      errors++;
    }
  }
  check(6, errors === 7 && tracker.size() === 2 && tracker.min() === 90.0 && tracker.max() === 98.25,
    "duplicate add, unknown update/remove and non-finite prices are rejected without changing state");

  tracker = new StockPriceTracker();
  for (let i = 0; i < 1000; i++) {
    tracker.add(i, 0.1);
  }
  for (let i = 0; i < 1000; i++) {
    tracker.remove(i);
  }
  tracker.add(5, 0.1);
  check(7, tracker.average() === 0.1, `the exact running sum has no double drift after 1000 adds and removes `
    + `(average is exactly 0.1) | Got: ${tracker.average()}`);

  let testNumber = 7;
  const seedsAndSpans = [[176, 8], [177, 60], [178, 1000]];
  const unitsCache = new Map(); // oracle speed-up: prices repeat a lot
  const cachedUnits = (v) => {
    let u = unitsCache.get(v);
    if (u === undefined) {
      u = exactUnits(v);
      unitsCache.set(v, u);
    }
    return u;
  };
  for (const [seed, span] of seedsAndSpans) {
    testNumber++;
    const rng = new SeededRandom(seed);
    const subject = new StockPriceTracker();
    const oracle = new Map();
    let bad = null;
    for (let step = 0; step < 5000; step++) {
      const timestamp = rng.nextInt(span);
      const price = rng.nextBoolean() ? 1 + rng.nextInt(50) : Math.round((1 + rng.nextDouble() * 49) * 100) / 100.0;
      if (!oracle.has(timestamp)) {
        subject.add(timestamp, price);
        oracle.set(timestamp, price);
      } else if (rng.nextDouble() < 0.5) {
        subject.update(timestamp, price);
        oracle.set(timestamp, price);
      } else {
        subject.remove(timestamp);
        oracle.delete(timestamp);
      }
      if (oracle.size > 0) {
        let sum = 0n;
        let expectedMax = -Infinity;
        let expectedMin = Infinity;
        for (const v of oracle.values()) {
          sum += cachedUnits(v);
          expectedMax = Math.max(expectedMax, v);
          expectedMin = Math.min(expectedMin, v);
        }
        const exact = exactAverage(sum, oracle.size);
        if (subject.max() !== expectedMax || subject.min() !== expectedMin || subject.average() !== exact) {
          bad = `mismatch at step ${step}`;
          break;
        }
      } else if (subject.max() !== null || subject.average() !== null) {
        bad = `expected empty at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `5000 seeded random add/update/remove over ${span} timestamps: max, `
      + `min and average match a recomputation after every step | ${bad === null ? "" : bad}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
