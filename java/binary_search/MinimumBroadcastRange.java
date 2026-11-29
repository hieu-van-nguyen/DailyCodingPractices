/*
 * This problem was asked by Spotify.
 *
 * You are the technical director of WSPT radio, serving listeners nationwide.
 * For simplicity's sake we can consider each listener to live along a
 * horizontal line stretching from 0 (west) to 1000 (east).
 *
 * Given a list of N listeners, and a list of M radio towers, each placed at
 * various locations along this line, determine what the minimum broadcast
 * range would have to be in order for each listener's home to be covered.
 *
 * For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
 * this case the minimum range would be 5, since that would be required for
 * the tower at position 15 to reach the listener at position 20
 */

import java.util.Arrays;
import java.util.Random;

public final class MinimumBroadcastRange {

    private MinimumBroadcastRange() {
    }

    /**
     * Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
     * The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
     * listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
     * them (the nearest tower must be one of those two).
     *
     * <p>No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
     * {@link IllegalArgumentException}. The inputs are not modified. Positions may be integers (this overload)
     * or doubles (see {@link #minimumRange(double[], double[])}); the 0..1000 limit in the prompt is not
     * enforced.
     *
     * <p>Time Complexity: O((N + M) log M)
     * <p>Space Complexity: O(M)
     */
    public static long minimumRange(long[] listeners, long[] towers) {
        if (listeners.length == 0) {
            return 0;
        }
        if (towers.length == 0) {
            throw new IllegalArgumentException("there are no towers to cover the listeners");
        }
        long[] ordered = towers.clone();
        Arrays.sort(ordered);
        long farthest = 0;
        for (long listener : listeners) {
            int index = bisectLeft(ordered, listener);
            long nearest = Long.MAX_VALUE;
            for (int j = index - 1; j <= index; j++) {
                if (0 <= j && j < ordered.length) {
                    nearest = Math.min(nearest, Math.abs(listener - ordered[j]));
                }
            }
            farthest = Math.max(farthest, nearest);
        }
        return farthest;
    }

    /** Same algorithm for floating-point positions. */
    public static double minimumRange(double[] listeners, double[] towers) {
        if (listeners.length == 0) {
            return 0;
        }
        if (towers.length == 0) {
            throw new IllegalArgumentException("there are no towers to cover the listeners");
        }
        double[] ordered = towers.clone();
        Arrays.sort(ordered);
        double farthest = 0;
        for (double listener : listeners) {
            int low = 0;
            int high = ordered.length;
            while (low < high) {
                int mid = low + (high - low) / 2;
                if (ordered[mid] < listener) {
                    low = mid + 1;
                } else {
                    high = mid;
                }
            }
            double nearest = Double.POSITIVE_INFINITY;
            for (int j = low - 1; j <= low; j++) {
                if (0 <= j && j < ordered.length) {
                    nearest = Math.min(nearest, Math.abs(listener - ordered[j]));
                }
            }
            farthest = Math.max(farthest, nearest);
        }
        return farthest;
    }

    /** Index of the first element of the sorted array that is not less than value (the array length if none). */
    private static int bisectLeft(long[] ordered, long value) {
        int low = 0;
        int high = ordered.length;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (ordered[mid] < value) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    /**
     * Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
     * small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
     * only; the towers must not be empty unless there are no listeners.)
     */
    public static long minimumRangeBySearchOnAnswer(long[] listeners, long[] towers) {
        if (listeners.length == 0) {
            return 0;
        }
        long maxPosition = Long.MIN_VALUE;
        long minPosition = Long.MAX_VALUE;
        for (long v : listeners) {
            maxPosition = Math.max(maxPosition, v);
            minPosition = Math.min(minPosition, v);
        }
        for (long v : towers) {
            maxPosition = Math.max(maxPosition, v);
            minPosition = Math.min(minPosition, v);
        }
        long low = 0;
        long high = maxPosition - minPosition;
        while (low < high) {
            long mid = low + (high - low) / 2;
            if (covered(listeners, towers, mid)) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        return low;
    }

    private static boolean covered(long[] listeners, long[] towers, long radius) {
        for (long listener : listeners) {
            boolean any = false;
            for (long tower : towers) {
                if (Math.abs(listener - tower) <= radius) {
                    any = true;
                    break;
                }
            }
            if (!any) {
                return false;
            }
        }
        return true;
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
        long result = minimumRange(new long[]{1, 5, 11, 20}, new long[]{4, 8, 15});
        check(1, result == 5, "prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: " + result);

        long[][][] inputs = {
            {{}, {4}},
            {{7}, {7}},
            {{7}, {3, 100}},
            {{0, 1000}, {500}},
            {{10}, {4, 12}},
            {{1, 2, 3}, {2}},
            {{5, 5, 5}, {1, 9}},
            {{0, 10, 20, 30}, {0, 10, 20, 30}},
        };
        long[] expecteds = {0, 0, 4, 500, 2, 1, 4, 0};
        int testNumber = 1;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            long r = minimumRange(inputs[i][0], inputs[i][1]);
            check(testNumber, r == expecteds[i], "listeners=" + Arrays.toString(inputs[i][0]) + ", towers="
                    + Arrays.toString(inputs[i][1]) + " | Expected: " + expecteds[i] + ", Got: " + r);
        }

        testNumber++;
        double[] floatListeners = {2.5};
        double[] floatTowers = {1, 4};
        double floatResult = minimumRange(floatListeners, floatTowers);
        check(testNumber, floatResult == 1.5, "listeners=" + Arrays.toString(floatListeners) + ", towers="
                + Arrays.toString(floatTowers) + " (floating-point positions) | Expected: 1.5, Got: " + floatResult);

        testNumber++;
        boolean threw;
        try {
            minimumRange(new long[]{1, 2}, new long[]{});
            threw = false;
        } catch (IllegalArgumentException expected) {
            threw = true;
        }
        check(testNumber, threw, "listeners but no towers throws IllegalArgumentException");

        testNumber++;
        long[] listeners = {11, 1, 20, 5};
        long[] towers = {15, 4, 8};
        minimumRange(listeners, towers);
        check(testNumber, Arrays.equals(listeners, new long[]{11, 1, 20, 5}) && Arrays.equals(towers, new long[]{15, 4, 8}),
                "the input arrays are not reordered");

        testNumber++;
        Random rng = new Random(127);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            long[] ls = new long[rng.nextInt(13)];
            for (int i = 0; i < ls.length; i++) {
                ls[i] = rng.nextInt(1001);
            }
            long[] ts = new long[1 + rng.nextInt(6)];
            for (int i = 0; i < ts.length; i++) {
                ts[i] = rng.nextInt(1001);
            }
            long brute = 0;
            for (long l : ls) {
                long nearest = Long.MAX_VALUE;
                for (long t : ts) {
                    nearest = Math.min(nearest, Math.abs(l - t));
                }
                brute = Math.max(brute, nearest);
            }
            long r = minimumRange(ls, ts);
            if (r != brute || r != minimumRangeBySearchOnAnswer(ls, ts)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "1000 seeded random layouts match both the brute-force nearest tower and a "
                + "binary search on the range | Bad: " + bad);

        testNumber++;
        long[] bigListeners = new long[100_000];
        for (int i = 0; i < bigListeners.length; i++) {
            bigListeners[i] = rng.nextInt(1_000_000_001);
        }
        long[] bigTowers = new long[50_000];
        for (int i = 0; i < bigTowers.length; i++) {
            bigTowers[i] = rng.nextInt(1_000_000_001);
        }
        long bigResult = minimumRange(bigListeners, bigTowers);
        // Every listener must be covered by the returned range, and some listener must need exactly it.
        long[] sortedTowers = bigTowers.clone();
        Arrays.sort(sortedTowers);
        long maxDistance = 0;
        int needingExactly = 0;
        long[] distances = new long[bigListeners.length];
        for (int i = 0; i < bigListeners.length; i++) {
            int at = bisectLeft(sortedTowers, bigListeners[i]);
            long below = Math.abs(bigListeners[i] - sortedTowers[Math.max(0, at - 1)]);
            long above = Math.abs(bigListeners[i] - sortedTowers[Math.min(sortedTowers.length - 1, at)]);
            distances[i] = Math.min(below, above);
            maxDistance = Math.max(maxDistance, distances[i]);
        }
        for (long d : distances) {
            if (d == bigResult) {
                needingExactly++;
            }
        }
        check(testNumber, bigResult == maxDistance && needingExactly >= 1,
                "100000 listeners and 50000 towers (range " + bigResult + ")");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
