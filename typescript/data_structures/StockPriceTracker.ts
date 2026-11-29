/*
 * This problem was asked by Two Sigma.
 *
 * You’re tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
 *
 * Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
 */

export {};

class IllegalArgumentError extends Error {}

class NoSuchElementError extends Error {}

// Exact binary value of a double as an integer scaled by 2^1074 (the smallest subnormal is 2^-1074), so every
// finite double is an exact bigint and sums never drift (plays the role of Java's BigDecimal(double)).
const SCALE_BITS = 1074n;
const f64 = new Float64Array(1);
const u64 = new BigUint64Array(f64.buffer);

function toScaled(value: number): bigint {
  f64[0] = value;
  const bits = u64[0];
  const negative = (bits >> 63n) === 1n;
  const exponent = Number((bits >> 52n) & 0x7ffn);
  const fraction = bits & 0xfffffffffffffn;
  const mantissa = exponent === 0 ? fraction : fraction | (1n << 52n);
  const shift = BigInt(exponent === 0 ? 0 : exponent - 1);
  const magnitude = mantissa << shift;
  return negative ? -magnitude : magnitude;
}

function bitLength(x: bigint): number {
  return x === 0n ? 0 : x.toString(2).length;
}

/** num / den rounded once, correctly (ties to even), to the nearest double. den must be positive. */
function ratioToDouble(num: bigint, den: bigint): number {
  if (num === 0n) {
    return 0;
  }
  const negative = num < 0n;
  const n = negative ? -num : num;
  const k = 64 + bitLength(den) - bitLength(n);
  let q: bigint;
  let rem: bigint;
  if (k >= 0) {
    const scaled = n << BigInt(k);
    q = scaled / den;
    rem = scaled % den;
  } else {
    const d = den << BigInt(-k);
    q = n / d;
    rem = n % d;
  }
  q = (q << 1n) | (rem === 0n ? 0n : 1n); // sticky bit keeps the rounding of Number(q) correct
  const result = Number(q) * Math.pow(2, -(k + 1));
  return negative ? -result : result;
}

function exactAverage(scaledSum: bigint, count: number): number {
  return ratioToDouble(scaledSum, BigInt(count) << SCALE_BITS);
}

interface Entry {
  readonly price: number;
  readonly timestamp: number;
}

/** Binary heap ordered by a comparator (the smallest element according to it is on top). */
class Heap<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  peek(): T {
    return this.items[0];
  }

  add(item: T): void {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.compare(a[i], a[p]) >= 0) {
        break;
      }
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  poll(): T {
    const a = this.items;
    const top = a[0];
    const last = a.pop() as T;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.compare(a[l], a[m]) < 0) {
          m = l;
        }
        if (r < a.length && this.compare(a[r], a[m]) < 0) {
          m = r;
        }
        if (m === i) {
          break;
        }
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Datapoints live in a map timestamp -> price, together with a running exact sum (an integer scaled by 2^1074
 * built from the exact binary value of each double, so repeated add/remove never drifts the way a double total
 * would) and a count. average() is therefore O(1). max() and min() use a max-heap and a min-heap of
 * (price, timestamp) entries with lazy deletion: update and remove do not search the heaps; an entry is simply
 * ignored, and popped, when it surfaces on top while the map no longer holds that exact (timestamp, price). Each
 * entry is popped at most once, so every operation is O(log n) amortised.
 *
 * "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
 * price, and a removed point no longer counts. max, min and average return null when there are none. add on an
 * existing timestamp throws IllegalArgumentError (use update); update or remove on an unknown
 * timestamp throws NoSuchElementError. Prices must be finite numbers (NaN and infinities throw
 * IllegalArgumentError). Timestamps are numbers (Java long); they stay far below 2^53 here.
 *
 * Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
 * Space Complexity: O(n + number of updates) until stale heap entries are purged
 */
class StockPriceTracker {
  private readonly prices: Map<number, number> = new Map<number, number>();
  // Same ordering as the Python tuples (-price, timestamp) and (price, timestamp).
  private readonly maxHeap: Heap<Entry> = new Heap<Entry>((a, b) => {
    const byPrice = -a.price < -b.price ? -1 : -a.price > -b.price ? 1 : 0;
    return byPrice !== 0 ? byPrice : a.timestamp - b.timestamp;
  });
  private readonly minHeap: Heap<Entry> = new Heap<Entry>((a, b) => {
    const byPrice = a.price < b.price ? -1 : a.price > b.price ? 1 : 0;
    return byPrice !== 0 ? byPrice : a.timestamp - b.timestamp;
  });
  private total = 0n;

  private static checkPrice(price: number): void {
    if (Number.isNaN(price) || !Number.isFinite(price)) {
      throw new IllegalArgumentError(`price must be a finite number, got ${price}`);
    }
  }

  private push(timestamp: number, price: number): void {
    const entry: Entry = { price, timestamp };
    this.maxHeap.add(entry);
    this.minHeap.add(entry);
  }

  add(timestamp: number, price: number): void {
    StockPriceTracker.checkPrice(price);
    if (this.prices.has(timestamp)) {
      throw new IllegalArgumentError(`timestamp ${timestamp} already has a price; use update`);
    }
    this.prices.set(timestamp, price);
    this.total += toScaled(price);
    this.push(timestamp, price);
  }

  update(timestamp: number, price: number): void {
    StockPriceTracker.checkPrice(price);
    const old = this.prices.get(timestamp);
    if (old === undefined) {
      throw new NoSuchElementError(`unknown timestamp ${timestamp}`);
    }
    this.total = this.total + toScaled(price) - toScaled(old);
    this.prices.set(timestamp, price);
    if (price !== old) {
      this.push(timestamp, price);
    }
  }

  remove(timestamp: number): void {
    const old = this.prices.get(timestamp);
    if (old === undefined) {
      throw new NoSuchElementError(`unknown timestamp ${timestamp}`);
    }
    this.prices.delete(timestamp);
    this.total -= toScaled(old);
  }

  private isLive(entry: Entry): boolean {
    const current = this.prices.get(entry.timestamp);
    return current !== undefined && current === entry.price;
  }

  /** Highest current price, or null when the tracker is empty. */
  max(): number | null {
    while (!this.maxHeap.isEmpty() && !this.isLive(this.maxHeap.peek())) {
      this.maxHeap.poll();
    }
    return this.maxHeap.isEmpty() ? null : this.maxHeap.peek().price;
  }

  /** Lowest current price, or null when the tracker is empty. */
  min(): number | null {
    while (!this.minHeap.isEmpty() && !this.isLive(this.minHeap.peek())) {
      this.minHeap.poll();
    }
    return this.minHeap.isEmpty() ? null : this.minHeap.peek().price;
  }

  /** Average of the current prices (exact sum, one final rounding to double), or null when empty. */
  average(): number | null {
    return this.prices.size === 0 ? null : exactAverage(this.total, this.prices.size);
  }

  size(): number {
    return this.prices.size;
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

/** Java Double.toString-like text for the values used in descriptions (integral doubles keep ".0"). */
function jd(x: number | null): string {
  if (x === null) {
    return "null";
  }
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function raises(action: () => void): boolean {
  try {
    action();
    return false;
  } catch (expected: unknown) {
    if (expected instanceof IllegalArgumentError || expected instanceof NoSuchElementError) {
      return true;
    }
    throw expected;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  let tracker = new StockPriceTracker();
  let ok = tracker.max() === null && tracker.min() === null && tracker.average() === null && tracker.size() === 0;
  check(1, ok, "an empty tracker has no max, min or average");

  tracker.add(1600000000, 100.0);
  tracker.add(1600000060, 105.5);
  tracker.add(1600000120, 98.25);
  ok = tracker.max() === 105.5 && tracker.min() === 98.25
    && Math.abs((tracker.average() as number) - (100 + 105.5 + 98.25) / 3) < 1e-12;
  check(2, ok, `three datapoints: max 105.5, min 98.25, average ${(tracker.average() as number).toFixed(4)}`);

  tracker.update(1600000060, 90.0);
  ok = tracker.max() === 100.0 && tracker.min() === 90.0
    && Math.abs((tracker.average() as number) - (100 + 90 + 98.25) / 3) < 1e-12;
  check(3, ok, `updating the old maximum down to 90 moves max to 100 and min to 90 | Got: ${jd(tracker.max())}, ${jd(tracker.min())}`);

  tracker.remove(1600000000);
  ok = tracker.max() === 98.25 && tracker.min() === 90.0 && tracker.size() === 2;
  check(4, ok, `removing the 100 datapoint leaves max 98.25 | Got: ${jd(tracker.max())}`);

  tracker.update(1600000060, 90.0);
  tracker.update(1600000060, 99.0);
  tracker.update(1600000060, 90.0);
  ok = tracker.min() === 90.0 && tracker.max() === 98.25;
  check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)");

  // The Python test also feeds "9" and True; wrong types cannot be expressed with a number parameter in
  // strict TypeScript, so an update with NaN and a -infinity add take their places.
  const t = tracker;
  const actions: Array<() => void> = [
    () => t.add(1600000060, 1),
    () => t.update(5, 1),
    () => t.remove(5),
    () => t.add(7, Number.NaN),
    () => t.add(7, Number.POSITIVE_INFINITY),
    () => t.add(7, Number.NEGATIVE_INFINITY),
    () => t.update(1600000060, Number.NaN),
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
    + `(average is exactly 0.1) | Got: ${jd(tracker.average())}`);

  let testNumber = 7;
  const seedsAndSpans: number[][] = [[176, 8], [177, 60], [178, 1000]];
  for (const [seed, span] of seedsAndSpans) {
    testNumber++;
    const next = mulberry32(seed);
    const nextInt = (n: number): number => Math.floor(next() * n);
    const subject = new StockPriceTracker();
    const oracle = new Map<number, number>();
    let bad: string | null = null;
    for (let step = 0; step < 5000; step++) {
      const timestamp = nextInt(span);
      const price = next() < 0.5 ? 1 + nextInt(50) : Math.round((1 + next() * 49) * 100) / 100.0;
      if (!oracle.has(timestamp)) {
        subject.add(timestamp, price);
        oracle.set(timestamp, price);
      } else if (next() < 0.5) {
        subject.update(timestamp, price);
        oracle.set(timestamp, price);
      } else {
        subject.remove(timestamp);
        oracle.delete(timestamp);
      }
      if (oracle.size > 0) {
        let sum = 0n;
        let expectedMax = Number.NEGATIVE_INFINITY;
        let expectedMin = Number.POSITIVE_INFINITY;
        for (const v of oracle.values()) {
          sum += toScaled(v);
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

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
