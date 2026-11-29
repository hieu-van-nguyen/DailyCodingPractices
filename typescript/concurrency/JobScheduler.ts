/*
 * This problem was asked by Apple.
 *
 * Implement a job scheduler which takes in a function f and an integer n, and
 * calls f after n milliseconds.
 */

export {};

/** Raised by ScheduledJob.done when the job was cancelled before it ran (Java: CancellationException). */
class CancellationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CancellationError";
  }
}

/**
 * Handle for a scheduled job (the counterpart of Java's ScheduledFuture): cancel() it if needed, or await
 * `done` to wait for the job to finish (it rejects with CancellationError if cancelled, or with whatever the
 * job threw).
 */
class ScheduledJob {
  readonly done: Promise<void>;
  private cancelled = false;
  private finished = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private rejectDone!: (reason: unknown) => void;

  constructor(f: () => void, delayMs: number) {
    this.done = new Promise<void>((resolve, reject) => {
      this.rejectDone = reject;
      // Like a daemon timer thread: unref() so a pending job never keeps the process alive.
      this.timer = setTimeout(() => {
        this.timer = null;
        try {
          f();
          this.finished = true;
          resolve();
        } catch (e: unknown) {
          this.finished = true;
          reject(e);
        }
      }, Math.max(0, delayMs));
      this.timer.unref();
    });
    // Mark as handled so a cancelled / failed job nobody awaits is not an unhandled rejection.
    this.done.catch(() => undefined);
  }

  /** Cancels the job if it has not run yet; returns false if it already ran or was already cancelled. */
  cancel(): boolean {
    if (this.finished || this.cancelled) {
      return false;
    }
    this.cancelled = true;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.rejectDone(new CancellationError("job cancelled"));
    return true;
  }

  isCancelled(): boolean {
    return this.cancelled;
  }
}

/**
 * Schedules f to run after n milliseconds on a Node timer, and returns a ScheduledJob so callers can
 * cancel() it if needed (or await its `done` promise to wait for the job to finish).
 * Arguments are passed to f by capturing them in the closure, e.g. `schedule(() => add(3, 4), 20)`.
 * A non-positive n runs the job as soon as the event loop is free.
 *
 * Time Complexity: O(log k) to schedule among k pending jobs (Node keeps timers in a priority queue); the
 * callback itself runs after a delay of n milliseconds, off the calling stack.
 * Space Complexity: O(1) per scheduled job
 */
function schedule(f: () => void, n: number): ScheduledJob {
  return new ScheduledJob(f, n);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** A ref'd sleep (unlike the jobs' unref'd timers) so the process stays alive while the test waits. */
function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Waits up to 1 second for the job; a cancelled or timed-out job is reported by the checks below. */
async function awaitQuietly(job: ScheduledJob): Promise<void> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<void>((resolve) => {
    timeout = setTimeout(resolve, 1000);
  });
  try {
    await Promise.race([job.done, limit]);
  } catch {
    // a cancelled job is reported by the checks below
  } finally {
    clearTimeout(timeout);
  }
}

async function main(): Promise<void> {
  // Test 1: callback fires after the requested delay, not before.
  let fired = false;
  const start = performance.now();
  const timer1 = schedule(() => { fired = true; }, 50);
  const firedBeforeDelay = fired; // should be false, we just started it
  await awaitQuietly(timer1);
  const elapsedMillis = Math.floor(performance.now() - start);
  // Node timers may fire ~1 ms early after rounding, hence 48 rather than 49.
  check(1, !firedBeforeDelay && fired && elapsedMillis >= 48,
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
  const before = performance.now();
  const slow = schedule(() => { }, 200);
  const scheduleMillis = Math.floor(performance.now() - before);
  slow.cancel();
  check(5, scheduleMillis < 100, `schedule() does not block the caller | Took ms: ${scheduleMillis}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
