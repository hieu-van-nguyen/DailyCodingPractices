/*
 * This problem was asked by Microsoft.
 *
 * Given a 2D matrix of characters and a target word, write a function that
 * returns whether the word can be found in the matrix by going
 * left-to-right, or up-to-down.
 *
 * For example, given the following matrix:
 *
 * [['F', 'A', 'C', 'I'],
 *  ['O', 'B', 'Q', 'P'],
 *  ['A', 'N', 'O', 'B'],
 *  ['M', 'A', 'S', 'S']]
 *
 * and the target word 'FOAM', you should return true, since it's the
 * leftmost column. Similarly, given the target word 'MASS', you should
 * return true, since it's the last row.
 */

public final class WordSearchStraightLines {

    private WordSearchStraightLines() {
    }

    /**
     * Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
     * reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
     * question becomes a plain substring check against each one.
     *
     * <p>Returns {@code false} for a matrix with no rows or empty rows. All rows are assumed to have the same
     * length as the first row (a shorter row would raise {@link ArrayIndexOutOfBoundsException}).
     *
     * <p>Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
     * string length
     * <p>Space Complexity: O(rows * cols), for the row/column strings
     */
    public static boolean wordSearch(char[][] matrix, String word) {
        if (matrix.length == 0 || matrix[0].length == 0) {
            return false;
        }

        int rows = matrix.length;
        int cols = matrix[0].length;

        for (char[] row : matrix) {
            if (new String(row).contains(word)) {
                return true;
            }
        }

        for (int c = 0; c < cols; c++) {
            StringBuilder column = new StringBuilder(rows);
            for (int r = 0; r < rows; r++) {
                column.append(matrix[r][c]);
            }
            if (column.toString().contains(word)) {
                return true;
            }
        }

        return false;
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
        char[][] matrix = {
            {'F', 'A', 'C', 'I'},
            {'O', 'B', 'Q', 'P'},
            {'A', 'N', 'O', 'B'},
            {'M', 'A', 'S', 'S'},
        };

        String[] words = {
            "FOAM",    // leftmost column, top-to-bottom
            "MASS",    // last row, left-to-right
            "ACIP",    // not a contiguous straight run
            "MAOF",    // 'FOAM' spelled backwards -- must NOT match (no reverse)
            "BQ",      // contiguous substring within row 1
            "XYZ",     // not present at all
        };
        boolean[] expecteds = {true, true, false, false, true, false};

        for (int i = 0; i < words.length; i++) {
            boolean result = wordSearch(matrix, words[i]);
            check(i + 1, result == expecteds[i], "word='" + words[i] + "' | Expected: " + expecteds[i] + ", Got: "
                    + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
