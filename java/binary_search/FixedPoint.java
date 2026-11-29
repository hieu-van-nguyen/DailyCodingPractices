/*
 * This problem was asked by Apple.
 *
 * A fixed point in an array is an element whose value is equal to its index.
 *
 * Given a sorted array of distinct elements, return a fixed point, if one
 * exists. Otherwise, return False.
 *
 * For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
 * you should return False
 *
 * This problem was asked by Amazon.
 *
 * Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.
 *
 * For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
 *
 * (In Java, "False" in the first prompt is returned as null by findFixedPoint, the same as the second prompt.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class FixedPoint {

    private FixedPoint() {
    }

    /**
     * Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ by at least 1, so
     * a[i+1] - (i+1) &gt;= a[i] - i: the difference never decreases. A fixed point is where it equals 0, so:
     * <ul>
     * <li>a[mid] - mid &lt; 0 (a[mid] &lt; mid): every fixed point is to the right;</li>
     * <li>a[mid] - mid &gt; 0: every fixed point is to the left;</li>
     * <li>equal: found.</li>
     * </ul>
     * Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
     * fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
     *
     * <p>Returns the fixed point's value (which equals its index), or {@code null} where the prompt says False.
     * A fixed point at index 0 is returned as 0, so callers must compare with {@code == null}, not by
     * truthiness.
     *
     * <p>Time Complexity: O(log n)
     * <p>Space Complexity: O(1)
     */
    public static Integer findFixedPoint(int[] sortedDistinct) {
        int low = 0;
        int high = sortedDistinct.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int value = sortedDistinct[mid];
            if (value == mid) {
                return mid;
            }
            if (value < mid) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return null;
    }

    /** Independent oracle: every index whose value equals it. */
    public static List<Integer> findFixedPointsLinear(int[] values) {
        List<Integer> result = new ArrayList<>();
        for (int i = 0; i < values.length; i++) {
            if (values[i] == i) {
                result.add(i);
            }
        }
        return result;
    }

    /**
     * The same monotone difference a[i] - i, but now searching for the LOWEST index where it is 0. Because the
     * difference never decreases, the first index with a[i] - i &gt;= 0 is the only candidate: if its difference
     * is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so there is
     * none. A leftmost binary search finds that index.
     *
     * <p>Returns the index (which equals the value there) or {@code null}. Index 0 is a valid answer, so compare
     * with {@code == null}.
     *
     * <p>Time Complexity: O(log n)
     * <p>Space Complexity: O(1)
     */
    public static Integer findLowestFixedPoint(int[] sortedDistinct) {
        int low = 0;
        int high = sortedDistinct.length;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if ((long) sortedDistinct[mid] - mid >= 0) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        if (low < sortedDistinct.length && sortedDistinct[low] == low) {
            return low;
        }
        return null;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Sorted distinct random sample of the given size from [from, to), like Python's sorted(rng.sample(range)). */
    private static int[] sortedSample(Random rng, int from, int to, int size) {
        List<Integer> pool = new ArrayList<>();
        for (int v = from; v < to; v++) {
            pool.add(v);
        }
        Collections.shuffle(pool, rng);
        int[] sample = new int[size];
        for (int i = 0; i < size; i++) {
            sample[i] = pool.get(i);
        }
        Arrays.sort(sample);
        return sample;
    }

    public static void main(String[] args) {
        Integer result = findFixedPoint(new int[]{-6, 0, 2, 40});
        check(1, result != null && result == 2, "prompt example | Expected: 2, Got: " + result);

        result = findFixedPoint(new int[]{1, 5, 7, 8});
        check(2, result == null, "prompt example with no fixed point (null stands for False) | Expected: null, Got: "
                + result);

        result = findFixedPoint(new int[]{0, 5});
        check(3, result != null && result == 0, "a fixed point at index 0 is the integer 0, not null | Got: " + result);

        result = findFixedPoint(new int[]{});
        check(4, result == null, "empty array | Got: " + result);

        result = findFixedPoint(new int[]{-3, -1, 2, 7});
        check(5, result != null && result == 2, "negatives before the fixed point | Got: " + result);

        result = findFixedPoint(new int[]{-5, -4, -3, 3});
        check(6, result != null && result == 3, "fixed point at the last index | Got: " + result);

        result = findFixedPoint(new int[]{0, 1, 2, 3});
        check(7, result != null && result >= 0 && result <= 3, "every element is a fixed point; any one will do | Got: "
                + result);

        Integer single0 = findFixedPoint(new int[]{0});
        check(8, findFixedPoint(new int[]{5}) == null && single0 != null && single0 == 0, "single elements");
        check(9, findFixedPoint(new int[]{2, 3, 4}) == null && findFixedPoint(new int[]{-3, -2, -1}) == null,
                "all values above or all below their index");

        Random rng = new Random(99);
        int bad = 0;
        int found = 0;
        int missing = 0;
        for (int round = 0; round < 3000; round++) {
            int size = rng.nextInt(10);
            int[] values = sortedSample(rng, -8, 14, size);
            Integer r = findFixedPoint(values);
            List<Integer> expected = findFixedPointsLinear(values);
            boolean wrong;
            if (!expected.isEmpty()) {
                found++;
                wrong = r == null || !expected.contains(r);
            } else {
                missing++;
                wrong = r != null;
            }
            if (wrong) {
                bad++;
            }
        }
        check(10, bad == 0 && found > 300 && missing > 300, "3000 seeded random sorted distinct arrays: finds a true "
                + "fixed point exactly when one exists (" + found + " with, " + missing + " without) | Bad: " + bad);

        int million = 1_000_000;
        int[] below = new int[million];
        int[] identity = new int[million];
        for (int i = 0; i < million; i++) {
            below[i] = i - million;
            identity[i] = i;
        }
        Integer fromIdentity = findFixedPoint(identity);
        check(11, findFixedPoint(below) == null && fromIdentity != null && fromIdentity >= 0 && fromIdentity < million,
                "a million elements");

        // --- second prompt: the LOWEST fixed point, null when absent ---
        result = findLowestFixedPoint(new int[]{-5, -3, 2, 3});
        check(12, result != null && result == 2, "second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest "
                + "is 2 | Got: " + result);

        Integer zeroFirst = findLowestFixedPoint(new int[]{0, 5});
        Integer run = findLowestFixedPoint(new int[]{0, 1, 2, 3});
        Integer last = findLowestFixedPoint(new int[]{-2, -1, 0, 3});
        boolean ok = findLowestFixedPoint(new int[]{}) == null && findLowestFixedPoint(new int[]{1, 5, 7}) == null
                && zeroFirst != null && zeroFirst == 0 && run != null && run == 0 && last != null && last == 3
                && findLowestFixedPoint(new int[]{-3, -2, -1}) == null;
        check(13, ok, "empty, none, index 0 (returned as 0, not null), a run of fixed points (the first one) and the "
                + "last index");

        bad = 0;
        for (int round = 0; round < 3000; round++) {
            int[] values = sortedSample(rng, -8, 14, rng.nextInt(10));
            List<Integer> expected = findFixedPointsLinear(values);
            Integer lowest = findLowestFixedPoint(values);
            Integer want = expected.isEmpty() ? null : expected.get(0);
            if (lowest == null ? want != null : !lowest.equals(want)) {
                bad++;
            }
        }
        check(14, bad == 0, "3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit "
                + "of a linear scan | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
