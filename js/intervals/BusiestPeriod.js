/*
 * This problem was asked by Amazon.
 *
 * You are given a list of data entries that represent entries and exits of
 * groups of people into a building. An entry looks like this:
 *
 * {"timestamp": 1526579928, count: 3, "type": "enter"}
 *
 * This means 3 people entered the building. An exit looks like this:
 *
 * {"timestamp": 1526580382, count: 2, "type": "exit"}
 *
 * This means that 2 people exited the building. timestamp is in Unix time.
 *
 * Find the busiest period in the building, that is, the time with the most
 * people in the building. Return it as a pair of (start, end) timestamps.
 * You can assume the building always starts off and ends up empty, i.e.
 * with 0 people inside.
 *
 * (The prompt's example writes `count` without quotes; the key is "count"
 * in the data used here. In JavaScript each entry is an Entry object with the
 * fields timestamp, count and type.)
 */

"use strict";

/** One data entry: `type` is "enter" or "exit" (anything other than "enter" counts as an exit). */
class Entry {
  constructor(timestamp, count, type) {
    this.timestamp = timestamp;
    this.count = count;
    this.type = type;
  }
}

/** Number addition that throws RangeError when the result is not a safe integer (Java's Math.addExact). */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("integer overflow");
  }
  return sum;
}

/**
 * Sweep line. Events are grouped by timestamp and sorted; after applying every event at one timestamp
 * the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is a
 * candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
 * counts, so a momentary enters-first peak that never really existed is not reported.
 *
 * Returns [start, end] of the first period (earliest) that holds the maximum occupancy, or null for no
 * entries. The input need not be sorted and is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function busiestPeriod(entries) {
  if (entries.length === 0) {
    return null;
  }

  const netChange = new Map();
  for (const entry of entries) {
    const delta = entry.type === "enter" ? entry.count : -entry.count;
    netChange.set(entry.timestamp, netChange.has(entry.timestamp) ? addExact(netChange.get(entry.timestamp), delta) : delta);
  }

  const timestamps = Array.from(netChange.keys()).sort((a, b) => a - b);
  let occupancy = 0;
  let bestCount = -1;
  let bestPeriod = null;
  for (let i = 0; i < timestamps.length - 1; i++) {
    const timestamp = timestamps[i];
    occupancy += netChange.get(timestamp);
    if (occupancy > bestCount) {
      bestCount = occupancy;
      bestPeriod = [timestamp, timestamps[i + 1]];
    }
  }
  return bestPeriod;
}

// --- Test Suite ---

const { isDeepStrictEqual } = require("node:util");

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function show(value) {
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((x, i) => x === b[i]);
}

function enter(ts, count) {
  return new Entry(ts, count, "enter");
}

function leave(ts, count) {
  return new Entry(ts, count, "exit");
}

function runTests() {
  // occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
  let entries = [enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4)];
  let result = busiestPeriod(entries);
  check(1, arraysEqual(result, [3, 5]), `single peak | Expected: (3, 5), Got: ${show(result)}`);

  const shuffled = [leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)];
  const snapshot = shuffled.slice();
  result = busiestPeriod(shuffled);
  check(
    2,
    arraysEqual(result, [3, 5]) && isDeepStrictEqual(shuffled, snapshot),
    `unsorted input, input unchanged | Got: ${show(result)}`
  );

  // Two equal peaks -> the earliest is returned.
  entries = [enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2)];
  result = busiestPeriod(entries);
  check(3, arraysEqual(result, [1, 3]), `tie goes to the earliest period | Expected: (1, 3), Got: ${show(result)}`);

  // At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
  // would see a phantom peak of 5.
  entries = [enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3)];
  result = busiestPeriod(entries);
  check(
    4,
    arraysEqual(result, [4, 9]),
    `simultaneous enter/exit uses the net change | Expected: (4, 9), Got: ${show(result)}`
  );

  check(5, busiestPeriod([]) === null, "no entries | Expected: null");

  result = busiestPeriod([enter(10, 4), leave(20, 4)]);
  check(6, arraysEqual(result, [10, 20]), `a single visit | Expected: (10, 20), Got: ${show(result)}`);

  // Realistic Unix timestamps.
  entries = [enter(1526579928, 3), enter(1526580000, 1), leave(1526580382, 2), leave(1526580500, 2)];
  result = busiestPeriod(entries);
  check(7, arraysEqual(result, [1526580000, 1526580382]), `Unix timestamps | Got: ${show(result)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
