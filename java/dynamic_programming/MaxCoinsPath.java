/*
 * This question was asked by Zillow.
 *
 * You are given a 2-d matrix where each cell represents number of coins in
 * that cell. Assuming we start at matrix[0][0], and can only move right or
 * down, find the maximum number of coins you can collect by the bottom
 * right corner.
 *
 * For example, in this matrix
 *
 * 0 3 1 1
 * 2 0 0 4
 * 1 5 3 1
 *
 * The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.
 */

import java.util.Arrays;

public final class MaxCoinsPath {

    private MaxCoinsPath() {
    }

    /**
     * The best total for reaching a cell is that cell's coins plus the better of the totals for the cell above and
     * the cell to the left (the only two cells you can arrive from). A single rolling row is enough because each
     * row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
     * row is empty) gives 0. Totals are accumulated in a long.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(cols)
     */
    public static long maxCoins(int[][] matrix) {
        if (matrix.length == 0 || matrix[0].length == 0) {
            return 0;
        }
        int cols = matrix[0].length;
        long[] best = new long[cols];
        for (int r = 0; r < matrix.length; r++) {
            int[] row = matrix[r];
            for (int c = 0; c < cols; c++) {
                if (r == 0 && c == 0) {
                    best[c] = row[c];
                } else if (r == 0) {
                    best[c] = best[c - 1] + row[c];
                } else if (c == 0) {
                    best[c] = best[c] + row[c];
                } else {
                    best[c] = Math.max(best[c], best[c - 1]) + row[c];
                }
            }
        }
        return best[cols - 1];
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
        int[][][] matrices = {
            {{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}},
            {{5}},
            {{1, 2, 3}},              // single row
            {{1}, {2}, {3}},          // single column
            {},
            {{0, 0}, {0, 0}},
            {{1, 2}, {5, 1}},         // down-then-right beats right-then-down
        };
        long[] expecteds = {12, 5, 6, 6, 0, 0, 7};

        int testNumber = 0;
        for (int i = 0; i < matrices.length; i++) {
            testNumber++;
            long result = maxCoins(matrices[i]);
            check(testNumber, result == expecteds[i], "matrix=" + Arrays.deepToString(matrices[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        int[][] matrix = {{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}};
        int[][] snapshot = new int[matrix.length][];
        for (int i = 0; i < matrix.length; i++) {
            snapshot[i] = matrix[i].clone();
        }
        maxCoins(matrix);
        check(testNumber, Arrays.deepEquals(matrix, snapshot), "input matrix is not modified");

        testNumber++;
        int[][] huge = {{Integer.MAX_VALUE, Integer.MAX_VALUE}, {Integer.MAX_VALUE, Integer.MAX_VALUE}};
        check(testNumber, maxCoins(huge) == 3L * Integer.MAX_VALUE,
                "totals beyond the int range are accumulated in a long | Got: " + maxCoins(huge));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
