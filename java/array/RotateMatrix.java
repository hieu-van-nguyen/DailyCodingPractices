/*
 * This problem was asked by Facebook.
 *
 * Given an N by N matrix, rotate it by 90 degrees clockwise.
 *
 * For example, given the following matrix:
 *
 * [[1, 2, 3],
 *  [4, 5, 6],
 *  [7, 8, 9]]
 *
 * you should return:
 *
 * [[7, 4, 1],
 *  [8, 5, 2],
 *  [9, 6, 3]]
 *
 * Follow-up: What if you couldn't use any extra space?
 */

import java.util.Arrays;

public final class RotateMatrix {

    private RotateMatrix() {
    }

    /**
     * With extra space: reading the original column by column from the bottom row up gives each new row
     * (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
     * (the result is cols x rows); an empty matrix gives an empty matrix.
     *
     * <p>Throws {@link IllegalArgumentException} if the rows have different lengths.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n^2)
     */
    public static int[][] rotateClockwise(int[][] matrix) {
        int rows = matrix.length;
        if (rows == 0) {
            return new int[0][];
        }
        int cols = matrix[0].length;
        for (int[] row : matrix) {
            if (row.length != cols) {
                throw new IllegalArgumentException("all rows must have the same length");
            }
        }
        int[][] result = new int[cols][rows];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                result[c][r] = matrix[rows - 1 - r][c];
            }
        }
        return result;
    }

    /**
     * Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
     * of a ring, move four cells around the ring in a cycle (top &lt;- left &lt;- bottom &lt;- right &lt;- top),
     * using a single temporary variable. Each ring layer is handled independently, working from the outside in.
     *
     * <p>Mutates {@code matrix} and returns it. Throws {@link IllegalArgumentException} if the matrix is not
     * square.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(1)
     */
    public static int[][] rotateClockwiseInPlace(int[][] matrix) {
        int n = matrix.length;
        for (int[] row : matrix) {
            if (row.length != n) {
                throw new IllegalArgumentException("matrix must be square");
            }
        }
        for (int layer = 0; layer < n / 2; layer++) {
            int first = layer;
            int last = n - 1 - layer;
            for (int i = first; i < last; i++) {
                int offset = i - first;
                int top = matrix[first][i];
                matrix[first][i] = matrix[last - offset][first];             // left   -> top
                matrix[last - offset][first] = matrix[last][last - offset];  // bottom -> left
                matrix[last][last - offset] = matrix[i][last];               // right  -> bottom
                matrix[i][last] = top;                                       // top    -> right
            }
        }
        return matrix;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int[][] copyOf(int[][] matrix) {
        int[][] copy = new int[matrix.length][];
        for (int i = 0; i < matrix.length; i++) {
            copy[i] = matrix[i].clone();
        }
        return copy;
    }

    public static void main(String[] args) {
        int[][][] matrices = {
            {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}},
            {{1}},
            {{1, 2}, {3, 4}},
            {},
            {{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}, {13, 14, 15, 16}},
            {{1, 2, 3, 4, 5}, {6, 7, 8, 9, 10}, {11, 12, 13, 14, 15}, {16, 17, 18, 19, 20}, {21, 22, 23, 24, 25}},
        };
        int[][][] expecteds = {
            {{7, 4, 1}, {8, 5, 2}, {9, 6, 3}},
            {{1}},
            {{3, 1}, {4, 2}},
            {},
            {{13, 9, 5, 1}, {14, 10, 6, 2}, {15, 11, 7, 3}, {16, 12, 8, 4}},
            {{21, 16, 11, 6, 1}, {22, 17, 12, 7, 2}, {23, 18, 13, 8, 3}, {24, 19, 14, 9, 4}, {25, 20, 15, 10, 5}},
        };

        int number = 0;
        for (int i = 0; i < matrices.length; i++) {
            number++;
            int[][] matrix = matrices[i];
            int[][] snapshot = copyOf(matrix);
            int[][] result = rotateClockwise(matrix);
            boolean ok = Arrays.deepEquals(result, expecteds[i]) && Arrays.deepEquals(matrix, snapshot);
            check(number, ok, "copy version, n=" + matrix.length + " | Expected: " + Arrays.deepToString(expecteds[i])
                    + ", Got: " + Arrays.deepToString(result));
        }

        for (int i = 0; i < matrices.length; i++) {
            number++;
            int[][] target = copyOf(matrices[i]);
            int[][] result = rotateClockwiseInPlace(target);
            boolean ok = Arrays.deepEquals(result, expecteds[i]) && result == target;
            check(number, ok, "in-place version, n=" + matrices[i].length + " (same object returned) | Expected: "
                    + Arrays.deepToString(expecteds[i]) + ", Got: " + Arrays.deepToString(result));
        }

        // Four quarter-turns must give back the original.
        number++;
        int[][] original = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
        int[][] turned = copyOf(original);
        for (int i = 0; i < 4; i++) {
            rotateClockwiseInPlace(turned);
        }
        check(number, Arrays.deepEquals(turned, original),
                "four in-place rotations restore the matrix | Got: " + Arrays.deepToString(turned));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
