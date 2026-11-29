/*
 * This question was asked by Riot Games.
 *
 * Design and implement a HitCounter class that keeps track of requests (or
 * hits). It should support the following operations:
 *
 * record(timestamp): records a hit that happened at timestamp
 * total(): returns the total number of hits recorded
 * range(lower, upper): returns the number of hits that occurred between
 * timestamps lower and upper (inclusive)
 * Follow-up: What if our system has limited memory
 */

export {};

// Java used long timestamps; every value here stays far below 2^53, so plain numbers are exact.
class HitCounter {
  private timestamps: number[] = [];

  /**
   * Hits are kept in a sorted array of timestamps. Timestamps normally arrive in order, so record() is an
   * amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the array
   * stays sorted. range(lower, upper) is then two binary searches: the number of timestamps <= upper minus
   * the number < lower.
   *
   * Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
   * second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
   * becomes proportional to the window length, at the cost of range() answers being exact only at bucket
   * boundaries.
   *
   * Time Complexity: record O(1) amortized (O(n) if out of order), total O(1), range O(log n)
   * Space Complexity: O(n)
   */
  constructor() {}

  /** Records a hit that happened at the given timestamp. */
  record(timestamp: number): void {
    const size = this.timestamps.length;
    if (size > 0 && timestamp < this.timestamps[size - 1]) {
      const at = this.bisectRight(timestamp);
      this.timestamps.splice(at, 0, timestamp);
    } else {
      this.timestamps.push(timestamp);
    }
  }

  /** Returns the total number of hits recorded. */
  total(): number {
    return this.timestamps.length;
  }

  /** Returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper. */
  range(lower: number, upper: number): number {
    if (lower > upper) {
      return 0;
    }
    return this.bisectRight(upper) - this.bisectLeft(lower);
  }

  /** Number of timestamps strictly less than value. */
  private bisectLeft(value: number): number {
    let low = 0;
    let high = this.timestamps.length;
    while (low < high) {
      const mid = low + Math.trunc((high - low) / 2);
      if (this.timestamps[mid] < value) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return low;
  }

  /** Number of timestamps less than or equal to value. */
  private bisectRight(value: number): number {
    let low = 0;
    let high = this.timestamps.length;
    while (low < high) {
      const mid = low + Math.trunc((high - low) / 2);
      if (value < this.timestamps[mid]) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    return low;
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

function main(): void {
  const counter = new HitCounter();
  check(1, counter.total() === 0 && counter.range(0, 100) === 0, "empty counter");

  for (const t of [1, 2, 2, 5, 9, 9, 9, 20]) {
    counter.record(t);
  }

  check(2, counter.total() === 8, `total after 8 hits | Expected: 8, Got: ${counter.total()}`);

  const cases: number[][] = [
    [2, 9, 6],
    [3, 8, 1],
    [10, 19, 0],
    [0, 100, 8],
    [9, 9, 3],
    [20, 20, 1],
    [9, 2, 0],
  ];
  const names: string[] = [
    "both ends inclusive, duplicates counted",
    "only the hit at 5",
    "empty window between hits",
    "window covering everything",
    "single-timestamp window",
    "last timestamp",
    "lower > upper",
  ];
  let testNumber = 2;
  for (let i = 0; i < cases.length; i++) {
    testNumber++;
    const result = counter.range(cases[i][0], cases[i][1]);
    check(
      testNumber,
      result === cases[i][2],
      `range(${cases[i][0]}, ${cases[i][1]}) ${names[i]} | Expected: ${cases[i][2]}, Got: ${result}`,
    );
  }

  // Out-of-order arrival must not break later range queries.
  testNumber++;
  counter.record(4);
  const ok = counter.total() === 9 && counter.range(3, 5) === 2 && counter.range(2, 9) === 7;
  check(testNumber, ok, "out-of-order record(4) keeps ranges correct");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
