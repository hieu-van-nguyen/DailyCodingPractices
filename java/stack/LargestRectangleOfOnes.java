/*
 * This question was asked by Google.
 *
 * Given an N by M matrix consisting only of 1's and 0's, find the largest
 * rectangle containing only 1's and return its area.
 *
 * For example, given the following matrix:
 *
 * [[1, 0, 0, 0],
 *  [1, 0, 1, 1],
 *  [1, 0, 1, 1],
 *  [0, 1, 0, 0]]
 *
 * Return 4
 */

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;

public final class LargestRectangleOfOnes {

    private LargestRectangleOfOnes() {
    }

    /**
     * Monotonic stack of (start index, height) with increasing heights. When a shorter bar arrives, every taller
     * bar on the stack ends here: pop it and measure the rectangle of its height spanning from its start to the
     * current position, then let the shorter bar inherit the popped bar's start (it extends that far left). A
     * sentinel 0 at the end flushes the stack. The input array is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int largestRectangleInHistogram(int[] heights) {
        int best = 0;
        Deque<int[]> stack = new ArrayDeque<>();
        for (int i = 0; i <= heights.length; i++) {
            int height = i == heights.length ? 0 : heights[i];
            int start = i;
            while (!stack.isEmpty() && stack.peek()[1] >= height) {
                int[] popped = stack.pop();
                start = popped[0];
                best = Math.max(best, popped[1] * (i - start));
            }
            stack.push(new int[]{start, height});
        }
        return best;
    }

    /**
     * Treat each row as the floor of a histogram: heights[c] is the number of consecutive 1s ending at the current
     * row in column c. The largest all-1s rectangle has its bottom edge on some row, so the answer is the best
     * histogram rectangle over all rows. An empty matrix (or one with empty rows) gives 0.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(cols)
     */
    public static int largestRectangle(int[][] matrix) {
        if (matrix.length == 0 || matrix[0].length == 0) {
            return 0;
        }
        int[] heights = new int[matrix[0].length];
        int best = 0;
        for (int[] row : matrix) {
            for (int c = 0; c < row.length; c++) {
                heights[c] = row[c] == 1 ? heights[c] + 1 : 0;
            }
            best = Math.max(best, largestRectangleInHistogram(heights));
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
        int[][][] matrices = {
            {{1, 0, 0, 0},
             {1, 0, 1, 1},
             {1, 0, 1, 1},
             {0, 1, 0, 0}},                       // the 2x2 block beats the 3x1 column
            {{1, 1, 1, 1, 1}},                    // one wide row
            {{1}, {1}, {1}, {1}, {1}, {1}},       // tall thin rectangle
            {{0, 0}, {0, 0}},
            {{1, 1}, {1, 1}},
            {},
            {{1, 0, 1, 0, 0},
             {1, 0, 1, 1, 1},
             {1, 1, 1, 1, 1},
             {1, 0, 0, 1, 0}},                    // the classic: 2x3 block
            {{1, 1, 0}, {1, 1, 1}, {0, 1, 1}},
        };
        int[] expecteds = {4, 5, 6, 0, 4, 0, 6, 4};

        int number = 0;
        for (int t = 0; t < matrices.length; t++) {
            number++;
            int[][] matrix = matrices[t];
            int[][] snapshot = new int[matrix.length][];
            for (int r = 0; r < matrix.length; r++) {
                snapshot[r] = matrix[r].clone();
            }
            int result = largestRectangle(matrix);
            boolean ok = result == expecteds[t] && Arrays.deepEquals(matrix, snapshot);
            check(number, ok, "matrix=" + Arrays.deepToString(matrix) + " | Expected: " + expecteds[t] + ", Got: " + result);
        }

        number++;
        int histogram = largestRectangleInHistogram(new int[]{2, 1, 5, 6, 2, 3});
        check(number, histogram == 10, "histogram [2,1,5,6,2,3] | Expected: 10, Got: " + histogram);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
