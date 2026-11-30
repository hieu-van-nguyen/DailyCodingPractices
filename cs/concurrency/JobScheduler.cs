/*
 * This problem was asked by Apple.
 *
 * Implement a job scheduler which takes in a function f and an integer n, and
 * calls f after n milliseconds.
 */

#nullable enable

using System;
using System.Diagnostics;
using System.Globalization;
using System.Text;
using System.Threading;

namespace Dcp_concurrency_JobScheduler;

/// <summary>
/// Stand-in for Java's ScheduledFuture: a handle to a pending job that can be cancelled or waited for.
/// </summary>
public sealed class ScheduledJob
{
    private readonly object gate = new object();
    private readonly ManualResetEventSlim done = new ManualResetEventSlim(false);
    private readonly Action fn;
    private readonly Timer timer;
    private bool cancelled = false;
    private bool finished = false;
    private Exception? error = null;

    internal ScheduledJob(Action fn, long delayMs)
    {
        this.fn = fn;
        // The callback runs on a background (thread pool) thread, so pending jobs never keep the process alive.
        // Created disarmed and armed only after the field is assigned, so Run can never see a null timer.
        timer = new Timer(_ => Run(), null, Timeout.Infinite, Timeout.Infinite);
        timer.Change(Math.Max(0L, delayMs), (long)Timeout.Infinite);
    }

    private void Run()
    {
        lock (gate)
        {
            if (cancelled)
            {
                return;
            }
        }
        try
        {
            fn();
        }
        catch (Exception e)
        {
            error = e;   // like a Java future, a failing job reports its error to the waiter instead of crashing
        }
        finally
        {
            lock (gate)
            {
                finished = true;
            }
            timer.Dispose();
            done.Set();
        }
    }

    /// <summary>Prevents the job from running if it has not started; false if it already finished or was cancelled.</summary>
    public bool Cancel()
    {
        lock (gate)
        {
            if (finished || cancelled)
            {
                return false;
            }
            cancelled = true;
        }
        timer.Dispose();
        done.Set();
        return true;
    }

    public bool IsCancelled
    {
        get
        {
            lock (gate)
            {
                return cancelled;
            }
        }
    }

    /// <summary>Waits up to timeoutMs for the job to finish (or be cancelled); true if it did.</summary>
    public bool Wait(int timeoutMs)
    {
        return done.Wait(timeoutMs);
    }

    /// <summary>The exception thrown by the job, if any.</summary>
    public Exception? Error
    {
        get { return error; }
    }
}

public static class JobScheduler
{
    /// <summary>
    /// Schedules f to run after n milliseconds on a background timer thread, and returns a ScheduledJob
    /// so callers can Cancel() it if needed (or Wait() for the job to finish).
    /// Arguments are passed to f by capturing them in the lambda, e.g. Schedule(() => Add(3, 4), 20).
    /// A non-positive n runs the job as soon as a timer thread is free.
    ///
    /// Time Complexity: O(log k) to schedule among k pending jobs (the runtime's timer queue); the callback itself
    /// runs after a delay of n milliseconds, off the calling thread.
    /// Space Complexity: O(1) per scheduled job
    /// </summary>
    public static ScheduledJob Schedule(Action f, long n)
    {
        return new ScheduledJob(f, n);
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

    private static void AwaitQuietly(ScheduledJob future)
    {
        // a cancelled or timed-out job is reported by the checks below
        future.Wait(1000);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Test 1: callback fires after the requested delay, not before.
        bool[] fired = { false };
        Stopwatch stopwatch = Stopwatch.StartNew();
        ScheduledJob timer1 = JobScheduler.Schedule(() => Volatile.Write(ref fired[0], true), 50);
        bool firedBeforeDelay = Volatile.Read(ref fired[0]);   // should be false, we just started it
        long elapsedAtRead = stopwatch.ElapsedMilliseconds;
        AwaitQuietly(timer1);
        long elapsedMillis = stopwatch.ElapsedMilliseconds;
        // tolerance: the OS timer may fire early by up to a timer tick (about 15 ms on coarse clocks), and a loaded
        // machine may stall this thread past the delay before it reads the flag; in that case "already fired" is legitimate.
        bool earlyFire = firedBeforeDelay && elapsedAtRead < 40;
        Check(1, !earlyFire && Volatile.Read(ref fired[0]) && elapsedMillis >= 40,
                "callback fires after the requested delay, not before | Elapsed ms: " + elapsedMillis);

        // Test 2: arguments are passed through correctly.
        int[] captured = { -1 };
        int x = 3;
        int y = 4;
        ScheduledJob timer2 = JobScheduler.Schedule(() => Volatile.Write(ref captured[0], x + y), 20);
        AwaitQuietly(timer2);
        Check(2, Volatile.Read(ref captured[0]) == 7, "arguments are passed through correctly | Got: " + Volatile.Read(ref captured[0]));

        // Test 3: cancel() prevents the callback from firing.
        bool[] cancelFired = { false };
        ScheduledJob timer3 = JobScheduler.Schedule(() => Volatile.Write(ref cancelFired[0], true), 100);
        bool cancelled = timer3.Cancel();
        Thread.Sleep(150);                         // well past the 100 ms delay
        Check(3, cancelled && timer3.IsCancelled && !Volatile.Read(ref cancelFired[0]), "cancel() prevents the callback from firing");

        // Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
        StringBuilder order = new StringBuilder();
        ScheduledJob late = JobScheduler.Schedule(() => { lock (order) { order.Append('c'); } }, 90);
        ScheduledJob middle = JobScheduler.Schedule(() => { lock (order) { order.Append('b'); } }, 60);
        ScheduledJob early = JobScheduler.Schedule(() => { lock (order) { order.Append('a'); } }, 30);
        AwaitQuietly(late);
        AwaitQuietly(middle);
        AwaitQuietly(early);
        string orderText;
        lock (order)
        {
            orderText = order.ToString();
        }
        Check(4, orderText == "abc", "jobs fire in order of their delay | Got: " + orderText);

        // Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
        Stopwatch scheduleWatch = Stopwatch.StartNew();
        ScheduledJob slow = JobScheduler.Schedule(() => { }, 200);
        long scheduleMillis = scheduleWatch.ElapsedMilliseconds;
        slow.Cancel();
        Check(5, scheduleMillis < 100, "schedule() does not block the caller | Took ms: " + scheduleMillis);

        return failures > 0 ? 1 : 0;
    }
}
