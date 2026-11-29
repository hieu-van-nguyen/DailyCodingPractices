/*
 * This problem was asked by Slack.
 *
 * You are given an N by M matrix of 0s and 1s. Starting from the top left
 * corner, how many ways are there to reach the bottom right corner?
 *
 * You can only move right and down. 0 represents an empty space while 1
 * represents a wall you cannot walk through.
 *
 * For example, given the following matrix:
 *
 * [[0, 0, 1],
 *  [0, 0, 1],
 *  [1, 0, 0]]
 *
 * Return two, as there are only two ways to get to the bottom right:
 *
 * - Right, down, down, right
 * - Down, right, down, right
 *
 * The top left corner and bottom right corner will always be 0
 *
 * (See UniquePaths.java for the version with no walls.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class UniquePathsWithObstacles {

    private UniquePathsWithObstacles() {
    }

    /**
     * ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach the cell
     * above and the cell to the left. A single rolling row suffices since each row depends only on the previous
     * one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
     * paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts use
     * {@code Math.addExact}, so a result beyond the long range throws {@link ArithmeticException}.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(cols)
     */
    public static long countPaths(int[][] grid) {
        if (grid.length == 0 || grid[0].length == 0) {
            return 0;
        }

        int cols = grid[0].length;
        long[] ways = new long[cols];
        ways[0] = grid[0][0] == 0 ? 1 : 0;

        for (int[] row : grid) {
            for (int c = 0; c < cols; c++) {
                if (row[c] == 1) {
                    ways[c] = 0;
                } else if (c > 0) {
                    ways[c] = Math.addExact(ways[c], ways[c - 1]);
                }
            }
        }
        return ways[cols - 1];
    }

    /** Independent oracle (not in the Python): the full 2-D table instead of one rolling row. */
    public static long countPathsTable(int[][] grid) {
        if (grid.length == 0 || grid[0].length == 0) {
            return 0;
        }
        int rows = grid.length;
        int cols = grid[0].length;
        long[][] ways = new long[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 1) {
                    continue;
                }
                if (r == 0 && c == 0) {
                    ways[r][c] = 1;
                } else {
                    ways[r][c] = (r > 0 ? ways[r - 1][c] : 0) + (c > 0 ? ways[r][c - 1] : 0);
                }
            }
        }
        return ways[rows - 1][cols - 1];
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
        int[][][] grids = {
            {{0, 0, 1}, {0, 0, 1}, {1, 0, 0}},
            {{0}},
            {{0, 0}, {0, 0}},
            {{0, 1}, {1, 0}},                           // walled off
            {{0, 0, 0}, {0, 1, 0}, {0, 0, 0}},          // wall in the middle
            {{0, 0, 0, 0}},                             // single row
            {{0}, {0}, {0}},                            // single column
            {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}},          // no walls: C(4, 2)
            // Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
            // so (2,2) = (2,1) + (1,2) = 2.
            {{0, 1, 0}, {0, 0, 0}, {1, 0, 0}},
            {},
        };
        long[] expecteds = {2, 1, 2, 0, 2, 1, 1, 6, 2, 0};
        int number = 0;
        for (int i = 0; i < grids.length; i++) {
            number++;
            int[][] snapshot = new int[grids[i].length][];
            for (int r = 0; r < snapshot.length; r++) {
                snapshot[r] = grids[i][r].clone();
            }
            long result = countPaths(grids[i]);
            boolean ok = result == expecteds[i] && Arrays.deepEquals(grids[i], snapshot);
            check(number, ok, "grid=" + Arrays.deepToString(grids[i]) + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        // Extra: random grids against the full-table oracle.
        number++;
        java.util.Random rng = new java.util.Random(808);
        List<String> bad = new ArrayList<>();
        int reachable = 0;
        for (int round = 0; round < 1000; round++) {
            int[][] grid = new int[1 + rng.nextInt(7)][1 + rng.nextInt(7)];
            for (int[] row : grid) {
                for (int c = 0; c < row.length; c++) {
                    row[c] = rng.nextInt(5) == 0 ? 1 : 0;
                }
            }
            grid[0][0] = 0;
            grid[grid.length - 1][grid[0].length - 1] = 0;
            long result = countPaths(grid);
            if (result > 0) {
                reachable++;
            }
            if (result != countPathsTable(grid)) {
                bad.add(Arrays.deepToString(grid));
            }
        }
        check(number, bad.isEmpty() && reachable > 300,
                "1000 seeded random grids match the full-table oracle (" + reachable + " reachable) | Bad: "
                        + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
