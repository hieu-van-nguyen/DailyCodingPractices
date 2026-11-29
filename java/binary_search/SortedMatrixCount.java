/*
 * This problem was asked by Google.
 *
 * Let A be an N by M matrix in which every row and every column is sorted.
 *
 * Given i1, j1, i2, and j2, compute the number of elements of M smaller
 * than M[i1, j1] and larger than M[i2, j2].
 *
 * For example, given the following matrix:
 *
 * [[1, 3, 7, 10, 15, 20],
 *  [2, 6, 9, 14, 22, 25],
 *  [3, 8, 10, 15, 25, 30],
 *  [10, 11, 12, 23, 30, 35],
 *  [20, 25, 30, 35, 40, 45]]
 *
 * And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
 * the matrix smaller than 6 or greater than 23.
 *
 * Erratum: counted literally, the example has 14 such numbers -- 4 below 6
 * (1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
 * The prompt's 15 appears if exactly one boundary value is also counted
 * (6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
 * the wording ("smaller than", "larger than"); `includeLow = true`
 * reproduces the prompt's 15.
 */

import java.util.ArrayList;
import java.util.List;

public final class SortedMatrixCount {

    private SortedMatrixCount() {
    }

    /** Strict boundaries: counts x < low or x > high. See {@link #countOutside(int[][], int, int, int, int, boolean, boolean)}. */
    public static int countOutside(int[][] matrix, int i1, int j1, int i2, int j2) {
        return countOutside(matrix, i1, j1, i2, j2, false, false);
    }

    /**
     * Counts elements x with x < low or x > high, where low = M[i1][j1] and high = M[i2][j2]. (The prompt says
     * "and", but no element can be both below low and above high unless low > high, so "or" is the only reading
     * that makes the count meaningful.) {@code includeLow} makes the first test x <= low and {@code includeHigh}
     * makes the second x >= high.
     *
     * <p>If the two conditions overlap they cover every element, and the answer is N * M: that happens when
     * low > high, or when low == high and at least one boundary is included.
     *
     * <p>Each count walks a staircase from the top-right corner: because the columns are sorted, the number of
     * elements below a threshold can only shrink as we go down the rows, so one pointer only moves left. That
     * makes each count O(N + M) instead of scanning all N * M elements. An empty matrix returns 0.
     *
     * <p>Time Complexity: O(N + M)
     * <p>Space Complexity: O(1)
     */
    public static int countOutside(int[][] matrix, int i1, int j1, int i2, int j2,
                                   boolean includeLow, boolean includeHigh) {
        if (matrix.length == 0 || matrix[0].length == 0) {
            return 0;
        }
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int total = matrix.length * matrix[0].length;
        if (low > high || (low == high && (includeLow || includeHigh))) {
            return total;
        }

        int below = includeLow ? countAtMost(matrix, low) : countBelow(matrix, low);
        int above = total - (includeHigh ? countBelow(matrix, high) : countAtMost(matrix, high));
        return below + above;
    }

    /** Number of elements strictly less than value, by a staircase walk. */
    private static int countBelow(int[][] matrix, int value) {
        int count = 0;
        int col = matrix[0].length - 1;
        for (int[] row : matrix) {
            while (col >= 0 && row[col] >= value) {
                col--;
            }
            count += col + 1;
        }
        return count;
    }

    /** Number of elements <= value, by a staircase walk. */
    private static int countAtMost(int[][] matrix, int value) {
        int count = 0;
        int col = matrix[0].length - 1;
        for (int[] row : matrix) {
            while (col >= 0 && row[col] > value) {
                col--;
            }
            count += col + 1;
        }
        return count;
    }

    /**
     * The same count using a binary search in every row, O(N log M): each row is sorted, so a binary search
     * tells how many of its elements fall below {@code low} and above {@code high}. Preferable when N is small
     * compared with M.
     */
    public static int countOutsideBisect(int[][] matrix, int i1, int j1, int i2, int j2,
                                         boolean includeLow, boolean includeHigh) {
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int count = 0;
        for (int[] row : matrix) {
            int below = includeLow ? bisectRight(row, low) : bisectLeft(row, low);
            int above = row.length - (includeHigh ? bisectLeft(row, high) : bisectRight(row, high));
            int overlap = Math.max(0, below + above - row.length);        // counted by both conditions
            count += below + above - overlap;
        }
        return count;
    }

    /** Index of the first element >= value (number of elements < value). */
    private static int bisectLeft(int[] row, int value) {
        int lo = 0;
        int hi = row.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (row[mid] < value) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }

    /** Index of the first element > value (number of elements <= value). */
    private static int bisectRight(int[] row, int value) {
        int lo = 0;
        int hi = row.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (row[mid] <= value) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }

    /** Independent oracle: look at every element. */
    public static int countOutsideBruteForce(int[][] matrix, int i1, int j1, int i2, int j2,
                                             boolean includeLow, boolean includeHigh) {
        int low = matrix[i1][j1];
        int high = matrix[i2][j2];
        int count = 0;
        for (int[] row : matrix) {
            for (int x : row) {
                if ((includeLow ? x <= low : x < low) || (includeHigh ? x >= high : x > high)) {
                    count++;
                }
            }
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
        int[][] matrix = {
            {1, 3, 7, 10, 15, 20},
            {2, 6, 9, 14, 22, 25},
            {3, 8, 10, 15, 25, 30},
            {10, 11, 12, 23, 30, 35},
            {20, 25, 30, 35, 40, 45},
        };

        int result = countOutside(matrix, 1, 1, 3, 3);
        check(1, result == 14, "prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: " + result);

        result = countOutside(matrix, 1, 1, 3, 3, true, false);
        check(2, result == 15, "counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: " + result);

        result = countOutside(matrix, 1, 1, 3, 3, false, true);
        check(3, result == 15, "counting 23 itself also gives 15 | Expected: 15, Got: " + result);

        result = countOutside(matrix, 1, 1, 3, 3, true, true);
        check(4, result == 16, "counting both boundaries | Expected: 16, Got: " + result);

        int below = countBelow(matrix, 6);
        check(5, below == 4, "elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: " + below);

        result = countOutside(matrix, 3, 3, 1, 1);      // low = 23 is above high = 6: conditions overlap
        check(6, result == 30, "inverted range covers every element | Expected: 30, Got: " + result);

        int[][] single = {{7}};
        boolean ok = countOutside(single, 0, 0, 0, 0) == 0 && countOutside(single, 0, 0, 0, 0, true, false) == 1;
        check(7, ok, "a single element: 0 strictly, 1 once a boundary is included");

        result = countOutside(new int[][]{{1, 2, 3, 4, 5}}, 0, 1, 0, 3);     // below 2: {1}; above 4: {5}
        check(8, result == 2, "single row | Expected: 2, Got: " + result);

        java.util.Random rng = new java.util.Random(17);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 400; round++) {
            int n = 1 + rng.nextInt(5);
            int m = 1 + rng.nextInt(5);
            // Rows and columns both sorted: each cell is at least its upper and left neighbours.
            int[][] grid = new int[n][m];
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < m; c++) {
                    int up = r > 0 ? grid[r - 1][c] : 0;
                    int left = c > 0 ? grid[r][c - 1] : 0;
                    grid[r][c] = Math.max(up, left) + rng.nextInt(4);
                }
            }
            int i1 = rng.nextInt(n);
            int i2 = rng.nextInt(n);
            int j1 = rng.nextInt(m);
            int j2 = rng.nextInt(m);
            for (boolean includeLow : new boolean[]{false, true}) {
                for (boolean includeHigh : new boolean[]{false, true}) {
                    int expected = countOutsideBruteForce(grid, i1, j1, i2, j2, includeLow, includeHigh);
                    if (countOutside(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected
                            || countOutsideBisect(grid, i1, j1, i2, j2, includeLow, includeHigh) != expected) {
                        bad.add(java.util.Arrays.deepToString(grid) + " " + i1 + "," + j1 + "," + i2 + "," + j2
                                + " includeLow=" + includeLow + " includeHigh=" + includeHigh);
                    }
                }
            }
        }
        check(9, bad.isEmpty(), "1600 seeded random sorted matrices (all boundary modes, staircase and bisect) "
                + "match the oracle | Bad: " + (bad.isEmpty() ? "[]" : bad.get(0)));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
