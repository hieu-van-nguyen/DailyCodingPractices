/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand5() that returns an integer from 1 to 5 (inclusive)
 * with uniform probability, implement a function rand7() that returns an
 * integer from 1 to 7 (inclusive).
 */

import java.util.NoSuchElementException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.IntSupplier;

public final class Rand7FromRand5 {

    private Rand7FromRand5() {
    }

    /** The given primitive: a uniform integer from 1 to 5 (inclusive). */
    public static int rand5() {
        return ThreadLocalRandom.current().nextInt(1, 6);
    }

    /** {@link #rand7(IntSupplier)} on top of the built-in {@link #rand5()}. */
    public static int rand7() {
        return rand7(Rand7FromRand5::rand5);
    }

    /**
     * Combine two independent rand5() calls into a uniformly random integer in [1, 25]:
     * (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
     * largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
     * with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
     * number of retries.
     *
     * <p>Time Complexity: O(1) expected (rejection probability 4/25 per try)
     * <p>Space Complexity: O(1)
     */
    public static int rand7(IntSupplier rand5Fn) {
        while (true) {
            int num = (rand5Fn.getAsInt() - 1) * 5 + rand5Fn.getAsInt();
            if (num <= 21) {
                return (num - 1) % 7 + 1;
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
        int trials = 10000;
        Random rng = new Random(75);
        boolean inRange = true;
        boolean[] seen = new boolean[8];
        for (int i = 0; i < trials; i++) {
            int v = rand7(() -> rng.nextInt(5) + 1);
            inRange &= 1 <= v && v <= 7;
            if (v >= 1 && v <= 7) {
                seen[v] = true;
            }
        }
        boolean allSeen = true;
        for (int v = 1; v <= 7; v++) {
            allSeen &= seen[v];
        }
        check(1, inRange, "All " + trials + " results within [1, 7]");
        check(2, allSeen, "All values 1-7 appeared at least once");

        // Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
        // behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
        // the second pair is then the one actually mapped to a result.
        int result = rand7(sequence(5, 5,    // (5-1)*5+5 = 25 -> rejected (>21), retry
                5, 1));                      // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
        check(3, result == 7, "Deterministic sequence | Expected: 7, Got: " + result);

        // Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
        // 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
        int[] hits = new int[8];
        int rejected = 0;
        for (int a = 1; a <= 5; a++) {
            for (int b = 1; b <= 5; b++) {
                int num = (a - 1) * 5 + b;
                if (num <= 21) {
                    hits[rand7(sequence(a, b))]++;
                } else {
                    rejected++;
                }
            }
        }
        boolean uniform = rejected == 4;
        for (int v = 1; v <= 7; v++) {
            uniform &= hits[v] == 3;
        }
        check(4, uniform, "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected");

        boolean defaultInRange = true;
        for (int i = 0; i < 2000; i++) {
            int v = rand7();
            defaultInRange &= 1 <= v && v <= 7;
        }
        check(5, defaultInRange, "default rand5() source yields values in [1, 7]");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
