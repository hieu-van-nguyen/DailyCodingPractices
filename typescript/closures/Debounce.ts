/*
 * This problem was asked by Facebook.
 *
 * Given a function f, and N return a debounced f of N milliseconds.
 *
 * That is, as long as the debounced f continues to be invoked, f itself
 * will not be called for N milliseconds.
 */

export {};

/** Opaque token returned by Scheduler.schedule and later passed to Scheduler.cancel. */
interface Handle {
  readonly kind: string;
}

/** Something that can run a callback after a delay and cancel it again. Injectable so tests control time. */
interface Scheduler {
  schedule(delayMs: number, fn: () => void): Handle;

  cancel(handle: Handle): void;
}

class TimeoutHandle implements Handle {
  readonly kind = "timeout";
  readonly timer: ReturnType<typeof setTimeout>;

  constructor(timer: ReturnType<typeof setTimeout>) {
    this.timer = timer;
  }
}

/** Real-time scheduler: runs the callback on a Node timer (unref'd, so it never keeps the process alive). */
class ThreadingScheduler implements Scheduler {
  schedule(delayMs: number, fn: () => void): Handle {
    const timer = setTimeout(fn, delayMs);
    timer.unref();
    return new TimeoutHandle(timer);
  }

  cancel(handle: Handle): void {
    clearTimeout((handle as TimeoutHandle).timer);
  }
}

interface Pending {
  readonly dueTime: number;
  readonly fn: () => void;
}

class IdHandle implements Handle {
  readonly kind = "id";
  readonly id: number;

  constructor(id: number) {
    this.id = id;
  }
}

/** Manually advanced clock so tests never sleep. */
class FakeScheduler implements Scheduler {
  private now = 0;
  private nextHandle = 0;
  private readonly pending = new Map<number, Pending>(); // handle id -> (due time, fn)

  schedule(delayMs: number, fn: () => void): Handle {
    const id = this.nextHandle++;
    this.pending.set(id, { dueTime: this.now + delayMs, fn });
    return new IdHandle(id);
  }

  cancel(handle: Handle): void {
    this.pending.delete((handle as IdHandle).id);
  }

  /** Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first. */
  advance(ms: number): void {
    const target = this.now + ms;
    while (true) {
      let bestId: number | null = null;
      for (const [id, entry] of this.pending) {
        if (entry.dueTime > target) {
          continue;
        }
        if (bestId === null) {
          bestId = id;
          continue;
        }
        const best = this.pending.get(bestId)!;
        if (entry.dueTime < best.dueTime || (entry.dueTime === best.dueTime && id < bestId)) {
          bestId = id;
        }
      }
      if (bestId === null) {
        break;
      }
      const due = this.pending.get(bestId)!;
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
 * The scheduler is injectable so tests can drive time manually instead of sleeping; when omitted it
 * uses real (unref'd) Node timers. (JavaScript is single-threaded, so the Java lock is not needed.)
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1)
 */
function debounce<T>(f: (arg: T) => void, nMs: number, scheduler: Scheduler = new ThreadingScheduler()): (arg: T) => void {
  let pending: Handle | null = null;

  return (arg: T): void => {
    if (pending !== null) {
      scheduler.cancel(pending);
    }
    pending = scheduler.schedule(nMs, () => f(arg));
  };
}

/** Same as above for a two-argument function (the Python version forwarded any positional/keyword args). */
function debounceBi<A, B>(f: (a: A, b: B) => void, nMs: number, scheduler: Scheduler): (a: A, b: B) => void {
  const single = debounce<[A, B]>((args) => f(args[0], args[1]), nMs, scheduler);
  return (a: A, b: B): void => single([a, b]);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  const calls: string[] = [];
  const scheduler = new FakeScheduler();
  const d = debounce<string>((s) => { calls.push(s); }, 100, scheduler);

  d("a");                 // t=0   -> would fire at 100
  scheduler.advance(50);
  d("b");                 // t=50  -> would fire at 150
  scheduler.advance(50);
  d("c");                 // t=100 -> fires at 200

  scheduler.advance(99);  // t=199: still inside the window
  check(1, calls.length === 0, `f not called during the quiet window | Expected: [], Got: ${fmt(calls)}`);

  scheduler.advance(1);   // t=200
  check(2, sameList(calls, ["c"]), `fires once, with the last call's args | Expected: [c], Got: ${fmt(calls)}`);

  d("d");
  scheduler.advance(100);
  check(3, sameList(calls, ["c", "d"]), `a later burst fires separately | Expected: [c, d], Got: ${fmt(calls)}`);

  const calls2: number[] = [];
  const scheduler2 = new FakeScheduler();
  const d2 = debounce<number>((n) => { calls2.push(n); }, 100, scheduler2);
  scheduler2.advance(1000);
  check(4, calls2.length === 0, `never invoked -> f never called | Expected: [], Got: ${fmt(calls2)}`);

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
  const ok = before.length === 0 && sameList(calls2, [9]);
  check(5, ok, `steady invocations postpone f until quiet | Expected: [] then [9], Got: ${fmt(before)} then ${fmt(calls2)}`);

  // Several arguments are forwarded (Python: positional and keyword arguments; here: debounceBi, the two-argument variant).
  const calls3: string[] = [];
  const scheduler3 = new FakeScheduler();
  const d3 = debounceBi<number, number>((x, y) => { calls3.push(`(${x}, ${y})`); }, 10, scheduler3);
  d3(1, 2);
  scheduler3.advance(10);
  check(6, sameList(calls3, ["(1, 2)"]), `multiple args forwarded | Expected: [(1, 2)], Got: ${fmt(calls3)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
