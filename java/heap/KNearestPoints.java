/*
 * This problem was asked by LinkedIn.
 *
 * Given a list of points, a central point, and an integer k, find the
 * nearest k points from the central point.
 *
 * For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
 * central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
 */

import java.util.Arrays;
import java.util.Comparator;
import java.util.PriorityQueue;

public final class KNearestPoints {

    private KNearestPoints() {
    }

    private record Keyed(long distance, int index, int[] point) {
    }

    /**
     * Squared Euclidean distance orders points identically to true distance, so no square roots are needed. A
     * bounded max-heap of size k (the k best seen so far, worst on top) is kept while scanning, which is faster
     * than a full sort when k is much smaller than n.
     *
     * <p>Tie rule: points at equal distance are ordered by their position in the input (the index is part of the
     * key), so the result is deterministic. Results come back nearest first. If k >= points.length all points are
     * returned; k <= 0 returns an empty array. Points and the center are {x, y} pairs; the input is not modified
     * (the returned arrays are the input's point arrays).
     *
     * <p>Coordinates are ints; distances are exact longs (Math.*Exact throws ArithmeticException if a squared
     * distance would exceed the long range, which needs coordinates differing by more than about 2^31).
     *
     * <p>Time Complexity: O(n log k)
     * <p>Space Complexity: O(k)
     */
    public static int[][] kNearest(int[][] points, int[] center, int k) {
        if (k <= 0) {
            return new int[0][];
        }

        long cx = center[0];
        long cy = center[1];
        // Max-heap: the worst kept entry (largest distance, then latest index) is on top.
        PriorityQueue<Keyed> heap = new PriorityQueue<>(
                Comparator.comparingLong(Keyed::distance).thenComparingInt(Keyed::index).reversed());
        for (int index = 0; index < points.length; index++) {
            long dx = points[index][0] - cx;
            long dy = points[index][1] - cy;
            long distance = Math.addExact(Math.multiplyExact(dx, dx), Math.multiplyExact(dy, dy));
            heap.add(new Keyed(distance, index, points[index]));
            if (heap.size() > k) {
                heap.poll();
            }
        }

        Keyed[] kept = heap.toArray(new Keyed[0]);
        Arrays.sort(kept, Comparator.comparingLong(Keyed::distance).thenComparingInt(Keyed::index));
        int[][] result = new int[kept.length][];
        for (int i = 0; i < kept.length; i++) {
            result[i] = kept[i].point();
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int[][] deepCopy(int[][] points) {
        int[][] copy = new int[points.length][];
        for (int i = 0; i < points.length; i++) {
            copy[i] = points[i].clone();
        }
        return copy;
    }

    public static void main(String[] args) {
        Object[][] testCases = {
            {new int[][]{{0, 0}, {5, 4}, {3, 1}}, new int[]{1, 2}, 2, new int[][]{{0, 0}, {3, 1}}},
            {new int[][]{{0, 0}, {5, 4}, {3, 1}}, new int[]{1, 2}, 1, new int[][]{{0, 0}}},
            {new int[][]{{0, 0}, {5, 4}, {3, 1}}, new int[]{1, 2}, 3, new int[][]{{0, 0}, {3, 1}, {5, 4}}},
            {new int[][]{{0, 0}, {5, 4}, {3, 1}}, new int[]{1, 2}, 10, new int[][]{{0, 0}, {3, 1}, {5, 4}}},   // k larger than n
            {new int[][]{{0, 0}, {5, 4}, {3, 1}}, new int[]{1, 2}, 0, new int[][]{}},
            {new int[][]{}, new int[]{0, 0}, 3, new int[][]{}},
            {new int[][]{{1, 0}, {0, 1}, {-1, 0}, {5, 5}}, new int[]{0, 0}, 2, new int[][]{{1, 0}, {0, 1}}},
            {new int[][]{{0, 0}, {0, 0}, {9, 9}}, new int[]{0, 0}, 2, new int[][]{{0, 0}, {0, 0}}},            // duplicate points
            {new int[][]{{-3, -4}, {3, 4}, {1, 1}}, new int[]{0, 0}, 1, new int[][]{{1, 1}}},                  // negative coordinates
        };

        int number = 0;
        for (Object[] testCase : testCases) {
            number++;
            int[][] points = (int[][]) testCase[0];
            int[] center = (int[]) testCase[1];
            int k = (Integer) testCase[2];
            int[][] expected = (int[][]) testCase[3];
            int[][] snapshot = deepCopy(points);
            int[][] result = kNearest(points, center, k);
            boolean ok = Arrays.deepEquals(result, expected) && Arrays.deepEquals(points, snapshot);
            check(number, ok, "center=" + Arrays.toString(center) + ", k=" + k + ", points=" + Arrays.deepToString(points)
                    + " | Expected: " + Arrays.deepToString(expected) + ", Got: " + Arrays.deepToString(result));
        }

        number++;
        int[][] extreme = {{Integer.MAX_VALUE, Integer.MAX_VALUE}, {Integer.MIN_VALUE, 0}, {1, 1}};
        int[][] nearest = kNearest(extreme, new int[]{0, 0}, 2);
        check(number, Arrays.deepEquals(nearest, new int[][]{{1, 1}, {Integer.MIN_VALUE, 0}}),
                "extreme int coordinates are handled with exact long distances | Got: " + Arrays.deepToString(nearest));

        number++;
        java.util.Random rng = new java.util.Random(77);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int[][] points = new int[rng.nextInt(30)][];
            for (int i = 0; i < points.length; i++) {
                points[i] = new int[]{rng.nextInt(11) - 5, rng.nextInt(11) - 5};
            }
            int[] center = {rng.nextInt(11) - 5, rng.nextInt(11) - 5};
            int k = rng.nextInt(35) - 2;
            // Oracle: stable full sort by squared distance.
            Integer[] order = new Integer[points.length];
            for (int i = 0; i < order.length; i++) {
                order[i] = i;
            }
            Arrays.sort(order, Comparator.comparingLong((Integer i) ->
                    (long) (points[i][0] - center[0]) * (points[i][0] - center[0])
                            + (long) (points[i][1] - center[1]) * (points[i][1] - center[1])));
            int expectedSize = Math.max(0, Math.min(k, points.length));
            int[][] expected = new int[expectedSize][];
            for (int i = 0; i < expectedSize; i++) {
                expected[i] = points[order[i]];
            }
            if (!Arrays.deepEquals(kNearest(points, center, k), expected)) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random point sets match a stable full sort | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
