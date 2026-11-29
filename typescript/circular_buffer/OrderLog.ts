/*
 * This problem was asked by Twitter.
 *
 * You run an e-commerce website and want to record the last N order ids in a
 * log. Implement a data structure to accomplish this, with the following API:
 *
 * record(orderId): adds the orderId to the log
 * getLast(i): gets the ith last element from the log. i is guaranteed to be
 * smaller than or equal to N.
 *
 * You should be as efficient with time and space as possible.
 *
 * Design note: getLast uses 1-based indexing, matching "the 1st last / most
 * recent element" as i=1, up through i=N for the oldest element still
 * retained in the last-N window.
 */

export {};

/** Thrown by getLast for an out-of-range i (the Java IndexOutOfBoundsException). */
class IndexOutOfBoundsError extends Error {}

class OrderLog<T> {
  private readonly capacity: number;
  private readonly buffer: (T | undefined)[];
  // The Java long counter is a plain number here: it would take 2^53 records to lose precision.
  private totalRecorded = 0;

  /**
   * Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
   * overwritten in place. A capacity of zero or less throws an Error (the Java IllegalArgumentException).
   *
   * Time Complexity: O(1) for both record and getLast
   * Space Complexity: O(N)
   */
  constructor(capacity: number) {
    if (capacity <= 0) {
      throw new Error("capacity must be positive");
    }
    this.capacity = capacity;
    this.buffer = new Array<T | undefined>(capacity).fill(undefined);
  }

  /** Adds the order id to the log, overwriting the oldest one once N have been recorded. */
  record(orderId: T): void {
    const idx = this.totalRecorded % this.capacity;
    this.buffer[idx] = orderId;
    this.totalRecorded++;
  }

  /**
   * Returns the ith last order id (1 = most recent). Throws IndexOutOfBoundsError unless
   * 1 <= i <= min(recorded so far, N).
   */
  getLast(i: number): T {
    const available = Math.min(this.totalRecorded, this.capacity);
    if (i < 1 || i > available) {
      throw new IndexOutOfBoundsError(`i must be between 1 and ${available}, got ${i}`);
    }

    const idx = (this.totalRecorded - i) % this.capacity;
    return this.buffer[idx] as T;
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
  // Test 1: basic most-recent lookup (i=1).
  const log = new OrderLog<number>(3);
  for (const orderId of [10, 20, 30, 40, 50]) {
    log.record(orderId);
  }
  check(1, log.getLast(1) === 50, "most recent lookup (i=1)");

  // Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
  // 10 and 20).
  check(2, log.getLast(3) === 30, "i=N returns the oldest retained order");

  // Test 3: middle index.
  check(3, log.getLast(2) === 40, "middle index");

  // Test 4: log with fewer records than capacity.
  const smallLog = new OrderLog<number>(5);
  smallLog.record(1);
  smallLog.record(2);
  check(4, smallLog.getLast(1) === 2 && smallLog.getLast(2) === 1, "log with fewer records than capacity");

  // Test 5: out-of-range i raises.
  let raised = false;
  try {
    smallLog.getLast(3);
  } catch (e: unknown) {
    raised = e instanceof IndexOutOfBoundsError;
  }
  check(5, raised, "out-of-range i raises IndexOutOfBoundsException");

  // Test 6: i=0 raises.
  raised = false;
  try {
    log.getLast(0);
  } catch (e: unknown) {
    raised = e instanceof IndexOutOfBoundsError;
  }
  check(6, raised, "i=0 raises IndexOutOfBoundsException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
