/*
 * This problem was asked by Google.
 *
 * A knight's tour is a sequence of moves by a knight on a chessboard such
 * that all squares are visited once.
 *
 * Given N, write a function to return the number of knight's tours on an N
 * by N chessboard.
 */

public final class KnightsTourCount {

    private KnightsTourCount() {
    }

    private static final int[][] KNIGHT_MOVES = {
        {2, 1}, {2, -1}, {-2, 1}, {-2, -1},
        {1, 2}, {1, -2}, {-1, 2}, {-1, -2},
    };

    /**
     * Backtracking: from every possible starting square, do a DFS trying each of the 8 knight moves, marking
     * squares visited, and counting a complete tour whenever all n*n squares have been visited exactly once. A
     * single square (n=1) is defined as having exactly one trivial tour (the starting square itself, with zero
     * moves needed). Boards with n &lt;= 0 have no squares and no tours (0).
     *
     * <p>This is exponential in n*n and only tractable for small boards -- the original tests are kept to n &lt;= 4,
     * where the true answer is a fast-to-compute 0 (classical result: no open knight's tour exists on boards
     * smaller than 5x5, other than the trivial 1x1 case).
     *
     * <p>Time Complexity: O(8^(n*n)) worst case (heavily pruned by the visited-square and on-board checks in
     * practice)
     * <p>Space Complexity: O(n^2) for the visited grid and recursion depth
     */
    public static long countKnightsTours(int n) {
        if (n == 1) {
            return 1;
        }
        if (n <= 0) {
            return 0;
        }
        boolean[][] visited = new boolean[n][n];
        long tours = 0;
        for (int startR = 0; startR < n; startR++) {
            for (int startC = 0; startC < n; startC++) {
                visited[startR][startC] = true;
                tours += dfs(n, visited, startR, startC, 1);
                visited[startR][startC] = false;
            }
        }
        return tours;
    }

    private static long dfs(int n, boolean[][] visited, int r, int c, int visitedCount) {
        if (visitedCount == n * n) {
            return 1;
        }
        long tours = 0;
        for (int[] move : KNIGHT_MOVES) {
            int nr = r + move[0];
            int nc = c + move[1];
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc]) {
                visited[nr][nc] = true;
                tours += dfs(n, visited, nr, nc, visitedCount + 1);
                visited[nr][nc] = false;
            }
        }
        return tours;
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
        int[][] testCases = {
            {1, 1},   // single square: one trivial tour by convention
            {2, 0},   // knight can't move at all on a 2x2 board
            {3, 0},   // no open knight's tour exists on 3x3
            {4, 0},   // no open knight's tour exists on 4x4
            {5, 1728},   // extra (not in the Python suite): the first board that has tours, 1728 directed open tours
        };

        int number = 0;
        for (int[] testCase : testCases) {
            number++;
            long result = countKnightsTours(testCase[0]);
            check(number, result == testCase[1], "countKnightsTours(" + testCase[0] + ") | Expected: " + testCase[1]
                    + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
