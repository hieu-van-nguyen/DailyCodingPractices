/*
 * This problem was asked by Facebook.
 *
 * Given a function f, and N return a debounced f of N milliseconds.
 *
 * That is, as long as the debounced f continues to be invoked, f itself
 * will not be called for N milliseconds.
 */

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

public final class Debounce {

    private Debounce() {
    }

    /** Opaque token returned by {@link Scheduler#schedule} and later passed to {@link Scheduler#cancel}. */
    public interface Handle {
    }

    /** Something that can run a callback after a delay and cancel it again. Injectable so tests control time. */
    public interface Scheduler {
        Handle schedule(long delayMs, Runnable fn);

        void cancel(Handle handle);
    }

    /** Real-time scheduler: runs the callback on a daemon timer thread. */
    public static final class ThreadingScheduler implements Scheduler {
        private final ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "debounce-timer");
            thread.setDaemon(true);
            return thread;
        });

        private static final class FutureHandle implements Handle {
            private final ScheduledFuture<?> future;

            private FutureHandle(ScheduledFuture<?> future) {
                this.future = future;
            }
        }

        @Override
        public Handle schedule(long delayMs, Runnable fn) {
            return new FutureHandle(executor.schedule(fn, delayMs, TimeUnit.MILLISECONDS));
        }

        @Override
        public void cancel(Handle handle) {
            ((FutureHandle) handle).future.cancel(false);
        }
    }

    /** Manually advanced clock so tests never sleep. */
    public static final class FakeScheduler implements Scheduler {
        private long now = 0;
        private long nextHandle = 0;
        private final Map<Long, Pending> pending = new LinkedHashMap<>();   // handle id -> (due time, fn)

        private static final class Pending {
            private final long dueTime;
            private final Runnable fn;

            private Pending(long dueTime, Runnable fn) {
                this.dueTime = dueTime;
                this.fn = fn;
            }
        }

        private static final class IdHandle implements Handle {
            private final long id;

            private IdHandle(long id) {
                this.id = id;
            }
        }

        @Override
        public Handle schedule(long delayMs, Runnable fn) {
            long id = nextHandle++;
            pending.put(id, new Pending(now + delayMs, fn));
            return new IdHandle(id);
        }

        @Override
        public void cancel(Handle handle) {
            pending.remove(((IdHandle) handle).id);
        }

        /** Moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first. */
        public void advance(long ms) {
            long target = now + ms;
            while (true) {
                Long bestId = null;
                for (Map.Entry<Long, Pending> entry : pending.entrySet()) {
                    if (entry.getValue().dueTime > target) {
                        continue;
                    }
                    if (bestId == null) {
                        bestId = entry.getKey();
                        continue;
                    }
                    Pending best = pending.get(bestId);
                    long dueTime = entry.getValue().dueTime;
                    if (dueTime < best.dueTime || (dueTime == best.dueTime && entry.getKey() < bestId)) {
                        bestId = entry.getKey();
                    }
                }
                if (bestId == null) {
                    break;
                }
                Pending due = pending.remove(bestId);
                now = due.dueTime;
                due.fn.run();
            }
            now = target;
        }
    }

    /**
     * Trailing-edge debounce. The returned function remembers one pending timer: every call cancels the
     * previous timer and schedules a new one nMs in the future that will invoke f with that call's argument. So
     * f runs only once calls have been quiet for nMs, and it receives the argument of the *last* call in the
     * burst.
     *
     * <p>The scheduler is injectable so tests can drive time manually instead of sleeping; the overload without
     * one uses real daemon timer threads.
     *
     * <p>Time Complexity: O(1) per call
     * <p>Space Complexity: O(1)
     */
    public static <T> Consumer<T> debounce(Consumer<? super T> f, long nMs, Scheduler scheduler) {
        Object lock = new Object();
        Handle[] pending = {null};

        return arg -> {
            synchronized (lock) {
                if (pending[0] != null) {
                    scheduler.cancel(pending[0]);
                }
                pending[0] = scheduler.schedule(nMs, () -> f.accept(arg));
            }
        };
    }

    /** Same as above for a two-argument function (the Python version forwarded any positional/keyword args). */
    public static <A, B> BiConsumer<A, B> debounceBi(BiConsumer<? super A, ? super B> f, long nMs, Scheduler scheduler) {
        Consumer<Object[]> single = debounce((Object[] args) -> {
            @SuppressWarnings("unchecked")
            A a = (A) args[0];
            @SuppressWarnings("unchecked")
            B b = (B) args[1];
            f.accept(a, b);
        }, nMs, scheduler);
        return (a, b) -> single.accept(new Object[]{a, b});
    }

    /** Debounce using real time (daemon timer thread). */
    public static <T> Consumer<T> debounce(Consumer<? super T> f, long nMs) {
        return debounce(f, nMs, new ThreadingScheduler());
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        List<String> calls = new ArrayList<>();
        FakeScheduler scheduler = new FakeScheduler();
        Consumer<String> d = debounce(calls::add, 100, scheduler);

        d.accept("a");                 // t=0   -> would fire at 100
        scheduler.advance(50);
        d.accept("b");                 // t=50  -> would fire at 150
        scheduler.advance(50);
        d.accept("c");                 // t=100 -> fires at 200

        scheduler.advance(99);         // t=199: still inside the window
        check(1, calls.isEmpty(), "f not called during the quiet window | Expected: [], Got: " + calls);

        scheduler.advance(1);          // t=200
        check(2, calls.equals(List.of("c")), "fires once, with the last call's args | Expected: [c], Got: " + calls);

        d.accept("d");
        scheduler.advance(100);
        check(3, calls.equals(List.of("c", "d")), "a later burst fires separately | Expected: [c, d], Got: " + calls);

        List<Integer> calls2 = new ArrayList<>();
        FakeScheduler scheduler2 = new FakeScheduler();
        Consumer<Integer> d2 = debounce(calls2::add, 100, scheduler2);
        scheduler2.advance(1000);
        check(4, calls2.isEmpty(), "never invoked -> f never called | Expected: [], Got: " + calls2);

        // Continuous invocation every 50ms keeps postponing f indefinitely.
        for (int i = 0; i < 10; i++) {
            d2.accept(i);
            if (i < 9) {
                scheduler2.advance(50);
            }
        }
        scheduler2.advance(99);
        List<Integer> before = new ArrayList<>(calls2);
        scheduler2.advance(1);
        boolean ok = before.isEmpty() && calls2.equals(List.of(9));
        check(5, ok, "steady invocations postpone f until quiet | Expected: [] then [9], Got: " + before + " then " + calls2);

        // Several arguments are forwarded (Python: positional and keyword arguments; Java: debounceBi, the BiConsumer variant).
        List<String> calls3 = new ArrayList<>();
        FakeScheduler scheduler3 = new FakeScheduler();
        BiConsumer<Integer, Integer> d3 = debounceBi((Integer x, Integer y) -> calls3.add("(" + x + ", " + y + ")"), 10, scheduler3);
        d3.accept(1, 2);
        scheduler3.advance(10);
        check(6, calls3.equals(List.of("(1, 2)")), "multiple args forwarded | Expected: [(1, 2)], Got: " + calls3);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
