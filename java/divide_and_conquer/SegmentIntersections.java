/*
 * This problem was asked by Facebook.
 *
 * Suppose you are given two lists of n points, one list p1, p2, ..., pn on
 * the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
 * Imagine a set of n line segments connecting each point pi to qi. Write an
 * algorithm to determine how many pairs of the line segments intersect.
 */

import java.util.Arrays;
import java.util.Random;

public final class SegmentIntersections {

    private SegmentIntersections() {
    }

    /**
     * Segments i and j cross exactly when their endpoints are in opposite order on the two lines:
     * (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort the segments by their bottom point p; then a crossing pair is
     * precisely a pair whose top points q appear out of order, i.e. an inversion in the resulting q sequence.
     * Count inversions with merge sort (the same technique as {@code CountInversions} in this folder).
     *
     * <p>Segments that share an endpoint (equal p or equal q) touch at that point; this is not counted as a
     * crossing. Ties in p are sorted by q so they never register as inversions, and the inversion count is
     * strict, so equal q's are not inversions either.
     *
     * <p>Throws {@link IllegalArgumentException} if the arrays have different lengths.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long countIntersections(int[] p, int[] q) {
        if (p.length != q.length) {
            throw new IllegalArgumentException("p and q must have the same length");
        }
        int n = p.length;
        long[][] segments = new long[n][];
        for (int i = 0; i < n; i++) {
            segments[i] = new long[]{p[i], q[i]};
        }
        Arrays.sort(segments, (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(a[1], b[1]));
        int[] tops = new int[n];
        for (int i = 0; i < n; i++) {
            tops[i] = (int) segments[i][1];
        }
        return sortAndCount(tops, new int[n], 0, n);
    }

    /** Sorts values[from, to) using buffer as scratch space and returns the number of strict inversions inside it. */
    private static long sortAndCount(int[] values, int[] buffer, int from, int to) {
        if (to - from <= 1) {
            return 0;
        }
        int mid = from + (to - from) / 2;
        long crossings = sortAndCount(values, buffer, from, mid) + sortAndCount(values, buffer, mid, to);
        int i = from;
        int j = mid;
        int k = from;
        while (i < mid && j < to) {
            if (values[i] <= values[j]) {
                buffer[k++] = values[i++];
            } else {
                buffer[k++] = values[j++];
                crossings += mid - i;          // values[j] is below every remaining left value
            }
        }
        while (i < mid) {
            buffer[k++] = values[i++];
        }
        while (j < to) {
            buffer[k++] = values[j++];
        }
        System.arraycopy(buffer, from, values, from, to - from);
        return crossings;
    }

    /** Independent oracle: test every pair of segments with the opposite-order condition (computed in long). */
    public static long countIntersectionsBruteForce(int[] p, int[] q) {
        int n = p.length;
        long count = 0;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                // Compare signs: the long product of two int differences can overflow.
                if (Long.signum((long) p[i] - p[j]) * Long.signum((long) q[i] - q[j]) < 0) {
                    count++;
                }
            }
        }
        return count;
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
        // p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
        long result = countIntersections(new int[]{1, 2, 3}, new int[]{3, 2, 1});
        check(1, result == 3, "fully reversed, all 3 pairs cross | Expected: 3, Got: " + result);

        result = countIntersections(new int[]{1, 2, 3}, new int[]{1, 2, 3});
        check(2, result == 0, "parallel segments | Expected: 0, Got: " + result);

        result = countIntersections(new int[]{1, 2}, new int[]{2, 1});
        check(3, result == 1, "a single X | Expected: 1, Got: " + result);

        // Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
        // Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
        result = countIntersections(new int[]{3, 1, 2}, new int[]{1, 2, 3});
        check(4, result == 2, "unsorted bottom points | Expected: 2, Got: " + result);

        check(5, countIntersections(new int[]{}, new int[]{}) == 0 && countIntersections(new int[]{4}, new int[]{9}) == 0,
                "zero or one segment | Expected: 0");

        // Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
        result = countIntersections(new int[]{1, 1, 2}, new int[]{5, 7, 7});
        check(6, result == 0, "segments that only meet at a shared endpoint do not count | Expected: 0, Got: " + result);

        boolean threw = false;
        try {
            countIntersections(new int[]{1, 2}, new int[]{1});
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(7, threw, "mismatched lengths raise IllegalArgumentException");

        Random rng = new Random(14);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int n = rng.nextInt(13);
            int[] p = new int[n];
            int[] q = new int[n];
            for (int i = 0; i < n; i++) {
                p[i] = rng.nextInt(10);
            }
            for (int i = 0; i < n; i++) {
                q[i] = rng.nextInt(10);
            }
            if (countIntersections(p, q) != countIntersectionsBruteForce(p, q)) {
                bad++;
            }
        }
        check(8, bad == 0, "500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: " + bad);

        // Java-only: extreme int values must not overflow the pair comparison or the sort.
        long extreme = countIntersections(new int[]{Integer.MIN_VALUE, Integer.MAX_VALUE, 0},
                new int[]{Integer.MAX_VALUE, Integer.MIN_VALUE, 0});
        check(9, extreme == 3 && extreme == countIntersectionsBruteForce(new int[]{Integer.MIN_VALUE, Integer.MAX_VALUE, 0},
                new int[]{Integer.MAX_VALUE, Integer.MIN_VALUE, 0}),
                "extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: " + extreme);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
