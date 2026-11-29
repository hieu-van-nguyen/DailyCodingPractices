/*
 * This problem was asked by Google.
 *
 * You are given an array of arrays of integers, where each array
 * corresponds to a row in a triangle of numbers. For example,
 * [[1], [2, 3], [1, 5, 1]] represents the triangle:
 *
 *   1
 *  2 3
 * 1 5 1
 *
 * We define a path in the triangle to start at the top and go down one row
 * at a time to an adjacent value, eventually ending with an entry on the
 * bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
 * of the entries.
 *
 * Write a program that returns the weight of the maximum weight path
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class TriangleMaxPath {

    private TriangleMaxPath() {
    }

    /**
     * Bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so the best weight
     * starting at (row, j) is its value plus the larger of the two best weights below. Fold the triangle upward
     * one row at a time, keeping only one row of running bests; the single value left at the top is the answer.
     * Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is expected to
     * hold r + 1 entries (a shorter row raises ArrayIndexOutOfBoundsException). Sums use long (an overflow beyond
     * the long range is not detected).
     *
     * <p>Time Complexity: O(n) for n total entries
     * <p>Space Complexity: O(r) for r rows
     */
    public static long maxPathWeight(int[][] triangle) {
        if (triangle.length == 0) {
            return 0;
        }
        int[] last = triangle[triangle.length - 1];
        long[] best = new long[last.length];
        for (int j = 0; j < last.length; j++) {
            best[j] = last[j];
        }
        for (int r = triangle.length - 2; r >= 0; r--) {
            int[] row = triangle[r];
            long[] next = new long[row.length];
            for (int j = 0; j < row.length; j++) {
                next[j] = row[j] + Math.max(best[j], best[j + 1]);
            }
            best = next;
        }
        return best[0];
    }

    /** Independent oracle: enumerate every top-to-bottom path. */
    public static long maxPathWeightBruteForce(int[][] triangle) {
        if (triangle.length == 0) {
            return 0;
        }
        return walk(triangle, 0, 0);
    }

    private static long walk(int[][] triangle, int row, int col) {
        long value = triangle[row][col];
        if (row == triangle.length - 1) {
            return value;
        }
        return value + Math.max(walk(triangle, row + 1, col), walk(triangle, row + 1, col + 1));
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
        int[][][] triangles = {
            {{1}, {2, 3}, {1, 5, 1}},                                  // 1 -> 3 -> 5
            {},
            {{7}},
            {{-1}, {-2, -3}},                                          // all negative: least bad path
            {{3}, {7, 4}, {2, 4, 6}, {8, 5, 9, 3}},                    // 3 + 7 + 4 + 9
            {{1}, {1, 1}, {1, 1, 1}},
            {{5}, {-10, 1}, {-10, -10, 2}},                            // 5 + 1 + 2, greedy right works here
            {{1}, {10, 2}, {1, 1, 100}},                               // greedy would take 10; the right branch wins via 100
        };
        long[] expecteds = {9, 0, 7, -3, 23, 3, 8, 103};
        int number = 0;
        for (int i = 0; i < triangles.length; i++) {
            number++;
            int[][] snapshot = new int[triangles[i].length][];
            for (int r = 0; r < snapshot.length; r++) {
                snapshot[r] = triangles[i][r].clone();
            }
            long result = maxPathWeight(triangles[i]);
            boolean ok = result == expecteds[i] && Arrays.deepEquals(triangles[i], snapshot);
            check(number, ok, Arrays.deepToString(triangles[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        java.util.Random rng = new java.util.Random(31);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[][] triangle = new int[rng.nextInt(8)][];
            for (int r = 0; r < triangle.length; r++) {
                triangle[r] = new int[r + 1];
                for (int c = 0; c <= r; c++) {
                    triangle[r][c] = rng.nextInt(19) - 9;
                }
            }
            if (maxPathWeight(triangle) != maxPathWeightBruteForce(triangle)) {
                bad.add(Arrays.deepToString(triangle));
            }
        }
        check(number, bad.isEmpty(), "300 seeded random triangles match the path-enumeration oracle | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
