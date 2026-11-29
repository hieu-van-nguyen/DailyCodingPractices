/*
 * This problem was asked by Postmates.
 *
 * The "active time" of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
 *
 * (delivery id, timestamp, pickup/dropoff)
 * Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
 *
 * For example, if the input is the following:
 *
 * (1, 1573280047, 'pickup')
 * (1, 1570320725, 'dropoff')
 * (2, 1570321092, 'pickup')
 * (3, 1570321212, 'pickup')
 * (3, 1570322352, 'dropoff')
 * (2, 1570323012, 'dropoff')
 * The total active time would be 1260 seconds.
 *
 * (In JavaScript each tuple is an Event object: { deliveryId, timestamp, kind } with kind "pickup" or "dropoff".)
 */

"use strict";

/** One event: a delivery id (any value usable as a Map key), a unix timestamp and "pickup"/"dropoff". */
class Event {
  constructor(deliveryId, timestamp, kind) {
    this.deliveryId = deliveryId;
    this.timestamp = timestamp;
    this.kind = kind;
  }

  toString() {
    return `Event[deliveryId=${this.deliveryId}, timestamp=${this.timestamp}, kind=${this.kind}]`;
  }
}

function addExact(a, b) {
  const r = a + b;
  if (!Number.isSafeInteger(r)) throw new RangeError("integer overflow");
  return r;
}

function subtractExact(a, b) {
  const r = a - b;
  if (!Number.isSafeInteger(r)) throw new RangeError("integer overflow");
  return r;
}

/**
 * The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
 * overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
 * stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
 * up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
 * orders (a dropoff at the instant of the next pickup) do not matter either way.
 *
 * Events may come in any order. RangeError (Java: IllegalArgumentException, Python: ValueError) for an unknown
 * kind, a delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a delivery
 * never dropped off.
 *
 * Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
 * its listed pickup (1573280047), which is invalid input and throws RangeError here, and the
 * remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
 * documented behaviour is the one above.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function totalActiveTime(events) {
  const pickups = new Map();
  const dropped = new Set();
  const ordered = events.slice();
  // Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
  ordered.sort((a, b) => {
    if (a.timestamp !== b.timestamp) return a.timestamp < b.timestamp ? -1 : 1;
    return Number(a.kind !== "pickup") - Number(b.kind !== "pickup");
  });
  for (const e of ordered) {
    if (e.kind === "pickup") {
      if (pickups.has(e.deliveryId)) {
        throw new RangeError(`delivery ${e.deliveryId} picked up twice`);
      }
      pickups.set(e.deliveryId, e.timestamp);
    } else if (e.kind === "dropoff") {
      if (!pickups.has(e.deliveryId)) {
        throw new RangeError(`delivery ${e.deliveryId} dropped off before it was picked up`);
      }
      if (dropped.has(e.deliveryId)) {
        throw new RangeError(`delivery ${e.deliveryId} dropped off twice`);
      }
      dropped.add(e.deliveryId);
    } else {
      throw new RangeError(`unknown event kind '${e.kind}'`);
    }
  }
  if (dropped.size !== pickups.size) {
    const missing = [];
    for (const id of pickups.keys()) {
      if (!dropped.has(id)) missing.push(String(id));
    }
    missing.sort();
    throw new RangeError(`deliveries never dropped off: [${missing.join(", ")}]`);
  }

  let total = 0;
  let onBoard = 0;
  let since = 0;
  for (const e of ordered) {
    if (e.kind === "pickup") {
      if (onBoard === 0) since = e.timestamp;
      onBoard++;
    } else {
      onBoard--;
      if (onBoard === 0) total = addExact(total, subtractExact(e.timestamp, since));
    }
  }
  return total;
}

/** Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals. */
function totalActiveTimeByMerging(events) {
  const starts = new Map();
  const ends = new Map();
  for (const e of events) {
    (e.kind === "pickup" ? starts : ends).set(e.deliveryId, e.timestamp);
  }
  const intervals = [];
  for (const delivery of starts.keys()) {
    intervals.push([starts.get(delivery), ends.get(delivery)]);
  }
  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let total = 0;
  let haveEnd = false;
  let currentEnd = 0;
  for (const iv of intervals) {
    if (!haveEnd || iv[0] > currentEnd) {
      total += iv[1] - iv[0];
      currentEnd = iv[1];
      haveEnd = true;
    } else if (iv[1] > currentEnd) {
      total += iv[1] - currentEnd;
      currentEnd = iv[1];
    }
  }
  return total;
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

/** Fisher-Yates shuffle in place (like Collections.shuffle(list, rng)). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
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

function ev(id, ts, kind) {
  return new Event(id, ts, kind);
}

function events(...items) {
  return items.slice();
}

function showList(list) {
  return `[${list.map((e) => e.toString()).join(", ")}]`;
}

function runTests() {
  const prompt = events(ev(1, 1573280047, "pickup"), ev(1, 1570320725, "dropoff"),
    ev(2, 1570321092, "pickup"), ev(3, 1570321212, "pickup"), ev(3, 1570322352, "dropoff"),
    ev(2, 1570323012, "dropoff"));
  check(1, throwsError(() => totalActiveTime(prompt), RangeError),
    "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): "
    + "RangeError");

  const rest = prompt.slice(2);
  let result = totalActiveTime(rest);
  check(2, result === 1920 && result === totalActiveTimeByMerging(rest),
    "deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 "
    + `= 1920 (not 1260) | Got: ${result}`);

  const fixed = [ev(1, 1570320047, "pickup"), ...prompt.slice(1)];
  result = totalActiveTime(fixed);
  check(3, result === 678 + 1920 && result === totalActiveTimeByMerging(fixed),
    `with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: ${result}`);

  const caseEvents = [
    events(),
    events(ev(1, 10, "pickup"), ev(1, 25, "dropoff")),
    // a gap in between is idle
    events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "pickup"), ev(2, 35, "dropoff")),
    // partial overlap
    events(ev(1, 10, "pickup"), ev(2, 15, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "dropoff")),
    // same, shuffled
    events(ev(2, 30, "dropoff"), ev(1, 20, "dropoff"), ev(2, 15, "pickup"), ev(1, 10, "pickup")),
    // back to back
    events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 20, "pickup"), ev(2, 30, "dropoff")),
    // instantaneous
    events(ev(1, 5, "pickup"), ev(1, 5, "dropoff")),
    events(ev("a", 0, "pickup"), ev("b", 1, "pickup"), ev("c", 2, "pickup"), ev("c", 3, "dropoff"),
      ev("b", 4, "dropoff"), ev("a", 10, "dropoff")),
  ];
  const expecteds = [0, 15, 15, 20, 20, 20, 0, 10];
  let testNumber = 3;
  for (let i = 0; i < caseEvents.length; i++) {
    testNumber++;
    const evs = caseEvents[i];
    result = totalActiveTime(evs);
    check(testNumber, result === expecteds[i] && result === totalActiveTimeByMerging(evs),
      `${evs.length} events | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  const invalid = [
    events(ev(1, 10, "pickup")),
    events(ev(1, 10, "dropoff")),
    events(ev(1, 10, "pickup"), ev(1, 12, "pickup"), ev(1, 20, "dropoff")),
    events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(1, 30, "dropoff")),
    events(ev(1, 10, "pickup"), ev(1, 20, "teleport")),
    events(ev(1, 20, "pickup"), ev(1, 10, "dropoff")),
  ];
  testNumber++;
  const accepted = [];
  for (const evs of invalid) {
    if (!throwsError(() => totalActiveTime(evs), RangeError)) accepted.push(evs);
  }
  check(testNumber, accepted.length === 0,
    "unmatched, repeated, unknown or out-of-order events throw RangeError | Accepted: "
    + `[${accepted.map(showList).join(", ")}]`);

  testNumber++;
  const rng = new Random(179);
  const bad = [];
  for (let round = 0; round < 1000; round++) {
    const evs = [];
    const deliveries = rng.nextInt(9);
    for (let delivery = 0; delivery < deliveries; delivery++) {
      const start = rng.nextInt(101);
      evs.push(ev(delivery, start, "pickup"));
      evs.push(ev(delivery, start + rng.nextInt(41), "dropoff"));
    }
    shuffle(evs, rng);
    if (totalActiveTime(evs) !== totalActiveTimeByMerging(evs)) bad.push(evs);
  }
  check(testNumber, bad.length === 0,
    "1000 seeded random shuffled courier days equal the merged-intervals total | Bad: "
    + (bad.length === 0 ? "[]" : showList(bad[0])));

  if (failures > 0) process.exitCode = 1;
}

runTests();
