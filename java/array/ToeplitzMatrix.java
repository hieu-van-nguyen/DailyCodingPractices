/*
 * This problem was asked by Google.
 *
 * In linear algebra, a Toeplitz matrix is one in which the elements on any
 * given diagonal from top left to bottom right are identical.
 *
 * Here is an example:
 *
 * 1 2 3 4 8
 * 5 1 2 3 4
 * 4 5 1 2 3
 * 7 4 5 1 2
 *
 * Write a program to determine whether a given input is a Toeplitz matrix
 */

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

public final class ToeplitzMatrix {

    private ToeplitzMatrix() {
    }

    /**
     * A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
     * and all of its elements are equal exactly when every cell equals the one diagonally above and to its
     * left. So it is enough to compare each cell (except those in the first row and first column, which have no
     * such neighbour) with matrix[r - 1][c - 1]; equality is transitive along the chain.
     *
     * <p>The method is generic (the Python version accepts any comparable values, e.g. strings); elements are
     * compared with {@link Objects#equals}. Pass boxed values such as {@code Integer[][]} for numbers.
     *
     * <p>{@code matrix} is an array of equally long rows. Empty matrices (no rows or empty rows) have no
     * diagonals to disagree and count as Toeplitz. Rows of different lengths throw
     * {@link IllegalArgumentException}, since it would not be a matrix.
     *
     * <p>Time Complexity: O(rows * cols)
     * <p>Space Complexity: O(1)
     */
    public static <T> boolean isToeplitz(T[][] matrix) {
        for (T[] row : matrix) {
            if (row.length != matrix[0].length) {
                throw new IllegalArgumentException("all rows must have the same length");
            }
        }
        for (int r = 1; r < matrix.length; r++) {
            for (int c = 1; c < matrix[r].length; c++) {
                if (!Objects.equals(matrix[r][c], matrix[r - 1][c - 1])) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each
     * diagonal holds one value.
     */
    public static <T> boolean isToeplitzByDiagonals(T[][] matrix) {
        Map<Integer, Set<T>> diagonals = new HashMap<>();
        for (int r = 0; r < matrix.length; r++) {
            for (int c = 0; c < matrix[r].length; c++) {
                diagonals.computeIfAbsent(r - c, key -> new HashSet<>()).add(matrix[r][c]);
            }
        }
        for (Set<T> values : diagonals.values()) {
            if (values.size() != 1) {
                return false;
            }
        }
        return true;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Integer[][] boxed(int[][] matrix) {
        Integer[][] result = new Integer[matrix.length][];
        for (int r = 0; r < matrix.length; r++) {
            result[r] = new Integer[matrix[r].length];
            for (int c = 0; c < matrix[r].length; c++) {
                result[r][c] = matrix[r][c];
            }
        }
        return result;
    }

    private static int caseNumber = 2;

    private static void checkCase(String name, Object[][] matrix, boolean expected) {
        caseNumber++;
        boolean result = isToeplitz(matrix);
        check(caseNumber, result == expected && result == isToeplitzByDiagonals(matrix),
                name + " | Expected: " + expected + ", Got: " + result);
    }

    public static void main(String[] args) {
        Integer[][] prompt = boxed(new int[][]{
            {1, 2, 3, 4, 8},
            {5, 1, 2, 3, 4},
            {4, 5, 1, 2, 3},
            {7, 4, 5, 1, 2},
        });
        check(1, isToeplitz(prompt), "prompt example | Expected: true");

        Integer[][] broken = new Integer[prompt.length][];
        for (int r = 0; r < prompt.length; r++) {
            broken[r] = prompt[r].clone();
        }
        broken[3][4] = 9;
        check(2, !isToeplitz(broken), "one wrong element on the main diagonal run | Expected: false");

        checkCase("no rows", new Integer[0][], true);
        checkCase("empty rows", new Integer[][]{{}, {}}, true);
        checkCase("single cell", boxed(new int[][]{{7}}), true);
        checkCase("single row", boxed(new int[][]{{1, 2, 3}}), true);
        checkCase("single column", boxed(new int[][]{{1}, {2}, {3}}), true);
        checkCase("constant matrix", boxed(new int[][]{{4, 4}, {4, 4}, {4, 4}}), true);
        checkCase("identity-like", boxed(new int[][]{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}), true);
        checkCase("constant along anti-diagonals only", boxed(new int[][]{{1, 2, 3}, {2, 3, 4}}), false);
        checkCase("corner mismatch", boxed(new int[][]{{1, 2}, {3, 4}}), false);
        checkCase("different value only far down",
                boxed(new int[][]{{1, 2, 3}, {4, 1, 2}, {5, 4, 1}, {6, 5, 9}}), false);
        checkCase("strings", new String[][]{{"a", "b"}, {"c", "a"}}, true);

        int number = caseNumber + 1;
        try {
            isToeplitz(boxed(new int[][]{{1, 2}, {3}}));
            check(number, false, "ragged rows | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "rows of different lengths raise IllegalArgumentException");
        }

        number++;
        java.util.Random rng = new java.util.Random(128);
        int bad = 0;
        int positives = 0;
        int negatives = 0;
        for (int round = 0; round < 2000; round++) {
            int rows = rng.nextInt(6);
            int cols = rng.nextInt(6);
            Integer[][] matrix = new Integer[rows][cols];
            if (rng.nextDouble() < 0.5) {
                int[] first = new int[rows + cols];                        // build a genuine Toeplitz matrix from its diagonals
                for (int i = 0; i < first.length; i++) {
                    first[i] = rng.nextInt(3);
                }
                for (int r = 0; r < rows; r++) {
                    for (int c = 0; c < cols; c++) {
                        matrix[r][c] = first[r - c + cols];
                    }
                }
                if (rows > 0 && cols > 0 && rng.nextDouble() < 0.5) {
                    matrix[rng.nextInt(rows)][rng.nextInt(cols)] = rng.nextInt(3);   // sometimes damage one cell
                }
            } else {
                for (int r = 0; r < rows; r++) {
                    for (int c = 0; c < cols; c++) {
                        matrix[r][c] = rng.nextInt(3);
                    }
                }
            }
            boolean result = isToeplitz(matrix);
            if (result) {
                positives++;
            } else {
                negatives++;
            }
            if (result != isToeplitzByDiagonals(matrix)) {
                bad++;
            }
        }
        boolean ok = bad == 0 && positives > 200 && negatives > 200;
        check(number, ok, "2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle ("
                + positives + " Toeplitz, " + negatives + " not) | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
