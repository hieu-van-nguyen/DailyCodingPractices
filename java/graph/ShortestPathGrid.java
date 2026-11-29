/*
 * This problem was asked by Google.
 *
 * You are given an M by N matrix consisting of booleans that represents a
 * board. Each True boolean represents a wall. Each False boolean represents
 * a tile you can walk on.
 *
 * Given this matrix, a start coordinate, and an end coordinate, return the
 * minimum number of steps required to reach the end coordinate from the
 * start. If there is no possible path, then return null. You can move up,
 * left, down, and right. You cannot move through walls. You cannot wrap
 * around the edges of the board.
 *
 * For example, given the following board:
 *
 * [[f, f, f, f],
 *  [t, t, f, t],
 *  [f, f, f, f],
 *  [f, f, f, f]]
 *
 * and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
 * number of steps required to reach the end is 7, since we would need to go
 * through (1, 2) because there is a wall everywhere else on the second row.
 *
 * (Java: the board is a boolean[][] where true is a wall; coordinates are int[]{row, col}.)
 */

import java.util.ArrayDeque;
import java.util.Deque;

public final class ShortestPathGrid {

    private ShortestPathGrid() {
    }

    private static final int[][] MOVES = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};

    /**
     * Plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile) has weight 1, so
     * the first time BFS reaches {@code end} it has done so in the fewest possible steps.
     *
     * <p>Coordinates are {row, col}, matching the board's own indexing. Returns null when there is no path, the
     * board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not a
     * pair throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(M * N)
     * <p>Space Complexity: O(M * N)
     */
    public static Integer shortestPath(boolean[][] board, int[] start, int[] end) {
        if (start.length != 2 || end.length != 2) {
            throw new IllegalArgumentException("coordinates must be {row, col}");
        }
        if (board.length == 0 || board[0].length == 0) {
            return null;
        }

        int rows = board.length;
        int cols = board[0].length;
        int sr = start[0];
        int sc = start[1];
        int er = end[0];
        int ec = end[1];

        if (!inBounds(rows, cols, sr, sc) || !inBounds(rows, cols, er, ec)) {
            return null;
        }
        if (board[sr][sc] || board[er][ec]) {
            return null;
        }
        if (sr == er && sc == ec) {
            return 0;
        }

        boolean[][] visited = new boolean[rows][cols];
        visited[sr][sc] = true;
        Deque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[]{sr, sc, 0});

        while (!queue.isEmpty()) {
            int[] current = queue.poll();
            for (int[] move : MOVES) {
                int nr = current[0] + move[0];
                int nc = current[1] + move[1];
                if (inBounds(rows, cols, nr, nc) && !visited[nr][nc] && !board[nr][nc]) {
                    if (nr == er && nc == ec) {
                        return current[2] + 1;
                    }
                    visited[nr][nc] = true;
                    queue.add(new int[]{nr, nc, current[2] + 1});
                }
            }
        }
        return null;
    }

    private static boolean inBounds(int rows, int cols, int r, int c) {
        return 0 <= r && r < rows && 0 <= c && c < cols;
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
        boolean f = false;
        boolean t = true;

        boolean[][] board = {
            {f, f, f, f},
            {t, t, f, t},
            {f, f, f, f},
            {f, f, f, f},
        };

        boolean[][][] boards = {board, board, {{f}}, {{f, t}, {t, f}}, board};
        int[][] starts = {{3, 0}, {0, 0}, {0, 0}, {0, 0}, {3, 0}};
        int[][] ends = {{0, 0}, {0, 0}, {0, 0}, {1, 1}, {0, 3}};
        Integer[] expecteds = {7, 0, 0, null, 6};
        String[] notes = {"", "  start == end", "  single tile", "  fully blocked, no path exists",
            "  detour around the row-1 wall, then along row 0"};

        int number = 0;
        for (int i = 0; i < boards.length; i++) {
            number++;
            Integer result = shortestPath(boards[i], starts[i], ends[i]);
            boolean ok = result == null ? expecteds[i] == null : result.equals(expecteds[i]);
            check(number, ok, "start=" + java.util.Arrays.toString(starts[i]) + ", end="
                    + java.util.Arrays.toString(ends[i]) + " | Expected: " + expecteds[i] + ", Got: " + result
                    + notes[i]);
        }

        // Extras for the validation paths the Python code also has.
        number++;
        check(number, shortestPath(new boolean[][]{}, new int[]{0, 0}, new int[]{0, 0}) == null
                        && shortestPath(board, new int[]{-1, 0}, new int[]{0, 0}) == null
                        && shortestPath(board, new int[]{0, 0}, new int[]{4, 0}) == null
                        && shortestPath(board, new int[]{1, 0}, new int[]{0, 0}) == null
                        && shortestPath(board, new int[]{0, 0}, new int[]{1, 1}) == null,
                "empty board, out-of-bounds coordinates and wall start/end all give null");

        number++;
        boolean[][] open = new boolean[500][500];
        Integer far = shortestPath(open, new int[]{0, 0}, new int[]{499, 499});
        check(number, far != null && far == 998, "a 500 x 500 open board needs 998 steps corner to corner | Got: " + far);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
