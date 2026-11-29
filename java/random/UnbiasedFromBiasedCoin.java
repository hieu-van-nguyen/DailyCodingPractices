/*
 * This problem was asked by Square.
 *
 * Assume you have access to a function tossBiased() which returns 0 or 1
 * with a probability that's not 50-50 (but also not 0-100 or 100-0). You
 * do not know the bias of the coin.
 *
 * Write a function to simulate an unbiased coin toss.
 */

import java.util.HashSet;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.IntSupplier;

public final class UnbiasedFromBiasedCoin {

    private UnbiasedFromBiasedCoin() {
    }

    /** A biased coin: returns 1 with probability 0.7, 0 with probability 0.3. */
    public static int tossBiased() {
        return ThreadLocalRandom.current().nextDouble() < 0.7 ? 1 : 0;
    }

    /** The same biased coin driven by a caller-supplied (e.g. seeded) generator. */
    public static int tossBiased(Random rng) {
        return rng.nextDouble() < 0.7 ? 1 : 0;
    }

    /** Unbiased toss from the default biased coin. */
    public static int unbiasedToss() {
        return unbiasedToss(UnbiasedFromBiasedCoin::tossBiased);
    }

    /**
     * Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) -- exactly equal
     * regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or (1,1) pair
     * is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry.
     *
     * <p>Time Complexity: O(1) expected (retry probability &lt; 1 as long as the coin isn't deterministic)
     * <p>Space Complexity: O(1)
     */
    public static int unbiasedToss(IntSupplier tossBiasedFn) {
        while (true) {
            int first = tossBiasedFn.getAsInt();
            int second = tossBiasedFn.getAsInt();
            if (first == 0 && second == 1) {
                return 0;
            }
            if (first == 1 && second == 0) {
                return 1;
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

    private static IntSupplier sequence(int... values) {
        int[] position = {0};
        return () -> values[position[0]++];
    }

    public static void main(String[] args) {
        // Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
        int result1 = unbiasedToss(sequence(1, 1, 0, 1));
        check(1, result1 == 0, "(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: " + result1);

        // Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
        int result2 = unbiasedToss(sequence(0, 0, 1, 0));
        check(2, result2 == 1, "(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: " + result2);

        // Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
        Random rng = new Random(2024);
        Set<Integer> seen = new HashSet<>();
        boolean inRange = true;
        for (int i = 0; i < 2000; i++) {
            int v = unbiasedToss(() -> tossBiased(rng));
            inRange &= v == 0 || v == 1;
            seen.add(v);
        }
        check(3, inRange, "All results are 0 or 1");
        check(4, seen.size() == 2 && seen.contains(0) && seen.contains(1), "Both outcomes occur over 2000 trials");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
