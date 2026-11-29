/*
 * This problem was asked by Google.
 *
 * You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
 *
 * Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
 *
 * An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
 *
 * Determine the perimeter of this island.
 *
 * For example, given the following matrix:
 *
 * {{0, 1, 1, 0},
 *  {1, 1, 1, 0},
 *  {0, 1, 1, 0},
 *  {0, 0, 1, 0}}
 *
 * Return 14
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class IslandPerimeter {

    private IslandPerimeter() {
    }

    /**
     * Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
     * each cell). So {@code perimeter = 4 * landCells - 2 * adjacentLandPairs}. Only the right and the lower
     * neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
     * promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
     * since it also borders land).
     *
     * <p>The grid must be a rectangle of 0s and 1s, otherwise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(1)
     */
    public static long islandPerimeter(int[][] grid) {
        validate(grid);
        long land = 0;
        long pairs = 0;
        for (int r = 0; r < grid.length; r++) {
            int[] row = grid[r];
            for (int c = 0; c < row.length; c++) {
                if (row[c] != 0) {
                    land++;
                    if (c + 1 < row.length && row[c + 1] != 0) {
                        pairs++;
                    }
                    if (r + 1 < grid.length && grid[r + 1][c] != 0) {
                        pairs++;
                    }
                }
            }
        }
        return 4 * land - 2 * pairs;
    }

    private static void validate(int[][] grid) {
        if (grid == null) {
            throw new IllegalArgumentException("grid must be a rectangular array of rows");
        }
        for (int[] row : grid) {
            if (row == null || row.length != grid[0].length) {
                throw new IllegalArgumentException("grid must be a rectangular array of rows");
            }
        }
        for (int[] row : grid) {
            for (int cell : row) {
                if (cell != 0 && cell != 1) {
                    throw new IllegalArgumentException("grid cells must be 0 or 1");
                }
            }
        }
    }

    /**
     * Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
     * cells); what remains is the boundary.
     */
    public static long islandPerimeterByEdges(int[][] grid) {
        Set<Long> edges = new HashSet<>();
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[r].length; c++) {
                if (grid[r][c] != 0) {
                    long[] drawn = {edge(0, r, c), edge(0, r + 1, c), edge(1, r, c), edge(1, r, c + 1)};
                    for (long e : drawn) {
                        if (!edges.add(e)) {
                            edges.remove(e);          // symmetric difference: drawn twice cancels out
                        }
                    }
                }
            }
        }
        return edges.size();
    }

    private static long edge(int kind, int r, int c) {
        return ((kind * 1_000_003L + r) * 1_000_003L) + c;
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
        int[][] grid = {{0, 1, 1, 0}, {1, 1, 1, 0}, {0, 1, 1, 0}, {0, 0, 1, 0}};
        long result = islandPerimeter(grid);
        check(1, result == 14, "prompt example | Expected: 14, Got: " + result);

        int[][][] grids = {{{1}}, {{1, 1}}, {{1}, {1}}, {{1, 1}, {1, 1}}, {{0, 1, 0}, {1, 1, 1}, {0, 1, 0}},
            {{1, 1, 1}}, {{1, 0, 1}}, {{0}}, {}, {{1, 1, 1}, {1, 0, 1}, {1, 1, 1}}};
        long[] expecteds = {4, 6, 6, 8, 12, 8, 8, 0, 0, 16};
        int testNumber = 1;
        for (int i = 0; i < grids.length; i++) {
            testNumber++;
            result = islandPerimeter(grids[i]);
            check(testNumber, result == expecteds[i] && expecteds[i] == islandPerimeterByEdges(grids[i]),
                    Arrays.deepToString(grids[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        // Python also feeds booleans, strings and non-lists; in Java the nearest bad inputs are ragged rows,
        // out-of-range cell values, null rows and a null grid.
        List<String> accepted = new ArrayList<>();
        int[][][] badGrids = {{{1, 0}, {1}}, {{2}}, {{-1}}, {{1, 0}, null}, null, {{0, 1}, {1, 0, 1}}};
        String[] badNames = {"ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row"};
        for (int i = 0; i < badGrids.length; i++) {
            try {
                islandPerimeter(badGrids[i]);
                accepted.add(badNames[i]);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(),
                "ragged grids, other cell values and null grids/rows raise IllegalArgumentException | Accepted: " + accepted);

        testNumber++;
        java.util.Random rng = new java.util.Random(192);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int rows = 1 + rng.nextInt(8);
            int cols = 1 + rng.nextInt(8);
            int[][] g = new int[rows][cols];
            for (int[] row : g) {
                for (int c = 0; c < cols; c++) {
                    row[c] = rng.nextInt(2);
                }
            }
            if (islandPerimeter(g) != islandPerimeterByEdges(g)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "1000 seeded random grids equal the edge-cancelling method (also for several "
                + "islands, where it is the total boundary) | Bad: " + bad);

        testNumber++;
        int n = 1000;
        int[][] block = new int[n][n];
        for (int[] row : block) {
            Arrays.fill(row, 1);
        }
        check(testNumber, islandPerimeter(block) == 4L * n,
                "a " + n + " x " + n + " block of land in a single pass: perimeter " + 4 * n);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
