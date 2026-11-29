/*
 * This problem was asked by Stripe.
 *
 * Write a map implementation with a get function that lets you retrieve
 * the value of a key at a particular time.
 *
 * It should contain the following methods:
 *
 * set(key, value, time): sets key to value for t = time.
 * get(key, time): gets the key at t = time.
 * The map should work like this. If we set a key at a particular time, it
 * will maintain that value forever or until it gets set at a later time.
 * In other words, when we get a key at a time, it should return the value
 * that was set for that key set at the most recent time.
 *
 * Consider the following examples:
 *
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 2) # set key 1 to value 2 at time 2
 * d.get(1, 1) # get key 1 at time 1 should be 1
 * d.get(1, 3) # get key 1 at time 3 should be 2
 * d.set(1, 1, 5) # set key 1 to value 1 at time 5
 * d.get(1, 0) # get key 1 at time 0 should be null
 * d.get(1, 10) # get key 1 at time 10 should be 1
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 0) # set key 1 to value 2 at time 0
 * d.get(1, 0) # get key 1 at time 0 should be 2
 *
 * Erratum: under the rule stated above ("the value set at the most recent
 * time <= the query time"), the prompt's own 6th line is inconsistent with
 * the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
 * return 1 (a value *was* set for time 0), not null, by the very rule the
 * prompt just defined. Every other line in the prompt's trace (including
 * the last three, which require last-write-wins between two sets made at
 * the *same* timestamp) is consistent with the standard rule, so that's
 * what's implemented and tested here; the one contradictory line is
 * treated as a prompt typo rather than a spec to satisfy.
 */

export {};

/** The two parallel lists kept for one key. */
class History<V> {
  readonly times: number[] = [];
  readonly values: V[] = [];
}

/**
 * Each key maps to two parallel lists: `times` (non-decreasing, since set() calls are appended in time
 * order) and `values`. get() binary searches `times` for the rightmost entry <= the query time --
 * an upper-bound search (not a lower-bound one) is what makes two set() calls at the *same* timestamp
 * resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
 * equal-time runs.
 *
 * Times are `number` (Java long): every test time stays far below 2^53.
 *
 * Time Complexity: O(log k) per get (k = number of set() calls for that key), O(1) amortized per set
 * Space Complexity: O(k) per key
 */
class TimeBasedMap<K, V> {
  private readonly histories: Map<K, History<V>> = new Map();

  /** Sets key to value for t = time. */
  set(key: K, value: V, time: number): void {
    let history = this.histories.get(key);
    if (history === undefined) {
      history = new History<V>();
      this.histories.set(key, history);
    }
    history.times.push(time);
    history.values.push(value);
  }

  /**
   * Returns the value set for the key at the most recent time <= the given time (the last write wins among
   * equal times), or `null` if the key is unknown or the time precedes its earliest set().
   */
  get(key: K, time: number): V | null {
    const history = this.histories.get(key);
    if (history === undefined) {
      return null;
    }

    // Upper bound: first index whose time is > the query time.
    let lo = 0;
    let hi = history.times.length;
    while (lo < hi) {
      const mid = lo + Math.trunc((hi - lo) / 2);
      if (history.times[mid] <= time) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    const index = lo - 1;
    if (index < 0) {
      return null;
    }

    return history.values[index];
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
  const d = new TimeBasedMap<number, number>();
  d.set(1, 1, 0);
  d.set(1, 2, 2);

  const result1 = d.get(1, 1);
  check(1, result1 === 1, `get(1, 1) | Expected: 1, Got: ${result1}`);

  const result2 = d.get(1, 3);
  check(2, result2 === 2, `get(1, 3) | Expected: 2, Got: ${result2}`);

  d.set(1, 1, 5);
  const result3 = d.get(1, 10);
  check(3, result3 === 1, `get(1, 10) | Expected: 1, Got: ${result3}`);

  // Querying before the earliest set() for a key returns null.
  const d2 = new TimeBasedMap<number, number>();
  d2.set(1, 100, 5);
  const result4 = d2.get(1, 2);
  check(4, result4 === null, `get before earliest set | Expected: null, Got: ${result4}`);

  // Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
  // gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
  const d3 = new TimeBasedMap<number, number>();
  d3.set(1, 1, 0);
  d3.set(1, 2, 0);
  const result5 = d3.get(1, 0);
  check(5, result5 === 2, `Last-write-wins at same timestamp | Expected: 2, Got: ${result5}`);

  // Unknown key.
  const result6 = d.get(999, 0);
  check(6, result6 === null, `get(unknown key) | Expected: null, Got: ${result6}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
