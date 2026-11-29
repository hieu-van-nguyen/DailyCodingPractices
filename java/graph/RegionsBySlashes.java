/*
 * This problem was asked by Uber.
 *
 * You are given a 2-d matrix where each cell consists of either /, \, or an
 * empty space. Write an algorithm that determines into how many regions the
 * slashes divide the space.
 *
 * For example, suppose the input for a three-by-six grid is the following:
 *
 * \    /
 *  \  /
 *   \/
 *
 * Considering the edges of the matrix as boundaries, this divides the grid
 * into three triangles, so you should return 3
 *
 * (Java: the grid is a String[], one string per row.)
 */

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class RegionsBySlashes {

    private RegionsBySlashes() {
    }

    private static final int TOP = 0;
    private static final int RIGHT = 1;
    private static final int BOTTOM = 2;
    private static final int LEFT = 3;

    private static int maxWidth(String[] grid) {
        int cols = 0;
        for (String row : grid) {
            cols = Math.max(cols, row.length());
        }
        return cols;
    }

    private static char charAt(String row, int c) {
        return c < row.length() ? row.charAt(c) : ' ';
    }

    private static int find(int[] parent, int x) {
        int node = x;
        while (parent[node] != node) {
            parent[node] = parent[parent[node]];
            node = parent[node];
        }
        return node;
    }

    private static void union(int[] parent, int a, int b) {
        parent[find(parent, a)] = find(parent, b);
    }

    /**
     * Cut every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and left (3).
     * Inside a cell the characters decide which triangles are connected:
     * <ul>
     * <li>' ' : no wall, all four are one piece;</li>
     * <li>'/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;</li>
     * <li>'\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.</li>
     * </ul>
     * Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
     * and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
     * outer boundary, so nothing outside is counted. The regions are then the connected components of the
     * triangles, counted with union-find.
     *
     * <p>Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
     * the prompt's picture). Any character other than '/', '\' and ' ' throws {@link IllegalArgumentException}.
     * An empty grid has 0 regions.
     *
     * <p>Time Complexity: O(R * C * alpha(R * C))
     * <p>Space Complexity: O(R * C)
     */
    public static int countRegions(String[] grid) {
        int rows = grid.length;
        int cols = maxWidth(grid);
        for (String row : grid) {
            for (int i = 0; i < row.length(); i++) {
                char ch = row.charAt(i);
                if (ch != ' ' && ch != '/' && ch != '\\') {
                    throw new IllegalArgumentException("cells must be '/', '\\' or ' '");
                }
            }
        }
        if (rows == 0 || cols == 0) {
            return 0;
        }

        int[] parent = new int[4 * rows * cols];
        for (int i = 0; i < parent.length; i++) {
            parent[i] = i;
        }

        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                int base = 4 * (r * cols + c);
                char ch = charAt(grid[r], c);
                if (ch == ' ') {
                    union(parent, base + TOP, base + RIGHT);
                    union(parent, base + TOP, base + BOTTOM);
                    union(parent, base + TOP, base + LEFT);
                } else if (ch == '/') {
                    union(parent, base + TOP, base + LEFT);
                    union(parent, base + BOTTOM, base + RIGHT);
                } else {
                    union(parent, base + TOP, base + RIGHT);
                    union(parent, base + BOTTOM, base + LEFT);
                }
                if (r + 1 < rows) {
                    union(parent, base + BOTTOM, 4 * ((r + 1) * cols + c) + TOP);
                }
                if (c + 1 < cols) {
                    union(parent, base + RIGHT, 4 * (r * cols + c + 1) + LEFT);
                }
            }
        }
        int regions = 0;
        for (int x = 0; x < parent.length; x++) {
            if (find(parent, x) == x) {
                regions++;
            }
        }
        return regions;
    }

    /**
     * Independent oracle: draw each cell as a 3 x 3 block of pixels with the slash drawn as three blocked
     * pixels along a diagonal, then count the 4-connected groups of open pixels with an ordinary flood fill.
     */
    public static int countRegionsByFloodFill(String[] grid) {
        int rows = grid.length;
        int cols = maxWidth(grid);
        if (rows == 0 || cols == 0) {
            return 0;
        }
        int height = 3 * rows;
        int width = 3 * cols;
        boolean[][] blocked = new boolean[height][width];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                char ch = charAt(grid[r], c);
                for (int i = 0; i < 3; i++) {
                    if (ch == '/') {
                        blocked[3 * r + i][3 * c + 2 - i] = true;
                    } else if (ch == '\\') {
                        blocked[3 * r + i][3 * c + i] = true;
                    }
                }
            }
        }
        boolean[][] seen = new boolean[height][width];
        int regions = 0;
        int[][] steps = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < height; r++) {
            for (int c = 0; c < width; c++) {
                if (blocked[r][c] || seen[r][c]) {
                    continue;
                }
                regions++;
                seen[r][c] = true;
                Deque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[]{r, c});
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    for (int[] step : steps) {
                        int ny = cell[0] + step[0];
                        int nx = cell[1] + step[1];
                        if (0 <= ny && ny < height && 0 <= nx && nx < width && !blocked[ny][nx] && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            stack.push(new int[]{ny, nx});
                        }
                    }
                }
            }
        }
        return regions;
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
        String[] promptGrid = {"\\    /", " \\  / ", "  \\/  "};
        int result = countRegions(promptGrid);
        check(1, result == 3, "prompt example (a V of slashes) | Expected: 3, Got: " + result);

        String[] trimmed = {"\\    /", " \\  /", "  \\/"};
        check(2, countRegions(trimmed) == 3, "the same picture with trailing blanks stripped is padded back to width 6");

        String[] names = {"empty grid", "one blank cell", "one slash splits its cell", "one backslash splits its cell",
            "all blank 3 x 3", "a diamond of four slashes", "four parallel slashes",
            "an X: four triangles meeting in the middle", "a lone row of slashes"};
        String[][] grids = {{}, {" "}, {"/"}, {"\\"}, {"   ", "   ", "   "}, {"/\\", "\\/"}, {"//", "//"},
            {"\\/", "/\\"}, {"/ /"}};
        int[] expecteds = {0, 1, 2, 2, 1, 5, 4, 4, 3};
        int number = 2;
        for (int i = 0; i < names.length; i++) {
            number++;
            result = countRegions(grids[i]);
            int oracle = countRegionsByFloodFill(grids[i]);
            check(number, result == expecteds[i] && expecteds[i] == oracle, names[i] + " | Expected: " + expecteds[i]
                    + ", Got: " + result + ", flood fill: " + oracle);
        }

        number++;
        int accepted = 0;
        for (String[] bad : new String[][]{{"a"}, {"/ x"}}) {
            try {
                countRegions(bad);
                accepted++;
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, accepted == 0, "other characters raise IllegalArgumentException | Accepted: " + accepted);

        number++;
        Random rng = new Random(119);
        String alphabet = " /\\";
        int bad = 0;
        Set<Integer> seen = new TreeSet<>();
        for (int round = 0; round < 1500; round++) {
            int rows = 1 + rng.nextInt(5);
            int cols = 1 + rng.nextInt(6);
            String[] grid = new String[rows];
            for (int r = 0; r < rows; r++) {
                StringBuilder row = new StringBuilder();
                for (int c = 0; c < cols; c++) {
                    row.append(alphabet.charAt(rng.nextInt(3)));
                }
                grid[r] = row.toString();
            }
            int regions = countRegions(grid);
            seen.add(regions);
            if (regions != countRegionsByFloodFill(grid)) {
                bad++;
            }
        }
        check(number, bad == 0 && seen.size() >= 6,
                "1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: " + seen + ") | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
