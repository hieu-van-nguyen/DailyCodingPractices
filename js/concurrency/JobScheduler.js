/*
 * This problem was asked by Apple.
 *
 * Implement a job scheduler which takes in a function f and an integer n, and
 * calls f after n milliseconds.
 */

"use strict";

/**
 * Handle for a scheduled job (Java: ScheduledFuture). cancel() stops a job that has not run yet; `done`
 * is a promise that settles once the job has run or been cancelled (Java: get()).
 */
class ScheduledJob {
  constructor(f, n) {
    this.cancelled = false;
    this.finished = false;
    this.done = new Promise((resolve) => {
      this.resolveDone = resolve;
    });
    // Timers are unref'd (like the Java daemon timer threads) so pending jobs never keep the process alive.
    // A non-positive n runs the job as soon as the event loop is free.
    this.timer = setTimeout(() => {
      this.finished = true;
      try {
        f();
      } finally {
        this.resolveDone();
      }
    }, Math.max(0, n));
    this.timer.unref();
  }

  /** Cancels the job if it has not run yet. Returns true if it was cancelled by this call. */
  cancel() {
    if (this.finished || this.cancelled) {
      return false;
    }
    this.cancelled = true;
    clearTimeout(this.timer);
    this.resolveDone();
    return true;
  }

  isCancelled() {
    return this.cancelled;
  }
}

/**
 * Schedules f to run after n milliseconds on the event loop's timer queue, and returns a ScheduledJob so
 * callers can cancel() it if needed (or await its `done` promise to wait for the job to finish).
 * Arguments are passed to f by capturing them in the closure, e.g. `schedule(() => add(3, 4), 20)`.
 * A non-positive n runs the job as soon as possible.
 *
 * Time Complexity: O(log k) to schedule among k pending jobs (a timer heap); the callback itself runs
 * after a delay of n milliseconds, off the calling stack.
 * Space Complexity: O(1) per scheduled job
 */
function schedule(f, n) {
  return new ScheduledJob(f, n);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Waits for the job to finish (at most 1 second); a cancelled or timed-out job is reported by the checks. */
async function awaitQuietly(job) {
  let timeout;
  const limit = new Promise((resolve) => {
    timeout = setTimeout(resolve, 1000);
  });
  try {
    await Promise.race([job.done, limit]);
  } finally {
    clearTimeout(timeout);
  }
}


async function runTests() {
  // Test 1: callback fires after the requested delay, not before.
  let fired = false;
  const start = process.hrtime.bigint();
  const timer1 = schedule(() => { fired = true; }, 50);
  const firedBeforeDelay = fired; // should be false, we just started it
  await awaitQuietly(timer1);
  const elapsedMillis = Number((process.hrtime.bigint() - start) / 1_000_000n);
  check(1, !firedBeforeDelay && fired && elapsedMillis >= 49,
    `callback fires after the requested delay, not before | Elapsed ms: ${elapsedMillis}`);

  // Test 2: arguments are passed through correctly.
  let captured = -1;
  const x = 3;
  const y = 4;
  const timer2 = schedule(() => { captured = x + y; }, 20);
  await awaitQuietly(timer2);
  check(2, captured === 7, `arguments are passed through correctly | Got: ${captured}`);

  // Test 3: cancel() prevents the callback from firing.
  let cancelFired = false;
  const timer3 = schedule(() => { cancelFired = true; }, 100);
  const cancelled = timer3.cancel();
  await sleep(150); // well past the 100 ms delay
  check(3, cancelled && timer3.isCancelled() && !cancelFired, "cancel() prevents the callback from firing");

  // Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
  let order = "";
  const late = schedule(() => { order += "c"; }, 90);
  const middle = schedule(() => { order += "b"; }, 60);
  const early = schedule(() => { order += "a"; }, 30);
  await awaitQuietly(late);
  await awaitQuietly(middle);
  await awaitQuietly(early);
  check(4, order === "abc", `jobs fire in order of their delay | Got: ${order}`);

  // Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
  const before = process.hrtime.bigint();
  const slow = schedule(() => { }, 200);
  const scheduleMillis = Number((process.hrtime.bigint() - before) / 1_000_000n);
  slow.cancel();
  check(5, scheduleMillis < 100, `schedule() does not block the caller | Took ms: ${scheduleMillis}`);

  if (failures > 0) process.exitCode = 1;
}

runTests().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
