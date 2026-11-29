/*
 * This problem was asked by Stitch Fix.
 *
 * Pascal's triangle is a triangular array of integers constructed with the
 * following formula:
 *
 * - The first row consists of the number 1.
 * - For each subsequent row, each element is the sum of the numbers directly
 *   above it, on either side.
 *
 * For example, here are the first few rows:
 *
 *     1
 *    1 1
 *   1 2 1
 *  1 3 3 1
 * 1 4 6 4 1
 *
 * Given an input k, return the kth row of Pascal's triangle.
 *
 * Bonus: Can you do this using only O(k) space?
 */

import java.math.BigInteger;
import java.util.Arrays;

public final class PascalsTriangleRow {

    private PascalsTriangleRow() {
    }

    /**
     * Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The
     * common 0-indexed convention would call that row 4.) Entries are BigInteger because they grow like 2^k
     * (Python's unbounded ints; the tests go to row 1001).
     *
     * <p>O(k) space, no stored triangle: keep one array and turn row r into row r + 1 in place. Extend the row
     * by a 0, then walk from the right, adding each element's left neighbour into it (row[j] += row[j - 1]).
     * Going right to left means row[j - 1] is still last row's value when it is used.
     *
     * <p>Throws {@link IllegalArgumentException} for k &lt; 1.
     *
     * <p>Time Complexity: O(k^2)
     * <p>Space Complexity: O(k)
     */
    public static BigInteger[] pascalRow(int k) {
        if (k < 1) {
            throw new IllegalArgumentException("k must be at least 1");
        }
        BigInteger[] row = new BigInteger[k];
        Arrays.fill(row, BigInteger.ZERO);
        row[0] = BigInteger.ONE;
        for (int length = 1; length < k; length++) {
            // row currently holds `length` entries; the new entry at index `length` starts as 0
            for (int j = length; j > 0; j--) {
                row[j] = row[j].add(row[j - 1]);
            }
        }
        return row;
    }

    /**
     * The same row in O(k) time and space from the binomial coefficients: entry j of row k is C(k - 1, j), and
     * each coefficient follows from the previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact
     * integer division at every step.
     */
    public static BigInteger[] pascalRowByFormula(int k) {
        if (k < 1) {
            throw new IllegalArgumentException("k must be at least 1");
        }
        int n = k - 1;
        BigInteger[] row = new BigInteger[k];
        row[0] = BigInteger.ONE;
        for (int j = 0; j < n; j++) {
            row[j + 1] = row[j].multiply(BigInteger.valueOf(n - j)).divide(BigInteger.valueOf(j + 1));
        }
        return row;
    }

    /** Independent oracle: the whole triangle built row by row from the prompt's rule. */
    public static BigInteger[][] pascalTriangle(int rows) {
        BigInteger[][] triangle = new BigInteger[rows][];
        triangle[0] = new BigInteger[]{BigInteger.ONE};
        for (int r = 1; r < rows; r++) {
            BigInteger[] previous = triangle[r - 1];
            BigInteger[] next = new BigInteger[previous.length + 1];
            next[0] = BigInteger.ONE;
            for (int i = 0; i < previous.length - 1; i++) {
                next[i + 1] = previous[i].add(previous[i + 1]);
            }
            next[previous.length] = BigInteger.ONE;
            triangle[r] = next;
        }
        return triangle;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static BigInteger[] big(long... values) {
        BigInteger[] result = new BigInteger[values.length];
        for (int i = 0; i < values.length; i++) {
            result[i] = BigInteger.valueOf(values[i]);
        }
        return result;
    }

    private static BigInteger[] reversed(BigInteger[] row) {
        BigInteger[] result = new BigInteger[row.length];
        for (int i = 0; i < row.length; i++) {
            result[i] = row[row.length - 1 - i];
        }
        return result;
    }

    public static void main(String[] args) {
        BigInteger[][] expectedRows = {big(1), big(1, 1), big(1, 2, 1), big(1, 3, 3, 1), big(1, 4, 6, 4, 1)};
        for (int k = 1; k <= expectedRows.length; k++) {
            BigInteger[] result = pascalRow(k);
            check(k, Arrays.equals(result, expectedRows[k - 1]), "row " + k + " (the prompt's triangle) | Expected: "
                    + Arrays.toString(expectedRows[k - 1]) + ", Got: " + Arrays.toString(result));
        }

        BigInteger[] sixth = pascalRow(6);
        check(6, Arrays.equals(sixth, big(1, 5, 10, 10, 5, 1)), "row 6 | Got: " + Arrays.toString(sixth));

        BigInteger[][] triangle = pascalTriangle(40);
        boolean ok = true;
        for (int k = 1; k <= 40; k++) {
            ok &= Arrays.equals(pascalRow(k), triangle[k - 1]) && Arrays.equals(triangle[k - 1], pascalRowByFormula(k));
        }
        check(7, ok, "rows 1-40 equal the full triangle and the binomial formula");

        ok = true;
        for (int k = 1; k < 30; k++) {
            BigInteger[] row = pascalRow(k);
            BigInteger sum = BigInteger.ZERO;
            for (BigInteger v : row) {
                sum = sum.add(v);
            }
            ok &= sum.equals(BigInteger.TWO.pow(k - 1)) && Arrays.equals(row, reversed(row));
        }
        check(8, ok, "each row sums to 2^(k-1) and is symmetric");

        BigInteger[] row = pascalRowByFormula(1001);
        BigInteger sum = BigInteger.ZERO;
        for (BigInteger v : row) {
            sum = sum.add(v);
        }
        BigInteger central = BigInteger.ONE;                       // C(1000, 500) = (501 * ... * 1000) / 500!
        BigInteger factorial500 = BigInteger.ONE;
        for (int i = 1; i <= 500; i++) {
            central = central.multiply(BigInteger.valueOf(500 + i));
            factorial500 = factorial500.multiply(BigInteger.valueOf(i));
        }
        central = central.divide(factorial500);
        ok = sum.equals(BigInteger.TWO.pow(1000)) && Arrays.equals(row, pascalRow(1001)) && row[500].equals(central);
        check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)");

        java.util.List<String> errors = new java.util.ArrayList<>();
        for (int bad : new int[]{0, -3}) {
            try {
                pascalRow(bad);
                errors.add("pascalRow(" + bad + ")");
            } catch (IllegalArgumentException expected) {
                // expected
            }
            try {
                pascalRowByFormula(bad);
                errors.add("pascalRowByFormula(" + bad + ")");
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(10, errors.isEmpty(), "k < 1 raises IllegalArgumentException in both versions | Accepted: " + errors);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
