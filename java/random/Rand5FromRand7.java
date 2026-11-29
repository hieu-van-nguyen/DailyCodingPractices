/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand7() that returns an integer from 1 to 7 (inclusive)
 * with uniform probability, implement a function rand5() that returns an
 * integer from 1 to 5 (inclusive).
 */

import java.util.NoSuchElementException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.IntSupplier;

public final class Rand5FromRand7 {

    private Rand5FromRand7() {
    }

    /** The given primitive: a uniform integer from 1 to 7 (inclusive). */
    public static int rand7() {
        return ThreadLocalRandom.current().nextInt(1, 8);
    }

    /** {@link #rand5(IntSupplier)} on top of the built-in {@link #rand7()}. */
    public static int rand5() {
        return rand5(Rand5FromRand7::rand7);
    }

    /**
     * Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above 5 and
     * retry -- the remaining 1..5 values are exactly uniform.
     *
     * <p>Time Complexity: O(1) expected (rejection probability 2/7 per try)
     * <p>Space Complexity: O(1)
     */
    public static int rand5(IntSupplier rand7Fn) {
        while (true) {
            int num = rand7Fn.getAsInt();
            if (num <= 5) {
                return num;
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
        // Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
        // actually exercised, not skipped.
        int result = rand5(sequence(7, 6, 3));
        check(1, result == 3, "Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: " + result);

        // A sequence with no rejections at all.
        int result2 = rand5(sequence(5));
        check(2, result2 == 5, "No rejection needed | Expected: 5, Got: " + result2);

        // Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
        // eventually seen -- never a distribution claim.
        Random rng = new Random(57);
        int[] seen = new int[6];
        boolean inRange = true;
        for (int i = 0; i < 5000; i++) {
            int v = rand5(() -> rng.nextInt(7) + 1);
            inRange &= 1 <= v && v <= 5;
            if (v >= 1 && v <= 5) {
                seen[v]++;
            }
        }
        boolean allSeen = true;
        for (int v = 1; v <= 5; v++) {
            allSeen &= seen[v] > 0;
        }
        check(3, inRange, "All results within [1, 5]");
        check(4, allSeen, "All values 1-5 appeared at least once");

        // Extra: the default rand7() source stays in range, and every accepted input maps to itself.
        boolean defaultInRange = true;
        for (int i = 0; i < 2000; i++) {
            int v = rand5();
            defaultInRange &= 1 <= v && v <= 5;
        }
        boolean identity = true;
        for (int v = 1; v <= 5; v++) {
            identity &= rand5(sequence(v)) == v;
        }
        check(5, defaultInRange && identity, "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
