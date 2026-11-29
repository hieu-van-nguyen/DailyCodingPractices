/*
 * This problem was asked by Amazon.
 *
 * Given a matrix of 1s and 0s, return the number of "islands" in the
 * matrix. A 1 represents land and 0 represents water, so an island is a
 * group of 1s that are neighboring whose perimeter is surrounded by water.
 *
 * For example, this matrix has 4 islands.
 *
 * 1 0 0 0 0
 * 0 0 1 1 0
 * 0 1 1 0 0
 * 0 0 0 0 0
 * 1 1 0 0 1
 * 1 1 0 0 1
 */

import java.util.ArrayDeque;
import java.util.Arrays;

public final class CountIslands {

    private CountIslands() {
    }

    /**
     * Flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with an explicit
     * stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
     * neighbors, marking all of them visited as one island, then bump the island count. Visited state is
     * tracked in a separate array rather than mutating the input grid, since the caller's matrix shouldn't be
     * silently destroyed as a side effect (and a second call on the same fixture must still return the correct
     * count). Only cells equal to 1 are land. A null or empty grid has no islands.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(rows * cols), for the visited array
     */
    public static int countIslands(int[][] grid) {
        if (grid == null || grid.length == 0 || grid[0].length == 0) {
            return 0;
        }

        int rows = grid.length;
        int cols = grid[0].length;
        boolean[][] visited = new boolean[rows][cols];
        int[][] directions = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        int islands = 0;

        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 1 && !visited[r][c]) {
                    ArrayDeque<int[]> stack = new ArrayDeque<>();
                    stack.push(new int[]{r, c});
                    visited[r][c] = true;
                    while (!stack.isEmpty()) {
                        int[] cell = stack.pop();
                        for (int[] d : directions) {
                            int nr = cell[0] + d[0];
                            int nc = cell[1] + d[1];
                            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1 && !visited[nr][nc]) {
                                visited[nr][nc] = true;
                                stack.push(new int[]{nr, nc});
                            }
                        }
                    }
                    islands++;
                }
            }
        }
        return islands;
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
        int[][] grid = {
            {1, 0, 0, 0, 0},
            {0, 0, 1, 1, 0},
            {0, 1, 1, 0, 0},
            {0, 0, 0, 0, 0},
            {1, 1, 0, 0, 1},
            {1, 1, 0, 0, 1},
        };

        int result1 = countIslands(grid);
        check(1, result1 == 4, "Prompt example | Expected: 4, Got: " + result1);

        int result1Again = countIslands(grid);
        check(2, result1Again == 4, "Re-run on same grid object | Expected: 4, Got: " + result1Again);

        check(3, countIslands(new int[0][]) == 0, "Empty grid | Expected: 0");
        check(4, countIslands(new int[][]{{0, 0}, {0, 0}}) == 0, "All water | Expected: 0");
        check(5, countIslands(new int[][]{{1, 1}, {1, 1}}) == 1, "All land (one island) | Expected: 1");

        // Extra Java-side checks.
        check(6, countIslands(null) == 0 && countIslands(new int[][]{{}}) == 0, "null grid and a grid of empty rows | Expected: 0");
        check(7, countIslands(new int[][]{{1, 0}, {0, 1}}) == 2, "diagonal neighbours are separate islands | Expected: 2");
        int[][] copy = new int[grid.length][];
        for (int i = 0; i < grid.length; i++) {
            copy[i] = grid[i].clone();
        }
        check(8, Arrays.deepEquals(copy, grid), "the input grid is not modified by the search");
        int[][] snake = new int[1001][1001];
        for (int[] row : snake) {
            Arrays.fill(row, 1);
        }
        check(9, countIslands(snake) == 1, "a 1001 x 1001 block of land is one island (no recursion depth problems)");
        int[][] checker = new int[200][200];
        for (int r = 0; r < 200; r++) {
            for (int c = 0; c < 200; c++) {
                checker[r][c] = (r + c) % 2 == 0 ? 1 : 0;
            }
        }
        check(10, countIslands(checker) == 20000, "a 200 x 200 checkerboard has 20000 one-cell islands");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
