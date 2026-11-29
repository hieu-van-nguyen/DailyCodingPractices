/*
 * This problem was asked by Wayfair.
 *
 * You are given a 2 x N board, and instructed to completely cover the board
 * with the following shapes:
 *
 * Dominoes, or 2 x 1 rectangles.
 * Trominoes, or L-shapes.
 * For example, if N = 4, here is one possible configuration, where A is a
 * domino, and B and C are trominoes.
 *
 * A B B C
 * A B C C
 * Given an integer N, determine in how many ways this task is possible.
 */

import java.math.BigInteger;

public final class DominoTrominoTiling {

    private DominoTrominoTiling() {
    }

    /**
     * Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
     * turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
     * the naming are the same). Look at the leftmost column:
     * <ul>
     * <li>an upright domino covers it: f(n - 1) ways for the rest;</li>
     * <li>two flat dominoes cover the first two columns: f(n - 2);</li>
     * <li>otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
     * cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
     * is: a tromino, then k >= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
     * block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).</li>
     * </ul>
     * So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
     * collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
     * 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
     *
     * <p>n = 0 (an empty board) has exactly one tiling; negative n throws {@link IllegalArgumentException}.
     * Results are exact big integers.
     *
     * <p>Time Complexity: O(n) big-integer additions
     * <p>Space Complexity: O(1) big integers
     */
    public static BigInteger countTilings(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must not be negative");
        }
        BigInteger a = BigInteger.ONE;                      // f(0)
        BigInteger b = BigInteger.ONE;                      // f(1)
        BigInteger c = BigInteger.TWO;                      // f(2)
        if (n < 3) {
            return n == 0 ? a : n == 1 ? b : c;
        }
        for (int i = 3; i <= n; i++) {
            BigInteger next = c.shiftLeft(1).add(a);
            a = b;
            b = c;
            c = next;
        }
        return c;
    }

    /** The pieces as lists of {row, column} cells. */
    private static final int[][][] PIECES = {
        {{0, 0}, {1, 0}},                                   // upright domino
        {{0, 0}, {0, 1}},                                   // flat domino (one shape: the row it lies in is decided by the position)
        {{0, 0}, {0, 1}, {1, 0}},                           // L-trominoes in all four turnings
        {{0, 0}, {0, 1}, {1, 1}},
        {{0, 0}, {1, 0}, {1, 1}},
        {{0, 1}, {1, 0}, {1, 1}},
    };

    /**
     * Independent oracle: backtracking over the actual board. Take the first empty cell (scanning column by
     * column, top before bottom) and try every piece in every position that covers exactly that cell as its
     * first cell; count the ways to complete the board.
     */
    public static long countTilingsBySearch(int n) {
        return search(new boolean[2][n], n);
    }

    private static long search(boolean[][] filled, int n) {
        int targetRow = -1;
        int targetCol = -1;
        outer:
        for (int c = 0; c < n; c++) {
            for (int r = 0; r < 2; r++) {
                if (!filled[r][c]) {
                    targetRow = r;
                    targetCol = c;
                    break outer;
                }
            }
        }
        if (targetRow < 0) {
            return 1;
        }
        long total = 0;
        for (int[][] piece : PIECES) {
            int[] anchor = firstCell(piece);
            int shiftRow = targetRow - anchor[0];
            int shiftCol = targetCol - anchor[1];
            boolean fits = true;
            for (int[] cell : piece) {
                int r = cell[0] + shiftRow;
                int c = cell[1] + shiftCol;
                if (r < 0 || r >= 2 || c < 0 || c >= n || filled[r][c]) {
                    fits = false;
                    break;
                }
            }
            if (!fits) {
                continue;
            }
            for (int[] cell : piece) {
                filled[cell[0] + shiftRow][cell[1] + shiftCol] = true;
            }
            total += search(filled, n);
            for (int[] cell : piece) {
                filled[cell[0] + shiftRow][cell[1] + shiftCol] = false;
            }
        }
        return total;
    }

    /** The cell with the smallest (column, row). */
    private static int[] firstCell(int[][] piece) {
        int[] best = piece[0];
        for (int[] cell : piece) {
            if (cell[1] < best[1] || (cell[1] == best[1] && cell[0] < best[0])) {
                best = cell;
            }
        }
        return best;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static BigInteger f(int n) {
        return countTilings(n);
    }

    public static void main(String[] args) {
        BigInteger result = countTilings(4);
        check(1, result.equals(BigInteger.valueOf(11)), "the prompt's 2 x 4 board | Expected: 11, Got: " + result);

        long[] firstTerms = {1, 1, 2, 5, 11, 24, 53, 117};
        StringBuilder sequence = new StringBuilder("[");
        boolean termsOk = true;
        for (int n = 0; n <= 10; n++) {
            sequence.append(n > 0 ? ", " : "").append(f(n));
            if (n < firstTerms.length && !f(n).equals(BigInteger.valueOf(firstTerms[n]))) {
                termsOk = false;
            }
        }
        sequence.append("]");
        check(2, termsOk, "the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: " + sequence);

        StringBuilder bad = new StringBuilder();
        for (int n = 0; n <= 8; n++) {
            if (!f(n).equals(BigInteger.valueOf(countTilingsBySearch(n)))) {
                bad.append(n).append(' ');
            }
        }
        check(3, bad.length() == 0, "n = 0..8 equals exhaustive placement of every piece on the real board | Bad: " + bad);

        bad = new StringBuilder();
        for (int n = 3; n < 60; n++) {
            BigInteger sum = BigInteger.ZERO;
            for (int k = 0; k <= n - 3; k++) {
                sum = sum.add(f(k));
            }
            if (!f(n).equals(f(n - 1).add(f(n - 2)).add(sum.shiftLeft(1)))) {
                bad.append(n).append(' ');
            }
        }
        check(4, bad.length() == 0, "the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: " + bad);

        check(5, f(0).equals(BigInteger.ONE) && f(1).equals(BigInteger.ONE) && f(2).equals(BigInteger.TWO),
                "tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)");

        BigInteger value = f(1000);
        check(6, value.compareTo(BigInteger.TEN.pow(300)) > 0
                        && value.equals(f(999).shiftLeft(1).add(f(997))),
                "n = 1000 is an exact " + value.toString().length() + "-digit integer");

        try {
            countTilings(-1);
            check(7, false, "n = -1 | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(7, true, "negative n raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
