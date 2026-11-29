/*
 * This problem was asked by Facebook.
 *
 * Given a function f, and N return a debounced f of N milliseconds.
 *
 * That is, as long as the debounced f continues to be invoked, f itself
 * will not be called for N milliseconds.
 */

"use strict";

/**
 * Real-time scheduler (Java: ThreadingScheduler): runs the callback from a setTimeout timer. Timers are
 * unref'd (like daemon threads) so a pending call never keeps the process alive.
 * The scheduler interface is: schedule(delayMs, fn) -> opaque handle, cancel(handle).
 */
class ThreadingScheduler {
  schedule(delayMs, fn) {
    const timer = setTimeout(fn, delayMs);
    timer.unref();
    return timer;
  }

  cancel(handle) {
    clearTimeout(handle);
  }
}

/** Manually advanced clock so tests never sleep. */
class FakeScheduler {
  constructor() {
    this.now = 0;
    this.nextHandle = 0;
    this.pending = new Map(); // handle id -> { dueTime, fn }
  }

  schedule(delayMs, fn) {
    const id = this.nextHandle++;
    this.pending.set(id, { dueTime: this.now + delayMs, fn });
    return { id };
  }

  cancel(handle) {
    this.pending.delete(handle.id);
  }

  /** Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first. */
  advance(ms) {
    const target = this.now + ms;
    while (true) {
      let bestId = null;
      for (const [id, entry] of this.pending) {
        if (entry.dueTime > target) {
          continue;
        }
        if (bestId === null) {
          bestId = id;
          continue;
        }
        const best = this.pending.get(bestId);
        if (entry.dueTime < best.dueTime || (entry.dueTime === best.dueTime && id < bestId)) {
          bestId = id;
        }
      }
      if (bestId === null) {
        break;
      }
      const due = this.pending.get(bestId);
      this.pending.delete(bestId);
      this.now = due.dueTime;
      due.fn();
    }
    this.now = target;
  }
}

/**
 * Trailing-edge debounce. The returned function remembers one pending timer: every call cancels the
 * previous timer and schedules a new one nMs in the future that will invoke f with that call's argument. So
 * f runs only once calls have been quiet for nMs, and it receives the argument of the *last* call in the
 * burst.
 *
 * The scheduler is injectable so tests can drive time manually instead of sleeping; when omitted it uses real
 * timers (ThreadingScheduler).
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
function debounce(f, nMs, scheduler = new ThreadingScheduler()) {
  let pending = null;

  return (arg) => {
    if (pending !== null) {
      scheduler.cancel(pending);
    }
    pending = scheduler.schedule(nMs, () => f(arg));
  };
}

/** Same as above for a two-argument function (the Python version forwarded any positional/keyword args). */
function debounceBi(f, nMs, scheduler = new ThreadingScheduler()) {
  const single = debounce((args) => f(args[0], args[1]), nMs, scheduler);
  return (a, b) => single([a, b]);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  const calls = [];
  const scheduler = new FakeScheduler();
  const d = debounce((x) => calls.push(x), 100, scheduler);

  d("a"); // t=0   -> would fire at 100
  scheduler.advance(50);
  d("b"); // t=50  -> would fire at 150
  scheduler.advance(50);
  d("c"); // t=100 -> fires at 200

  scheduler.advance(99); // t=199: still inside the window
  check(1, calls.length === 0, `f not called during the quiet window | Expected: [], Got: ${show(calls)}`);

  scheduler.advance(1); // t=200
  check(2, arraysEqual(calls, ["c"]), `fires once, with the last call's args | Expected: [c], Got: ${show(calls)}`);

  d("d");
  scheduler.advance(100);
  check(3, arraysEqual(calls, ["c", "d"]), `a later burst fires separately | Expected: [c, d], Got: ${show(calls)}`);

  const calls2 = [];
  const scheduler2 = new FakeScheduler();
  const d2 = debounce((x) => calls2.push(x), 100, scheduler2);
  scheduler2.advance(1000);
  check(4, calls2.length === 0, `never invoked -> f never called | Expected: [], Got: ${show(calls2)}`);

  // Continuous invocation every 50ms keeps postponing f indefinitely.
  for (let i = 0; i < 10; i++) {
    d2(i);
    if (i < 9) {
      scheduler2.advance(50);
    }
  }
  scheduler2.advance(99);
  const before = [...calls2];
  scheduler2.advance(1);
  const ok = before.length === 0 && arraysEqual(calls2, [9]);
  check(5, ok, `steady invocations postpone f until quiet | Expected: [] then [9], Got: ${show(before)} then ${show(calls2)}`);

  // Several arguments are forwarded (Python: positional and keyword arguments; here: debounceBi).
  const calls3 = [];
  const scheduler3 = new FakeScheduler();
  const d3 = debounceBi((x, y) => calls3.push(`(${x}, ${y})`), 10, scheduler3);
  d3(1, 2);
  scheduler3.advance(10);
  check(6, arraysEqual(calls3, ["(1, 2)"]), `multiple args forwarded | Expected: [(1, 2)], Got: ${show(calls3)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
