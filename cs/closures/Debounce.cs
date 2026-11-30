/*
 * This problem was asked by Facebook.
 *
 * Given a function f, and N return a debounced f of N milliseconds.
 *
 * That is, as long as the debounced f continues to be invoked, f itself
 * will not be called for N milliseconds.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading;

namespace Dcp_closures_Debounce;

public static class Debounce
{
    /// <summary>Opaque token returned by Scheduler.Schedule and later passed to Scheduler.Cancel.</summary>
    public interface Handle
    {
    }

    /// <summary>Something that can run a callback after a delay and cancel it again. Injectable so tests control time.</summary>
    public interface Scheduler
    {
        Handle Schedule(long delayMs, Action fn);

        void Cancel(Handle handle);
    }

    /// <summary>Real-time scheduler: runs the callback on a background (thread pool) timer thread.</summary>
    public sealed class ThreadingScheduler : Scheduler
    {
        private sealed class TimerHandle : Handle
        {
            public readonly Timer Timer;

            public TimerHandle(Timer timer)
            {
                Timer = timer;
            }
        }

        public Handle Schedule(long delayMs, Action fn)
        {
            Timer timer = new Timer(_ => fn(), null, Math.Max(0L, delayMs), (long)Timeout.Infinite);
            return new TimerHandle(timer);
        }

        public void Cancel(Handle handle)
        {
            ((TimerHandle)handle).Timer.Dispose();
        }
    }

    /// <summary>Manually advanced clock so tests never sleep.</summary>
    public sealed class FakeScheduler : Scheduler
    {
        private long now = 0;
        private long nextHandle = 0;
        // handle id -> (due time, fn). Selection below is by (due time, id), so iteration order never matters.
        private readonly Dictionary<long, Pending> pending = new Dictionary<long, Pending>();

        private sealed class Pending
        {
            public readonly long DueTime;
            public readonly Action Fn;

            public Pending(long dueTime, Action fn)
            {
                DueTime = dueTime;
                Fn = fn;
            }
        }

        private sealed class IdHandle : Handle
        {
            public readonly long Id;

            public IdHandle(long id)
            {
                Id = id;
            }
        }

        public Handle Schedule(long delayMs, Action fn)
        {
            long id = nextHandle++;
            pending[id] = new Pending(now + delayMs, fn);
            return new IdHandle(id);
        }

        public void Cancel(Handle handle)
        {
            pending.Remove(((IdHandle)handle).Id);
        }

        /// <summary>Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first.</summary>
        public void Advance(long ms)
        {
            long target = now + ms;
            while (true)
            {
                long? bestId = null;
                foreach (KeyValuePair<long, Pending> entry in pending)
                {
                    if (entry.Value.DueTime > target)
                    {
                        continue;
                    }
                    if (bestId == null)
                    {
                        bestId = entry.Key;
                        continue;
                    }
                    Pending best = pending[bestId.Value];
                    long dueTime = entry.Value.DueTime;
                    if (dueTime < best.DueTime || (dueTime == best.DueTime && entry.Key < bestId.Value))
                    {
                        bestId = entry.Key;
                    }
                }
                if (bestId == null)
                {
                    break;
                }
                Pending due = pending[bestId.Value];
                pending.Remove(bestId.Value);
                now = due.DueTime;
                due.Fn();
            }
            now = target;
        }
    }

    /// <summary>
    /// Trailing-edge debounce. The returned function remembers one pending timer: every call cancels the
    /// previous timer and schedules a new one nMs in the future that will invoke f with that call's argument. So
    /// f runs only once calls have been quiet for nMs, and it receives the argument of the *last* call in the
    /// burst.
    ///
    /// The scheduler is injectable so tests can drive time manually instead of sleeping; the overload without
    /// one uses real background timer threads. (Named Compute because a member may not share its class's name.)
    ///
    /// Time Complexity: O(1) per call
    /// Space Complexity: O(1)
    /// </summary>
    public static Action<T> Compute<T>(Action<T> f, long nMs, Scheduler scheduler)
    {
        object lockObj = new object();
        Handle?[] pending = new Handle?[1];

        return arg =>
        {
            lock (lockObj)
            {
                Handle? previous = pending[0];
                if (previous != null)
                {
                    scheduler.Cancel(previous);
                }
                pending[0] = scheduler.Schedule(nMs, () => f(arg));
            }
        };
    }

    /// <summary>Same as above for a two-argument function (the Python version forwarded any positional/keyword args).</summary>
    public static Action<A, B> DebounceBi<A, B>(Action<A, B> f, long nMs, Scheduler scheduler)
    {
        Action<object?[]> single = Compute<object?[]>(args =>
        {
            A first = (A)args[0]!;
            B second = (B)args[1]!;
            f(first, second);
        }, nMs, scheduler);
        return (a, b) => single(new object?[] { a, b });
    }

    /// <summary>Debounce using real time (background timer thread).</summary>
    public static Action<T> Compute<T>(Action<T> f, long nMs)
    {
        return Compute(f, nMs, new ThreadingScheduler());
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> calls = new List<string>();
        Debounce.FakeScheduler scheduler = new Debounce.FakeScheduler();
        Action<string> d = Debounce.Compute<string>(calls.Add, 100, scheduler);

        d("a");                        // t=0   -> would fire at 100
        scheduler.Advance(50);
        d("b");                        // t=50  -> would fire at 150
        scheduler.Advance(50);
        d("c");                        // t=100 -> fires at 200

        scheduler.Advance(99);         // t=199: still inside the window
        Check(1, calls.Count == 0, "f not called during the quiet window | Expected: [], Got: " + Fmt(calls));

        scheduler.Advance(1);          // t=200
        Check(2, calls.SequenceEqual(new List<string> { "c" }), "fires once, with the last call's args | Expected: [c], Got: " + Fmt(calls));

        d("d");
        scheduler.Advance(100);
        Check(3, calls.SequenceEqual(new List<string> { "c", "d" }), "a later burst fires separately | Expected: [c, d], Got: " + Fmt(calls));

        List<int> calls2 = new List<int>();
        Debounce.FakeScheduler scheduler2 = new Debounce.FakeScheduler();
        Action<int> d2 = Debounce.Compute<int>(calls2.Add, 100, scheduler2);
        scheduler2.Advance(1000);
        Check(4, calls2.Count == 0, "never invoked -> f never called | Expected: [], Got: " + Fmt(calls2));

        // Continuous invocation every 50ms keeps postponing f indefinitely.
        for (int i = 0; i < 10; i++)
        {
            d2(i);
            if (i < 9)
            {
                scheduler2.Advance(50);
            }
        }
        scheduler2.Advance(99);
        List<int> before = new List<int>(calls2);
        scheduler2.Advance(1);
        bool ok = before.Count == 0 && calls2.SequenceEqual(new List<int> { 9 });
        Check(5, ok, "steady invocations postpone f until quiet | Expected: [] then [9], Got: " + Fmt(before) + " then " + Fmt(calls2));

        // Several arguments are forwarded (Python: positional and keyword arguments; C#: DebounceBi, the two-argument variant).
        List<string> calls3 = new List<string>();
        Debounce.FakeScheduler scheduler3 = new Debounce.FakeScheduler();
        Action<int, int> d3 = Debounce.DebounceBi<int, int>((x, y) => calls3.Add("(" + x + ", " + y + ")"), 10, scheduler3);
        d3(1, 2);
        scheduler3.Advance(10);
        Check(6, calls3.SequenceEqual(new List<string> { "(1, 2)" }), "multiple args forwarded | Expected: [(1, 2)], Got: " + Fmt(calls3));

        return failures > 0 ? 1 : 0;
    }
}
