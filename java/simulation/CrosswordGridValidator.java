/*
 * This problem was asked by Palantir.
 *
 * A typical American-style crossword puzzle grid is an N x N matrix with
 * black and white squares, which obeys the following rules:
 *
 * Every white square must be part of an "across" word and a "down" word.
 * No word can be fewer than three letters long.
 * Every white square must be reachable from every other white square.
 * The grid is rotationally symmetric (for example, the colors of the top left
 * and bottom right squares must match).
 * Write a program to determine whether a given matrix qualifies as a
 * crossword grid.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class CrosswordGridValidator {

    private CrosswordGridValidator() {
    }

    public static final char BLACK = '#';

    // --- adapters: BLACK ('#') is a black square and anything else is a white one ---

    private static boolean[][] whiteFrom(int n, int[] rowLengths, java.util.function.BiPredicate<Integer, Integer> isBlack) {
        for (int length : rowLengths) {
            if (length != n) {
                throw new IllegalArgumentException("the grid must be square");
            }
        }
        boolean[][] white = new boolean[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                white[r][c] = !isBlack.test(r, c);
            }
        }
        return white;
    }

    private static boolean[][] toWhite(String[] grid) {
        int[] lengths = new int[grid.length];
        for (int i = 0; i < grid.length; i++) {
            lengths[i] = grid[i].length();
        }
        return whiteFrom(grid.length, lengths, (r, c) -> grid[r].charAt(c) == BLACK);
    }

    private static boolean[][] toWhite(char[][] grid) {
        int[] lengths = new int[grid.length];
        for (int i = 0; i < grid.length; i++) {
            lengths[i] = grid[i].length;
        }
        return whiteFrom(grid.length, lengths, (r, c) -> grid[r][c] == BLACK);
    }

    private static boolean[][] toWhite(Object[][] grid) {
        int[] lengths = new int[grid.length];
        for (int i = 0; i < grid.length; i++) {
            lengths[i] = grid[i].length;
        }
        return whiteFrom(grid.length, lengths, (r, c) -> {
            Object cell = grid[r][c];
            return "#".equals(cell) || Character.valueOf(BLACK).equals(cell);
        });
    }

    public static boolean isValidCrossword(String[] grid) {
        return isValidCrossword(toWhite(grid));
    }

    public static boolean isValidCrossword(char[][] grid) {
        return isValidCrossword(toWhite(grid));
    }

    /** Cells of any type: only the string "#" or the character '#' is black, so letters or numbers are white. */
    public static boolean isValidCrossword(Object[][] grid) {
        return isValidCrossword(toWhite(grid));
    }

    /**
     * The grid is N strings of N cells; BLACK ('#') is a black square and anything else is a white one. The four
     * rules become:
     * <ol>
     * <li>Across and down words: a white square's across word is the run of white squares around it in its row, its
     * down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
     * square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
     * white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first two
     * rules together.</li>
     * <li>Connectivity: a flood fill from any white square must reach all the white squares (moving up, down,
     * left, right).</li>
     * <li>Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.</li>
     * </ol>
     * A grid that is not square throws {@link IllegalArgumentException}. An empty grid has no squares to violate
     * any rule and is valid; an all-black grid has no white squares and is valid too (there is nothing to connect
     * or fill).
     *
     * <p>Time Complexity: O(N^2)
     * <p>Space Complexity: O(N^2)
     */
    private static boolean isValidCrossword(boolean[][] white) {
        int n = white.length;

        for (int r = 0; r < n; r++) {                                       // rule 4: 180 degree symmetry
            for (int c = 0; c < n; c++) {
                if (white[r][c] != white[n - 1 - r][n - 1 - c]) {
                    return false;
                }
            }
        }

        int[][] across = new int[n][n];                                     // length of the run each cell belongs to
        int[][] down = new int[n][n];
        for (int r = 0; r < n; r++) {
            int c = 0;
            while (c < n) {
                if (!white[r][c]) {
                    c++;
                    continue;
                }
                int end = c;
                while (end < n && white[r][end]) {
                    end++;
                }
                for (int k = c; k < end; k++) {
                    across[r][k] = end - c;
                }
                c = end;
            }
        }
        for (int c = 0; c < n; c++) {
            int r = 0;
            while (r < n) {
                if (!white[r][c]) {
                    r++;
                    continue;
                }
                int end = r;
                while (end < n && white[end][c]) {
                    end++;
                }
                for (int k = r; k < end; k++) {
                    down[k][c] = end - r;
                }
                r = end;
            }
        }
        int whiteCount = 0;
        int first = -1;
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (white[r][c]) {
                    if (across[r][c] < 3 || down[r][c] < 3) {               // rules 1 and 2
                        return false;
                    }
                    if (first < 0) {
                        first = r * n + c;
                    }
                    whiteCount++;
                }
            }
        }

        if (whiteCount > 0) {                                               // rule 3: connected
            boolean[][] seen = new boolean[n][n];
            Deque<int[]> queue = new ArrayDeque<>();
            seen[first / n][first % n] = true;
            queue.add(new int[]{first / n, first % n});
            int reached = 1;
            int[][] steps = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
            while (!queue.isEmpty()) {
                int[] cell = queue.poll();
                for (int[] step : steps) {
                    int nr = cell[0] + step[0];
                    int nc = cell[1] + step[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n && white[nr][nc] && !seen[nr][nc]) {
                        seen[nr][nc] = true;
                        reached++;
                        queue.add(new int[]{nr, nc});
                    }
                }
            }
            if (reached != whiteCount) {
                return false;
            }
        }
        return true;
    }

    public static boolean isValidCrosswordByWords(String[] grid) {
        return isValidCrosswordByWords(toWhite(grid));
    }

    public static boolean isValidCrosswordByWords(char[][] grid) {
        return isValidCrosswordByWords(toWhite(grid));
    }

    /**
     * Independent oracle: extract the actual words (maximal runs of white squares, found by splitting each row and
     * column string on black squares), and check the rules on those words and on the cells.
     */
    private static boolean isValidCrosswordByWords(boolean[][] whiteCells) {
        int n = whiteCells.length;
        String[] rows = new String[n];
        String[] cols = new String[n];
        for (int r = 0; r < n; r++) {
            StringBuilder sb = new StringBuilder();
            for (int c = 0; c < n; c++) {
                sb.append(whiteCells[r][c] ? '.' : BLACK);
            }
            rows[r] = sb.toString();
        }
        for (int c = 0; c < n; c++) {
            StringBuilder sb = new StringBuilder();
            for (int r = 0; r < n; r++) {
                sb.append(rows[r].charAt(c));
            }
            cols[c] = sb.toString();
        }

        List<int[]> across = slots(rows);
        List<int[]> down = slots(cols);
        for (List<int[]> list : List.of(across, down)) {
            for (int[] slot : list) {
                if (slot[2] < 3) {
                    return false;
                }
            }
        }
        Set<Integer> coveredAcross = new HashSet<>();
        for (int[] slot : across) {
            for (int c = slot[1]; c < slot[1] + slot[2]; c++) {
                coveredAcross.add(slot[0] * n + c);
            }
        }
        Set<Integer> coveredDown = new HashSet<>();
        for (int[] slot : down) {
            for (int r = slot[1]; r < slot[1] + slot[2]; r++) {
                coveredDown.add(r * n + slot[0]);
            }
        }
        Set<Integer> white = new HashSet<>();
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (rows[r].charAt(c) == '.') {
                    white.add(r * n + c);
                }
            }
        }
        if (!white.equals(coveredAcross) || !white.equals(coveredDown)) {
            return false;
        }
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if ((rows[r].charAt(c) == '.') != (rows[n - 1 - r].charAt(n - 1 - c) == '.')) {
                    return false;
                }
            }
        }
        if (!white.isEmpty()) {                                             // connectivity by repeatedly growing a region
            Set<Integer> region = new HashSet<>();
            region.add(white.iterator().next());
            boolean grew = true;
            while (grew) {
                grew = false;
                for (int cell : new ArrayList<>(region)) {
                    int r = cell / n;
                    int c = cell % n;
                    int[][] neighbours = {{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}};
                    for (int[] nb : neighbours) {
                        if (nb[0] < 0 || nb[0] >= n || nb[1] < 0 || nb[1] >= n) {
                            continue;
                        }
                        int code = nb[0] * n + nb[1];
                        if (white.contains(code) && !region.contains(code)) {
                            region.add(code);
                            grew = true;
                        }
                    }
                }
            }
            if (!region.equals(white)) {
                return false;
            }
        }
        return true;
    }

    /** Each slot is {lineIndex, startPosition, length}: a maximal run of non-black characters in a line. */
    private static List<int[]> slots(String[] lines) {
        List<int[]> found = new ArrayList<>();
        for (int index = 0; index < lines.length; index++) {
            int position = 0;
            for (String piece : lines[index].split(String.valueOf(BLACK), -1)) {
                if (!piece.isEmpty()) {
                    found.add(new int[]{index, position, piece.length()});
                }
                position += piece.length() + 1;
            }
        }
        return found;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String[] repeat(String row, int times) {
        String[] grid = new String[times];
        Arrays.fill(grid, row);
        return grid;
    }

    public static void main(String[] args) {
        Object[][] testCases = {
            {"empty grid", new String[0], true},
            {"a single black square", new String[]{"#"}, true},
            {"a single white square (a word of length 1)", new String[]{"."}, false},
            {"3 x 3 all white", new String[]{"...", "...", "..."}, true},
            {"5 x 5 all white", repeat(".....", 5), true},
            {"2 x 2 all white (words of length 2)", new String[]{"..", ".."}, false},
            {"5 x 5 with a black centre: runs of length 2", new String[]{".....", ".....", "..#..", ".....", "....."}, false},
            {"5 x 5 with all four corners black: symmetric, every run has 3 squares",
                new String[]{"#...#", ".....", ".....", ".....", "#...#"}, true},
            {"a symmetric 7 x 7 pattern with black squares",
                new String[]{"...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."}, true},
            {"a white square isolated in a black wall has runs of length 1",
                new String[]{"...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."}, false},
            {"not symmetric", new String[]{"#....", ".....", ".....", ".....", "....."}, false},
            {"four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
                new String[]{"...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."}, false},
            {"all black 3 x 3", new String[]{"###", "###", "###"}, true},
            {"a column of black squares making two 3-wide blocks, 7 x 7 split", repeat(".#.#.#.", 7), false},
        };
        int number = 0;
        for (Object[] testCase : testCases) {
            number++;
            String[] grid = (String[]) testCase[1];
            boolean expected = (Boolean) testCase[2];
            boolean result = isValidCrossword(grid);
            boolean oracle = isValidCrosswordByWords(grid);
            check(number, result == expected && oracle == expected, testCase[0] + " | Expected: " + expected + ", Got: "
                    + result + ", word-extraction oracle: " + oracle);
        }

        number++;
        List<String> errors = new ArrayList<>();
        for (String[] bad : new String[][]{{"...", ".."}, {"....", "....", "...."}}) {
            try {
                isValidCrossword(bad);
                errors.add(Arrays.toString(bad));
            } catch (IllegalArgumentException expected) {
                // rejected as required
            }
        }
        check(number, errors.isEmpty(), "non-square grids raise IllegalArgumentException");

        number++;
        Object[][] letters = {{"a", "b", "c"}, {"d", "e", "f"}, {"g", "h", "i"}};
        Object[][] numbers = {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}};
        check(number, isValidCrossword(letters) && isValidCrossword(numbers),
                "any non-'#' cell is white, so letters or numbers work too");

        number++;
        Random rng = new Random(157);
        List<String> bad = new ArrayList<>();
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 4000; round++) {
            int n = 1 + rng.nextInt(8);
            char[][] grid = new char[n][n];
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < n; c++) {
                    grid[r][c] = rng.nextDouble() < 0.15 ? BLACK : '.';
                }
            }
            if (rng.nextDouble() < 0.8) {                                // make it symmetric most of the time
                for (int r = 0; r < n; r++) {
                    for (int c = 0; c < n; c++) {
                        grid[n - 1 - r][n - 1 - c] = grid[r][c];
                    }
                }
            }
            boolean result = isValidCrossword(grid);
            if (result) {
                validCount++;
            } else {
                invalidCount++;
            }
            if (result != isValidCrosswordByWords(grid)) {
                List<String> rows = new ArrayList<>();
                for (char[] row : grid) {
                    rows.add(new String(row));
                }
                bad.add(rows.toString());
            }
        }
        boolean ok = bad.isEmpty() && validCount > 100 && invalidCount > 100;
        check(number, ok, "4000 seeded random grids match the word-extraction oracle (" + validCount + " valid, "
                + invalidCount + " invalid) | Bad: " + (bad.isEmpty() ? "[]" : "[" + bad.get(0) + "]"));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
