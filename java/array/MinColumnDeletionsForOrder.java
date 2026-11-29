/*
 * This problem was asked by Google.
 *
 * You are given an N by M 2D matrix of lowercase letters. Determine the
 * minimum number of columns that can be removed to ensure that each row is
 * ordered from top to bottom lexicographically. That is, the letter at
 * each column is lexicographically later as you go down each row. It does
 * not matter whether each row itself is ordered lexicographically.
 *
 * For example, given the following table:
 *
 * cba
 * daf
 * ghi
 *
 * This is not ordered because of the a in the center. We can remove the
 * second column to make it ordered:
 *
 * ca
 * df
 * gi
 *
 * So your function should return 1, since we only needed to remove 1
 * column.
 *
 * As another example, given the following table:
 *
 * abcdef
 *
 * Your function should return 0, since the rows are already ordered
 * (there's only one row).
 *
 * As another example, given the following table:
 *
 * zyx
 * wvu
 * tsr
 *
 * Your function should return 3, since we would need to remove all the
 * columns to order it.
 */

import java.util.Arrays;

public final class MinColumnDeletionsForOrder {

    private MinColumnDeletionsForOrder() {
    }

    /**
     * Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
     * rows is non-decreasing ({@code rows[r].charAt(col) <= rows[r + 1].charAt(col)}). Any column that violates
     * this at even one row boundary must be removed. (This is a per-column check, not a whole-row lexicographic
     * comparison -- the given examples' first two rows can already compare as sorted strings while an individual
     * column still goes backwards.)
     *
     * <p>The matrix is given as an array of equal-length strings (one per row). Zero or one row needs no deletions.
     * Rows shorter than the first row cause a {@link StringIndexOutOfBoundsException}, as the Python version raises
     * an IndexError.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(1)
     */
    public static int minColumnDeletions(String[] rows) {
        if (rows.length <= 1) {
            return 0;
        }

        int numCols = rows[0].length();
        int removals = 0;

        for (int col = 0; col < numCols; col++) {
            for (int r = 0; r < rows.length - 1; r++) {
                if (rows[r].charAt(col) > rows[r + 1].charAt(col)) {
                    removals++;
                    break;
                }
            }
        }

        return removals;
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
        String[][] inputs = {
                {"cba", "daf", "ghi"},
                {"abcdef"},
                {"zyx", "wvu", "tsr"},
                {"ab", "cd", "ef"},   // already fully ordered
                {},
        };
        int[] expected = {1, 0, 3, 0, 0};

        for (int i = 0; i < inputs.length; i++) {
            int result = minColumnDeletions(inputs[i]);
            check(i + 1, result == expected[i],
                    "rows=" + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
