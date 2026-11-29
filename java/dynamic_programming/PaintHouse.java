/*
 * This problem was asked by Facebook.
 *
 * A builder is looking to build a row of N houses that can be of K different
 * colors. He has a goal of minimizing cost while ensuring that no two
 * neighboring houses are of the same color.
 *
 * Given an N by K matrix where the nth row and kth column represents the cost
 * to build the nth house with kth color, return the minimum cost which
 * achieves this goal.
 *
 * Design note: if N > 1 and K == 1, there is no valid coloring (every house
 * would be forced to share the one available color with its neighbor), so
 * this implementation throws IllegalArgumentException rather than returning a bogus number.
 */

import java.util.Arrays;
import java.util.Random;

public final class PaintHouse {

    private PaintHouse() {
    }

    /**
     * Row-by-row DP. For each house, the best cost to paint it color c is
     * costs[i][c] plus the best previous-row cost among colors != c. Rather
     * than scanning all K previous colors for every color (O(K^2) per row),
     * we only need the previous row's smallest cost and, for the one color
     * that achieves it, the second-smallest -- both computable in O(K) per
     * row.
     *
     * <p>No houses gives 0. Throws {@link IllegalArgumentException} when N &gt; 1 and K == 1 (no valid
     * coloring) or when there are houses but no colors (the Python original fails the same way on an empty
     * minimum). Totals are accumulated in a long.
     *
     * <p>Time Complexity: O(N * K)
     * <p>Space Complexity: O(K) (rolling previous-row costs)
     */
    public static long paintHouse(int[][] costs) {
        if (costs.length == 0) {
            return 0;
        }

        int n = costs.length;
        int k = costs[0].length;

        if (n > 1 && k == 1) {
            throw new IllegalArgumentException("no valid coloring: N > 1 houses but only 1 color available");
        }
        if (k == 0) {
            throw new IllegalArgumentException("no colors available");
        }

        long[] prev = new long[k];
        for (int c = 0; c < k; c++) {
            prev[c] = costs[0][c];
        }

        for (int i = 1; i < n; i++) {
            int min1Idx = 0;
            for (int j = 1; j < k; j++) {
                if (prev[j] < prev[min1Idx]) {
                    min1Idx = j;
                }
            }
            long min1 = prev[min1Idx];
            long min2 = Long.MAX_VALUE;
            for (int j = 0; j < k; j++) {
                if (j != min1Idx) {
                    min2 = Math.min(min2, prev[j]);
                }
            }

            long[] curr = new long[k];
            for (int color = 0; color < k; color++) {
                long base = color == min1Idx ? min2 : min1;
                curr[color] = costs[i][color] + base;
            }
            prev = curr;
        }

        long best = prev[0];
        for (long v : prev) {
            best = Math.min(best, v);
        }
        return best;
    }

    /** Independent oracle: exhaustive search over every valid coloring. */
    private static long bruteForce(int[][] costs, int house, int lastColor) {
        if (house == costs.length) {
            return 0;
        }
        long best = Long.MAX_VALUE;
        for (int c = 0; c < costs[house].length; c++) {
            if (c != lastColor) {
                best = Math.min(best, costs[house][c] + bruteForce(costs, house + 1, c));
            }
        }
        return best;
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
        int[][][] inputs = {
            {{17, 2, 17}, {16, 16, 5}, {14, 3, 19}},   // 2 + 5 + 3
            {{5}},                                     // single house, single color
            {},                                        // no houses
            {{1, 2}, {2, 1}, {1, 2}},                  // 1 + 1 + 1 (alternate colors)
            {{7, 3}, {2, 6}},                          // 3 + 2
        };
        long[] expected = {10, 5, 0, 3, 5};
        for (int i = 0; i < inputs.length; i++) {
            long result = paintHouse(inputs[i]);
            check(i + 1, result == expected[i], Arrays.deepToString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        // N > 1, K == 1: no valid coloring exists.
        boolean raised = false;
        try {
            paintHouse(new int[][]{{5}, {5}});
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(6, raised, "IllegalArgumentException raised for N>1, K=1");

        // Extra: houses but no colors.
        raised = false;
        try {
            paintHouse(new int[][]{{}, {}});
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(7, raised, "IllegalArgumentException raised for houses with zero colors");

        // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
        Random rng = new Random(17);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int n = 1 + rng.nextInt(6);
            int k = 2 + rng.nextInt(3);
            int[][] costs = new int[n][k];
            for (int[] row : costs) {
                for (int c = 0; c < k; c++) {
                    row[c] = rng.nextInt(20);
                }
            }
            if (paintHouse(costs) != bruteForce(costs, 0, -1)) {
                bad++;
            }
        }
        check(8, bad == 0, "500 seeded random matrices match exhaustive search | Bad: " + bad);

        int[][] huge = new int[4][2];
        for (int[] row : huge) {
            Arrays.fill(row, Integer.MAX_VALUE);
        }
        check(9, paintHouse(huge) == 4L * Integer.MAX_VALUE, "totals beyond the int range are summed as longs");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
