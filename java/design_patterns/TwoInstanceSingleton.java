/*
 * This problem was asked by Microsoft.
 *
 * Implement the singleton pattern with a twist. First, instead of storing
 * one instance, store two instances. And in every even call of
 * getInstance(), return the first instance and in every odd call of
 * getInstance(), return the second instance
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

/**
 * Holds at most two instances for the whole class and alternates between them on every {@link #getInstance()} call.
 *
 * <p>Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
 * the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
 *
 * <p>Instances are created lazily, only when their slot is first needed. The class lock makes the call counter and
 * creation thread-safe, so exactly two instances ever exist even under concurrent callers.
 *
 * <p>Time Complexity: O(1) per call
 * <p>Space Complexity: O(1)
 */
public final class TwoInstanceSingleton {

    private static final TwoInstanceSingleton[] instances = {null, null};
    private static long calls = 0;

    private final int slot;

    // Use getInstance(); the private constructor keeps callers from bypassing the pattern.
    private TwoInstanceSingleton(int slot) {
        this.slot = slot;
    }

    /** Which of the two slots (0 = first, 1 = second) this instance occupies. */
    public int slot() {
        return slot;
    }

    public static synchronized TwoInstanceSingleton getInstance() {
        int slot = (int) (calls % 2);
        calls++;
        if (instances[slot] == null) {
            instances[slot] = new TwoInstanceSingleton(slot);
        }
        return instances[slot];
    }

    /** Test helper: forget all instances and the call counter. */
    static synchronized void reset() {
        instances[0] = null;
        instances[1] = null;
        calls = 0;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        // One class, five consecutive calls (the alternation is global state, so a fresh object per case would
        // hide a broken implementation).
        reset();
        List<TwoInstanceSingleton> got = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            got.add(getInstance());
        }

        List<Integer> slots = new ArrayList<>();
        for (TwoInstanceSingleton instance : got) {
            slots.add(instance.slot());
        }
        check(1, slots.equals(List.of(0, 1, 0, 1, 0)),
                "five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: " + slots);

        boolean samePattern = got.get(0) == got.get(2) && got.get(2) == got.get(4) && got.get(1) == got.get(3);
        check(2, samePattern, "even calls share one object, odd calls the other");

        check(3, got.get(0) != got.get(1), "the two instances are distinct objects");

        reset();
        Set<TwoInstanceSingleton> unique = Collections.newSetFromMap(new IdentityHashMap<>());
        for (int i = 0; i < 20; i++) {
            unique.add(getInstance());
        }
        check(4, unique.size() == 2, "only two instances ever exist over 20 calls | Expected: 2, Got: " + unique.size());

        reset();
        getInstance();
        boolean lazy = instances[0] != null && instances[1] == null;
        check(5, lazy, "second instance not created until needed");

        // 10 threads x 10 calls = 100 calls. Whatever the interleaving, the lock makes the counter alternate
        // globally: each slot is returned exactly 50 times and only two objects are ever created.
        reset();
        List<TwoInstanceSingleton> results = Collections.synchronizedList(new ArrayList<>());
        List<Thread> threads = new ArrayList<>();
        for (int t = 0; t < 10; t++) {
            Thread thread = new Thread(() -> {
                for (int i = 0; i < 10; i++) {
                    results.add(getInstance());
                }
            });
            threads.add(thread);
            thread.start();
        }
        for (Thread thread : threads) {
            thread.join();
        }
        int[] perSlot = new int[2];
        Set<TwoInstanceSingleton> distinct = Collections.newSetFromMap(new IdentityHashMap<>());
        for (TwoInstanceSingleton instance : results) {
            perSlot[instance.slot()]++;
            distinct.add(instance);
        }
        boolean ok = perSlot[0] == 50 && perSlot[1] == 50 && distinct.size() == 2;
        check(6, ok, "thread-safe: 100 concurrent calls | Expected: {0: 50, 1: 50}, Got: {0: " + perSlot[0] + ", 1: "
                + perSlot[1] + "}");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
