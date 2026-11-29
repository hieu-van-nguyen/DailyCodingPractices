/*
 * This problem was asked by Apple.
 *
 * Implement a job scheduler which takes in a function f and an integer n, and
 * calls f after n milliseconds.
 */

import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

public final class JobScheduler {

    /** Daemon timer threads (like the Python daemon Timer) so pending jobs never keep the JVM alive. */
    private static final ScheduledThreadPoolExecutor TIMER = createTimer();

    private JobScheduler() {
    }

    private static ScheduledThreadPoolExecutor createTimer() {
        ScheduledThreadPoolExecutor executor = new ScheduledThreadPoolExecutor(4, runnable -> {
            Thread thread = new Thread(runnable, "job-scheduler");
            thread.setDaemon(true);
            return thread;
        });
        executor.setRemoveOnCancelPolicy(true);
        return executor;
    }

    /**
     * Schedules f to run after n milliseconds on a background timer thread, and returns the underlying
     * {@link ScheduledFuture} so callers can cancel() it if needed (or get() it to wait for the job to finish).
     * Arguments are passed to f by capturing them in the lambda, e.g. {@code schedule(() -> add(3, 4), 20)}.
     * A non-positive n runs the job as soon as a timer thread is free.
     *
     * <p>Time Complexity: O(log k) to schedule among k pending jobs (a delay queue); the callback itself runs
     * after a delay of n milliseconds, off the calling thread.
     * <p>Space Complexity: O(1) per scheduled job
     */
    public static ScheduledFuture<?> schedule(Runnable f, long n) {
        return TIMER.schedule(f, n, TimeUnit.MILLISECONDS);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void awaitQuietly(ScheduledFuture<?> future) {
        try {
            future.get(1, TimeUnit.SECONDS);
        } catch (Exception e) {
            // a cancelled or timed-out future is reported by the checks below
        }
    }

    public static void main(String[] args) throws Exception {
        // Test 1: callback fires after the requested delay, not before.
        AtomicBoolean fired = new AtomicBoolean(false);
        long start = System.nanoTime();
        ScheduledFuture<?> timer1 = schedule(() -> fired.set(true), 50);
        boolean firedBeforeDelay = fired.get();   // should be false, we just started it
        awaitQuietly(timer1);
        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        check(1, !firedBeforeDelay && fired.get() && elapsedMillis >= 49,
                "callback fires after the requested delay, not before | Elapsed ms: " + elapsedMillis);

        // Test 2: arguments are passed through correctly.
        AtomicInteger captured = new AtomicInteger(-1);
        int x = 3;
        int y = 4;
        ScheduledFuture<?> timer2 = schedule(() -> captured.set(x + y), 20);
        awaitQuietly(timer2);
        check(2, captured.get() == 7, "arguments are passed through correctly | Got: " + captured.get());

        // Test 3: cancel() prevents the callback from firing.
        AtomicBoolean cancelFired = new AtomicBoolean(false);
        ScheduledFuture<?> timer3 = schedule(() -> cancelFired.set(true), 100);
        boolean cancelled = timer3.cancel(false);
        Thread.sleep(150);                         // well past the 100 ms delay
        check(3, cancelled && timer3.isCancelled() && !cancelFired.get(), "cancel() prevents the callback from firing");

        // Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
        StringBuffer order = new StringBuffer();
        ScheduledFuture<?> late = schedule(() -> order.append('c'), 90);
        ScheduledFuture<?> middle = schedule(() -> order.append('b'), 60);
        ScheduledFuture<?> early = schedule(() -> order.append('a'), 30);
        awaitQuietly(late);
        awaitQuietly(middle);
        awaitQuietly(early);
        check(4, order.toString().equals("abc"), "jobs fire in order of their delay | Got: " + order);

        // Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
        long before = System.nanoTime();
        ScheduledFuture<?> slow = schedule(() -> { }, 200);
        long scheduleMillis = (System.nanoTime() - before) / 1_000_000;
        slow.cancel(false);
        check(5, scheduleMillis < 100, "schedule() does not block the caller | Took ms: " + scheduleMillis);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
