/*
 * This problem was asked by Google.
 *
 * Given an integer n and a list of integers l, write a function that
 * randomly generates a number from 0 to n-1 that isn't in l (uniform).
 */

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.IntSupplier;

public final class RandExcludingList {

    private RandExcludingList() {
    }

    /** Uses a thread-local generator drawing uniformly from [0, n - 1]. */
    public static int randExcluding(int n, Collection<Integer> excluded) {
        return randExcluding(n, excluded, null);
    }

    /**
     * Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
     * Every allowed value has equal probability of being accepted on each try, so the conditional distribution
     * over accepted draws is exactly uniform over the allowed values.
     *
     * <p>Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
     * As in the Python version the check is on the number of distinct excluded values: if it is at least n,
     * {@link IllegalArgumentException} is thrown (even if some excluded values lie outside [0, n - 1]).
     * {@code randFn} (nullable) replaces the default uniform draw, for deterministic tests.
     *
     * <p>Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
     * O(|excluded|) set conversion
     * <p>Space Complexity: O(|excluded|)
     */
    public static int randExcluding(int n, Collection<Integer> excluded, IntSupplier randFn) {
        Set<Integer> excludedSet = new HashSet<>(excluded);
        if (excludedSet.size() >= n) {
            throw new IllegalArgumentException("every value in [0, n - 1] is excluded; no valid draw exists");
        }

        IntSupplier draw = randFn != null ? randFn : () -> ThreadLocalRandom.current().nextInt(n);

        while (true) {
            int candidate = draw.getAsInt();
            if (!excludedSet.contains(candidate)) {
                return candidate;
            }
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** A supplier replaying the given values in order (NoSuchElementException once they run out). */
    private static IntSupplier sequence(int... values) {
        int[] position = {0};
        return () -> {
            if (position[0] >= values.length) {
                throw new NoSuchElementException("no more values");
            }
            return values[position[0]++];
        };
    }

    public static void main(String[] args) {
        // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
        // actually exercised.
        int result1 = randExcluding(5, List.of(2, 4), sequence(2, 4, 1));
        check(1, result1 == 1, "Rejects 2, 4, then accepts 1 | Expected: 1, Got: " + result1);

        // No rejection needed.
        int result2 = randExcluding(5, List.of(0, 1), sequence(3));
        check(2, result2 == 3, "No rejection needed | Expected: 3, Got: " + result2);

        // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
        // value eventually appears (the latter with a seeded generator).
        List<Integer> excluded = List.of(1, 3);
        boolean inRange = true;
        boolean neverExcluded = true;
        for (int i = 0; i < 2000; i++) {
            int v = randExcluding(5, excluded);
            inRange &= 0 <= v && v < 5;
            neverExcluded &= !excluded.contains(v);
        }
        Random rng = new Random(2024);
        Set<Integer> results = new HashSet<>();
        for (int i = 0; i < 2000; i++) {
            results.add(randExcluding(5, excluded, () -> rng.nextInt(5)));
        }
        check(3, inRange, "All results within [0, n-1]");
        check(4, neverExcluded, "No result is ever in the excluded list");
        check(5, results.equals(Set.of(0, 2, 4)), "All allowed values appeared at least once | Got: " + new java.util.TreeSet<>(results));

        // Every value excluded -> no valid draw exists, should raise.
        boolean raised = false;
        try {
            randExcluding(3, List.of(0, 1, 2));
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(6, raised, "All values excluded raises IllegalArgumentException");

        // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
        boolean duplicatesOk = randExcluding(3, List.of(0, 0, 0, 1, 1), sequence(0, 1, 2)) == 2;
        boolean zeroRaises = false;
        try {
            randExcluding(0, List.of());
        } catch (IllegalArgumentException e) {
            zeroRaises = true;
        }
        check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
