/*
 * This problem was asked by Two Sigma.
 *
 * Alice wants to join her school's Probability Student Club. Membership
 * dues are computed via one of two simple probabilistic games.
 *
 * The first game: roll a die repeatedly. Stop rolling once you get a five
 * followed by a six. Your number of rolls is the amount you pay, in
 * dollars.
 *
 * The second game: same, except that the stopping condition is a five
 * followed by a five.
 *
 * Which of the two games should Alice elect to play? Does it even matter?
 * Write a program to simulate the two games and calculate their expected
 * value.
 *
 * Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
 * game 2 (five then five) costs 42. Alice should choose the first game.
 * Both patterns occur at the same long-run rate (one position in 36), but
 * "55" can overlap itself (555 contains it twice) so its matches arrive in
 * clumps and the first one takes longer. Concretely, after rolling a 5, a
 * miss in game 1 can still be a 5, which keeps the partial match alive; a
 * miss in game 2 is never a 5, so progress always resets to zero.
 */

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Random;
import java.util.TreeSet;

public final class DiceGamesExpectedRolls {

    private DiceGamesExpectedRolls() {
    }

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms), playing the
     * role of Python's {@code fractions.Fraction} for the Gaussian elimination below.
     */
    public static final class Fraction {
        public static final Fraction ZERO = new Fraction(BigInteger.ZERO, BigInteger.ONE);
        public static final Fraction ONE = new Fraction(BigInteger.ONE, BigInteger.ONE);

        private final BigInteger num;
        private final BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator) {
            if (denominator.signum() == 0) {
                throw new ArithmeticException("zero denominator");
            }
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

        public static Fraction of(long numerator, long denominator) {
            return new Fraction(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        public Fraction plus(Fraction o) {
            return new Fraction(num.multiply(o.den).add(o.num.multiply(den)), den.multiply(o.den));
        }

        public Fraction minus(Fraction o) {
            return new Fraction(num.multiply(o.den).subtract(o.num.multiply(den)), den.multiply(o.den));
        }

        public Fraction times(Fraction o) {
            return new Fraction(num.multiply(o.num), den.multiply(o.den));
        }

        public Fraction dividedBy(Fraction o) {
            return new Fraction(num.multiply(o.den), den.multiply(o.num));
        }

        public boolean isZero() {
            return num.signum() == 0;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    /**
     * Closed form for the expected number of rolls until {@code pattern} first appears as a consecutive run: the
     * sum of faces^k over every k for which the pattern's first k symbols equal its last k symbols (including
     * k = len(pattern) itself). Self-overlap adds terms, which is exactly why "55" takes longer than "56".
     * The result is a long; an {@link ArithmeticException} is thrown if it would overflow.
     *
     * <p>Time Complexity: O(len(pattern)^2)
     * <p>Space Complexity: O(1)
     */
    public static long expectedRollsFormula(int[] pattern, int faces) {
        int n = pattern.length;
        long total = 0;
        long power = 1;
        for (int k = 1; k <= n; k++) {
            power = Math.multiplyExact(power, (long) faces);
            if (Arrays.equals(Arrays.copyOfRange(pattern, 0, k), Arrays.copyOfRange(pattern, n - k, n))) {
                total = Math.addExact(total, power);
            }
        }
        return total;
    }

    public static long expectedRollsFormula(int... pattern) {
        return expectedRollsFormula(pattern, 6);
    }

    /**
     * Independent exact computation, by solving the linear equations of the pattern-matching automaton: state i
     * means "the last i rolls match the first i symbols of the pattern". E[i] = 1 + sum over each face of
     * (1/faces) * E[next state], with E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
     * fractions. All faces that do not occur in the pattern behave identically and are lumped into one "other"
     * symbol that always resets the state to 0.
     */
    public static Fraction expectedRollsExact(int[] pattern, int faces) {
        int n = pattern.length;
        if (n == 0) {
            throw new IllegalArgumentException("pattern must not be empty");
        }
        TreeSet<Integer> distinct = new TreeSet<>();
        for (int symbol : pattern) {
            distinct.add(symbol);
        }
        int otherFaces = faces - distinct.size();

        // Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
        Fraction[][] matrix = new Fraction[n][n + 1];
        for (Fraction[] row : matrix) {
            Arrays.fill(row, Fraction.ZERO);
        }
        for (int i = 0; i < n; i++) {
            matrix[i][i] = matrix[i][i].plus(Fraction.ONE);
            for (int symbol : distinct) {
                int j = nextState(pattern, i, symbol);
                if (j < n) {
                    matrix[i][j] = matrix[i][j].minus(Fraction.of(1, faces));
                }
            }
            // the "other" symbol always resets to state 0
            matrix[i][0] = matrix[i][0].minus(Fraction.of(otherFaces, faces));
            matrix[i][n] = Fraction.ONE;
        }

        for (int col = 0; col < n; col++) {
            int pivot = -1;
            for (int r = col; r < n; r++) {
                if (!matrix[r][col].isZero()) {
                    pivot = r;
                    break;
                }
            }
            if (pivot < 0) {
                throw new ArithmeticException("singular system");
            }
            Fraction[] tmp = matrix[col];
            matrix[col] = matrix[pivot];
            matrix[pivot] = tmp;
            Fraction scale = matrix[col][col];
            for (int c = 0; c <= n; c++) {
                matrix[col][c] = matrix[col][c].dividedBy(scale);
            }
            for (int r = 0; r < n; r++) {
                if (r != col && !matrix[r][col].isZero()) {
                    Fraction factor = matrix[r][col];
                    for (int c = 0; c <= n; c++) {
                        matrix[r][c] = matrix[r][c].minus(factor.times(matrix[col][c]));
                    }
                }
            }
        }
        return matrix[0][n];
    }

    public static Fraction expectedRollsExact(int... pattern) {
        return expectedRollsExact(pattern, 6);
    }

    /** Automaton transition: longest prefix of the pattern that is a suffix of (first `state` symbols + symbol). */
    private static int nextState(int[] pattern, int state, int symbol) {
        int n = pattern.length;
        int[] text = Arrays.copyOf(pattern, state + 1);
        text[state] = symbol;
        for (int length = Math.min(text.length, n); length >= 1; length--) {
            boolean matches = true;
            for (int i = 0; i < length && matches; i++) {
                matches = text[text.length - length + i] == pattern[i];
            }
            if (matches) {
                return length;
            }
        }
        return 0;
    }

    /** Plays one game and returns the number of rolls it took. */
    public static int simulateGame(int[] pattern, Random rng, int faces) {
        int[] recent = new int[pattern.length];       // the last pattern.length rolls, oldest first
        int rolls = 0;
        while (true) {
            System.arraycopy(recent, 1, recent, 0, recent.length - 1);
            recent[recent.length - 1] = rng.nextInt(faces) + 1;
            rolls++;
            if (rolls >= pattern.length && Arrays.equals(recent, pattern)) {
                return rolls;
            }
        }
    }

    public static double simulateExpectedRolls(int[] pattern, int trials, Random rng) {
        long total = 0;
        for (int t = 0; t < trials; t++) {
            total += simulateGame(pattern, rng, 6);
        }
        return (double) total / trials;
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
        int[] game1 = {5, 6};
        int[] game2 = {5, 5};

        long result1 = expectedRollsFormula(game1);
        long result2 = expectedRollsFormula(game2);
        check(1, result1 == 36, "game 1 (five then six), formula | Expected: 36, Got: " + result1);
        check(2, result2 == 42, "game 2 (five then five), formula | Expected: 42, Got: " + result2);

        Fraction exact1 = expectedRollsExact(game1);
        Fraction exact2 = expectedRollsExact(game2);
        check(3, exact1.equals(Fraction.of(36, 1)) && exact2.equals(Fraction.of(42, 1)),
                "exact automaton solve agrees: 36 and 42 | Got: " + exact1 + ", " + exact2);

        int[][] others = {{1}, {1, 2}, {1, 1}, {1, 2, 1}, {3, 3, 3}, {1, 2, 3}, {2, 1, 2, 1}, {4, 4, 5}};
        boolean ok = true;
        for (int[] p : others) {
            ok &= Fraction.of(expectedRollsFormula(p), 1).equals(expectedRollsExact(p));
        }
        check(4, ok, "formula equals the exact solver on 8 other patterns, incl. overlapping ones");

        check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it");

        // Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
        check(6, expectedRollsFormula(3) == 6, "one specific face: 6 rolls");

        // Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
        Random rng = new Random(2026);
        double sim1 = simulateExpectedRolls(game1, 30000, rng);
        double sim2 = simulateExpectedRolls(game2, 30000, rng);
        ok = Math.abs(sim1 - 36) < 1.5 && Math.abs(sim2 - 42) < 1.5 && sim1 < sim2;
        check(7, ok, "seeded simulation (30000 games each) is near 36 and 42 | Got: "
                + String.format("%.2f, %.2f", sim1, sim2));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
