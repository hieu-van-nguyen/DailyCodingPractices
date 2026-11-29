/*
 * This problem was asked by Amazon.
 *
 * Given a N by M matrix of numbers, print out the matrix in a clockwise
 * spiral.
 *
 * For example, given the following matrix:
 *
 * [[1,  2,  3,  4,  5],
 *  [6,  7,  8,  9,  10],
 *  [11, 12, 13, 14, 15],
 *  [16, 17, 18, 19, 20]]
 *
 * You should print out the following:
 *
 * 1
 * 2
 * 3
 * 4
 * 5
 * 10
 * 15
 * 20
 * 19
 * 18
 * 17
 * 16
 * 11
 * 6
 * 7
 * 8
 * 9
 * 14
 * 13
 * 12
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class SpiralMatrixPrint {

    private SpiralMatrixPrint() {
    }

    /**
     * Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
     * left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
     * current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
     * boundaries cross.
     *
     * <p>Returns the values in spiral order as a list (printing them one per line is then trivial). A matrix
     * with no rows or empty rows gives an empty list. All rows are assumed to have the same length as the
     * first row (a shorter row would raise {@link ArrayIndexOutOfBoundsException}).
     *
     * <p>Time Complexity: O(n * m)
     * <p>Space Complexity: O(n * m) for the output list (O(1) extra otherwise)
     */
    public static List<Integer> spiralOrder(int[][] matrix) {
        List<Integer> result = new ArrayList<>();
        if (matrix.length == 0 || matrix[0].length == 0) {
            return result;
        }

        int top = 0;
        int bottom = matrix.length - 1;
        int left = 0;
        int right = matrix[0].length - 1;

        while (top <= bottom && left <= right) {
            for (int c = left; c <= right; c++) {
                result.add(matrix[top][c]);
            }
            top++;

            for (int r = top; r <= bottom; r++) {
                result.add(matrix[r][right]);
            }
            right--;

            if (top <= bottom) {
                for (int c = right; c >= left; c--) {
                    result.add(matrix[bottom][c]);
                }
                bottom--;
            }

            if (left <= right) {
                for (int r = bottom; r >= top; r--) {
                    result.add(matrix[r][left]);
                }
                left++;
            }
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

    public static void main(String[] args) {
        int[][] matrix = {
            {1, 2, 3, 4, 5},
            {6, 7, 8, 9, 10},
            {11, 12, 13, 14, 15},
            {16, 17, 18, 19, 20},
        };
        List<Integer> expected = Arrays.asList(1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12);
        List<Integer> result = spiralOrder(matrix);
        check(1, result.equals(expected), "4x5 matrix | Expected: " + expected + ", Got: " + result);

        int[][] square = {{1, 2}, {3, 4}};
        List<Integer> result2 = spiralOrder(square);
        check(2, result2.equals(Arrays.asList(1, 2, 4, 3)), "2x2 matrix | Expected: [1, 2, 4, 3], Got: " + result2);

        int[][] singleRow = {{1, 2, 3}};
        List<Integer> result3 = spiralOrder(singleRow);
        check(3, result3.equals(Arrays.asList(1, 2, 3)), "Single row | Expected: [1, 2, 3], Got: " + result3);

        int[][] singleCol = {{1}, {2}, {3}};
        List<Integer> result4 = spiralOrder(singleCol);
        check(4, result4.equals(Arrays.asList(1, 2, 3)), "Single column | Expected: [1, 2, 3], Got: " + result4);

        List<Integer> result5 = spiralOrder(new int[0][]);
        check(5, result5.isEmpty(), "Empty matrix | Expected: [], Got: " + result5);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
