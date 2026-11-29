/*
 * This problem was asked by Two Sigma.
 *
 * A knight is placed on a given square on an 8 x 8 chessboard. It is then
 * moved randomly several times, where each move is a standard knight move. If
 * the knight jumps off the board at any point, however, it is not allowed to
 * jump back on.
 *
 * After k moves, what is the probability that the knight remains on the
 * board?
 */

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.MathContext;
import java.util.ArrayList;
import java.util.List;

public final class KnightStayProbability {

    private KnightStayProbability() {
    }

    private static final int[][] KNIGHT_MOVES = {{-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1}};

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
     * role of Python's {@code fractions.Fraction}.
     */
    public static final class Fraction implements Comparable<Fraction> {
        public static final Fraction ZERO = new Fraction(BigInteger.ZERO, BigInteger.ONE);
        public static final Fraction ONE = new Fraction(BigInteger.ONE, BigInteger.ONE);

        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.signum() < 0) {
                n = n.negate();
                d = d.negate();
            }
            BigInteger g = n.gcd(d);
            if (g.signum() != 0 && !g.equals(BigInteger.ONE)) {
                n = n.divide(g);
                d = d.divide(g);
            }
            this.num = n;
            this.den = d;
        }

        /** Builds numerator / denominator; a zero denominator throws {@link ArithmeticException}. */
        public static Fraction of(BigInteger numerator, BigInteger denominator) {
            if (denominator.signum() == 0) {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(numerator, denominator);
        }

        public static Fraction of(long numerator, long denominator) {
            return of(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        public Fraction plus(Fraction other) {
            return new Fraction(num.multiply(other.den).add(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction dividedBy(long divisor) {
            if (divisor == 0) {
                throw new ArithmeticException("division by zero");
            }
            return new Fraction(num, den.multiply(BigInteger.valueOf(divisor)));
        }

        public boolean isZero() {
            return num.signum() == 0;
        }

        public BigInteger denominator() {
            return den;
        }

        @Override
        public int compareTo(Fraction other) {
            return num.multiply(other.den).compareTo(other.num.multiply(den));
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        public double doubleValue() {
            return new BigDecimal(num).divide(new BigDecimal(den), MathContext.DECIMAL128).doubleValue();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    /** Same as {@link #knightStayProbability(int, int, int, int)} for an 8 x 8 board and the corner start (0, 0). */
    public static Fraction knightStayProbability(int k) {
        return knightStayProbability(k, 0, 0, 8);
    }

    /** Same as {@link #knightStayProbability(int, int, int, int)} for an 8 x 8 board. */
    public static Fraction knightStayProbability(int k, int row, int col) {
        return knightStayProbability(k, row, col, 8);
    }

    /**
     * Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
     * chosen, they just end the knight's time on the board for good, since it may not return). So the
     * probability of still being on the board after k moves is the probability mass that has never left.
     *
     * <p>DP over moves: {@code mass[r][c]} is the probability that after j moves the knight is on the board AND
     * standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
     * the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
     * exact (the answer is always a multiple of 1/8^k).
     *
     * <p>The start is a (row, col) on the size x size board, and k >= 0 ({@link IllegalArgumentException}
     * otherwise). With k = 0 the answer is 1.
     *
     * <p>Time Complexity: O(k * size^2 * 8)
     * <p>Space Complexity: O(size^2)
     */
    public static Fraction knightStayProbability(int k, int row, int col, int size) {
        if (k < 0) {
            throw new IllegalArgumentException("k must not be negative");
        }
        if (!(0 <= row && row < size && 0 <= col && col < size)) {
            throw new IllegalArgumentException("the start square must be on the board");
        }

        Fraction[][] mass = zeros(size);
        mass[row][col] = Fraction.ONE;
        for (int move = 0; move < k; move++) {
            Fraction[][] after = zeros(size);
            for (int r = 0; r < size; r++) {
                for (int c = 0; c < size; c++) {
                    if (!mass[r][c].isZero()) {
                        Fraction share = mass[r][c].dividedBy(8);
                        for (int[] d : KNIGHT_MOVES) {
                            int nr = r + d[0];
                            int nc = c + d[1];
                            if (0 <= nr && nr < size && 0 <= nc && nc < size) {
                                after[nr][nc] = after[nr][nc].plus(share);
                            }
                        }
                    }
                }
            }
            mass = after;
        }
        Fraction total = Fraction.ZERO;
        for (Fraction[] line : mass) {
            for (Fraction value : line) {
                total = total.plus(value);
            }
        }
        return total;
    }

    private static Fraction[][] zeros(int size) {
        Fraction[][] grid = new Fraction[size][size];
        for (Fraction[] line : grid) {
            java.util.Arrays.fill(line, Fraction.ZERO);
        }
        return grid;
    }

    /** Independent oracle: count the move sequences (out of 8^k) that never leave the board. */
    public static Fraction knightStayProbabilityByPaths(int k, int row, int col, int size) {
        return Fraction.of(BigInteger.valueOf(count(row, col, k, size)), BigInteger.valueOf(8).pow(k));
    }

    public static Fraction knightStayProbabilityByPaths(int k, int row, int col) {
        return knightStayProbabilityByPaths(k, row, col, 8);
    }

    private static long count(int r, int c, int movesLeft, int size) {
        if (movesLeft == 0) {
            return 1;
        }
        long total = 0;
        for (int[] d : KNIGHT_MOVES) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (0 <= nr && nr < size && 0 <= nc && nc < size) {
                total += count(nr, nc, movesLeft - 1, size);
            }
        }
        return total;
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
        check(1, knightStayProbability(0, 3, 4).equals(Fraction.ONE),
                "with no moves the knight is certainly still on the board");
        check(2, knightStayProbability(1, 0, 0).equals(Fraction.of(1, 4)),
                "one move from a corner: only 2 of 8 jumps stay on the board");
        check(3, knightStayProbability(1, 3, 3).equals(Fraction.ONE),
                "one move from a central square: all 8 jumps stay on");
        check(4, knightStayProbability(1, 0, 3).equals(Fraction.of(1, 2)),
                "one move from the middle of an edge: 4 of 8 stay | Got: " + knightStayProbability(1, 0, 3));

        int[][] starts = {{0, 0}, {0, 3}, {1, 1}, {3, 3}, {2, 5}, {7, 7}};
        List<String> bad = new ArrayList<>();
        for (int k = 0; k < 6; k++) {
            for (int[] s : starts) {
                if (!knightStayProbability(k, s[0], s[1]).equals(knightStayProbabilityByPaths(k, s[0], s[1]))) {
                    bad.add("(" + k + ", " + s[0] + "," + s[1] + ")");
                }
            }
        }
        check(5, bad.isEmpty(), "k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: " + bad);

        Fraction[] values = new Fraction[12];
        for (int k = 0; k < 12; k++) {
            values[k] = knightStayProbability(k, 0, 0);
        }
        boolean nonIncreasing = true;
        for (int i = 0; i + 1 < values.length; i++) {
            nonIncreasing &= values[i].compareTo(values[i + 1]) >= 0;
        }
        check(6, nonIncreasing && values[11].compareTo(values[1]) < 0, "the probability never increases as k grows");

        boolean symmetric = knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 0, 7))
                && knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 0))
                && knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 7));
        Fraction m = knightStayProbability(5, 2, 6);
        boolean mirrored = m.equals(knightStayProbability(5, 5, 1)) && m.equals(knightStayProbability(5, 2, 1))
                && m.equals(knightStayProbability(5, 5, 6));
        check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers");

        Fraction result = knightStayProbability(7, 4, 4);
        boolean denominatorOk = BigInteger.valueOf(8).pow(7).mod(result.denominator()).signum() == 0;
        check(8, denominatorOk && result.compareTo(Fraction.ZERO) > 0 && result.compareTo(Fraction.ONE) < 0,
                "exact result for k = 7: a fraction with denominator dividing 8^7 | Got: " + result);

        double after100 = knightStayProbability(100, 3, 3).doubleValue();
        check(9, 0 < after100 && after100 < 1e-6,
                "after 100 moves the knight has almost surely fallen off (" + String.format("%.3e", after100) + ")");

        bad = new ArrayList<>();
        for (int size = 3; size <= 5; size++) {
            int[][] sizeStarts = {{0, 0}, {1, 1}, {size - 1, 1}};
            for (int k = 0; k < 5; k++) {
                for (int[] s : sizeStarts) {
                    if (!knightStayProbability(k, s[0], s[1], size).equals(knightStayProbabilityByPaths(k, s[0], s[1], size))) {
                        bad.add("(" + size + ", " + k + ", " + s[0] + "," + s[1] + ")");
                    }
                }
            }
        }
        boolean ok = bad.isEmpty() && knightStayProbability(1, 1, 1, 3).equals(Fraction.ZERO)
                && knightStayProbability(1, 0, 0, 5).equals(Fraction.of(1, 4));
        check(10, ok, "other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: " + bad);

        int[][] invalid = {{-1, 0, 0}, {1, 8, 0}, {1, 0, -1}};
        List<String> errors = new ArrayList<>();
        for (int[] a : invalid) {
            try {
                knightStayProbability(a[0], a[1], a[2]);
                errors.add("(" + a[0] + ", " + a[1] + "," + a[2] + ")");
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(11, errors.isEmpty(), "negative k or an off-board start raises IllegalArgumentException | Accepted: " + errors);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
