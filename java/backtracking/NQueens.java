/*
 * This problem was asked by Microsoft.
 *
 * You have an N by N board. Write a function that, given N, returns the
 * number of possible arrangements of the board where N queens can be placed
 * on the board without threatening each other, i.e. no two queens share the
 * same row, column, or diagonal.
 */

public final class NQueens {

    private NQueens() {
    }

    /**
     * Backtracking, placing one queen per row. Since no two queens can share a row by construction, only columns
     * and the two diagonal directions need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
     * and anti-diagonal (row + col), so a boolean flag array for each gives O(1) conflict checks.
     * Returns 0 when {@code n <= 0}.
     *
     * <p>Time Complexity: O(n!) worst case (bounded further by pruning)
     * <p>Space Complexity: O(n) for the tracking arrays and recursion stack
     */
    public static long countNQueens(int n) {
        if (n <= 0) {
            return 0;
        }
        boolean[] columns = new boolean[n];
        boolean[] diagonals = new boolean[2 * n - 1];
        boolean[] antiDiagonals = new boolean[2 * n - 1];
        return backtrack(0, n, columns, diagonals, antiDiagonals);
    }

    private static long backtrack(int row, int n, boolean[] columns, boolean[] diagonals, boolean[] antiDiagonals) {
        if (row == n) {
            return 1;
        }
        long count = 0;
        for (int col = 0; col < n; col++) {
            int diag = row - col + n - 1; // shifted so the index is non-negative
            int antiDiag = row + col;
            if (columns[col] || diagonals[diag] || antiDiagonals[antiDiag]) {
                continue;
            }
            columns[col] = true;
            diagonals[diag] = true;
            antiDiagonals[antiDiag] = true;

            count += backtrack(row + 1, n, columns, diagonals, antiDiagonals);

            columns[col] = false;
            diagonals[diag] = false;
            antiDiagonals[antiDiag] = false;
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
        int[][] cases = {{1, 1}, {2, 0}, {3, 0}, {4, 2}, {5, 10}, {8, 92}};
        for (int i = 0; i < cases.length; i++) {
            int n = cases[i][0];
            long expected = cases[i][1];
            long result = countNQueens(n);
            check(i + 1, result == expected, "n=" + n + " | Expected: " + expected + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
