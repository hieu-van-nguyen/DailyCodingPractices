/*
 * This problem was asked by Glassdoor.
 *
 * An imminent hurricane threatens the coastal town of Codeville. If at most
 * two people can fit in a rescue boat, and the maximum weight limit for a
 * given boat is k, determine how many boats will be needed to save everyone.
 *
 * For example, given a population with weights [100, 200, 150, 80] and a boat
 * limit of 200, the smallest number of boats required will be three.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class RescueBoats {

    private RescueBoats() {
    }

    /**
     * Greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat anyway; the best
     * partner to offer is the lightest remaining person. If even that pair is over the limit, nobody else fits
     * with this person either (everyone else is heavier than the lightest), so the heaviest goes alone. If the
     * pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as heavy as the
     * lightest, and pairing the lightest with someone else could not leave the remaining people any better off.
     * So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too when the
     * pair fits.
     *
     * <p>Throws {@link IllegalArgumentException} if a weight is negative or exceeds the limit (that person can
     * never be carried), or the limit is not positive while people are waiting. The input array is not modified.
     *
     * <p>Time Complexity: O(n log n) for the sort
     * <p>Space Complexity: O(n) for the sorted copy
     */
    public static int minBoats(int[] weights, int limit) {
        for (int w : weights) {
            if (w < 0) {
                throw new IllegalArgumentException("weights must not be negative");
            }
        }
        if (weights.length > 0) {
            int max = Arrays.stream(weights).max().getAsInt();
            if (limit <= 0 || max > limit) {
                throw new IllegalArgumentException("someone is too heavy for any boat");
            }
        }

        int[] ordered = weights.clone();
        Arrays.sort(ordered);
        int light = 0;
        int heavy = ordered.length - 1;
        int boats = 0;
        while (light <= heavy) {
            if (light < heavy && (long) ordered[light] + ordered[heavy] <= limit) {
                light++;
            }
            heavy--;
            boats++;
        }
        return boats;
    }

    /** Independent oracle: bitmask DP over every group of people, for small populations. */
    public static int minBoatsBySubsets(int[] weights, int limit) {
        int n = weights.length;
        int[] best = new int[1 << n];
        Arrays.fill(best, n);
        best[0] = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            int first = Integer.numberOfTrailingZeros(mask);
            int rest = mask & ~(1 << first);
            best[mask] = best[rest] + 1;                            // the first person rides alone
            for (int j = first + 1; j < n; j++) {
                if ((rest >> j & 1) == 1 && (long) weights[first] + weights[j] <= limit) {
                    best[mask] = Math.min(best[mask], best[rest & ~(1 << j)] + 1);
                }
            }
        }
        return best[(1 << n) - 1];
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
        int result = minBoats(new int[]{100, 200, 150, 80}, 200);
        check(1, result == 3, "prompt example | Expected: 3, Got: " + result);

        int[][] weightLists = {{}, {50}, {100, 100}, {100, 101}, {60, 60, 60}, {10, 10, 10, 10}, {1, 2, 3, 4, 5},
            {3, 5, 3, 4}, {0, 0, 0}, {5, 5, 5, 5}};
        int[] limits = {100, 100, 200, 200, 100, 100, 5, 5, 1, 10};
        int[] expecteds = {0, 1, 1, 2, 3, 2, 3, 4, 2, 2};
        // notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
        // [1,2,3,4,5] is (1,4), (2,3), (5)
        int testNumber = 1;
        for (int i = 0; i < weightLists.length; i++) {
            testNumber++;
            result = minBoats(weightLists[i], limits[i]);
            check(testNumber, result == expecteds[i], "weights=" + Arrays.toString(weightLists[i]) + ", limit=" + limits[i]
                    + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        List<String> errors = new ArrayList<>();
        int[][] badWeights = {{300}, {5, -1}, {5}};
        int[] badLimits = {200, 10, 0};
        for (int i = 0; i < badWeights.length; i++) {
            try {
                minBoats(badWeights[i], badLimits[i]);
                errors.add(Arrays.toString(badWeights[i]) + ", " + badLimits[i]);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(testNumber, errors.isEmpty(), "too-heavy, negative and zero-limit cases raise IllegalArgumentException | Accepted: " + errors);

        testNumber++;
        int[] original = {100, 200, 150, 80};
        minBoats(original, 200);
        check(testNumber, Arrays.equals(original, new int[]{100, 200, 150, 80}), "the input array is not reordered");

        testNumber++;
        Random rng = new Random(111);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            int limit = rng.nextInt(15) + 1;
            int[] weights = new int[rng.nextInt(11)];
            for (int i = 0; i < weights.length; i++) {
                weights[i] = rng.nextInt(limit + 1);
            }
            if (minBoats(weights, limit) != minBoatsBySubsets(weights, limit)) {
                bad.add(Arrays.toString(weights) + ", " + limit);
            }
        }
        check(testNumber, bad.isEmpty(), "1500 seeded random populations match the exhaustive subset DP | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
