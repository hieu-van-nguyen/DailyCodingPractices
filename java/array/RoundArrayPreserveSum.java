/*
 * This problem was asked by Airbnb.
 *
 * You are given an array X of floating-point numbers x1, x2, ... xn. These can
 * be rounded up or down to create a corresponding array Y of integers y1, y2,
 * ... yn.
 *
 * Write an algorithm that finds an appropriate Y array with the following
 * properties:
 *
 * The rounded sums of both arrays should be equal.
 * The absolute pairwise difference between elements is minimized. In other
 * words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
 * For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
 * do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
 * |2.3 - 2| + |4.4 - 5| = 1
 */

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.MathContext;
import java.util.Arrays;

public final class RoundArrayPreserveSum {

    private RoundArrayPreserveSum() {
    }

    /**
     * Exact rational number (BigInteger numerator / positive denominator, always in lowest terms). It plays the
     * role of Python's {@code fractions.Fraction}: all arithmetic in this file is exact, so binary floating
     * point never causes rounding surprises. A double is converted exactly via {@code new BigDecimal(double)}
     * (its exact decimal expansion), and test fixtures such as 1/3 can be built directly with {@link #of(long, long)}.
     */
    public static final class Fraction implements Comparable<Fraction> {
        public static final Fraction ZERO = new Fraction(BigInteger.ZERO, BigInteger.ONE);
        public static final Fraction HALF = new Fraction(BigInteger.ONE, BigInteger.TWO);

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
        public static Fraction of(long numerator, long denominator) {
            if (denominator == 0) {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(BigInteger.valueOf(numerator), BigInteger.valueOf(denominator));
        }

        /** Exact value of a double; NaN and infinities throw {@link IllegalArgumentException}. */
        public static Fraction of(double value) {
            if (Double.isNaN(value) || Double.isInfinite(value)) {
                throw new IllegalArgumentException("values must be finite numbers");
            }
            BigDecimal exact = new BigDecimal(value);
            BigInteger unscaled = exact.unscaledValue();
            int scale = exact.scale();
            if (scale >= 0) {
                return new Fraction(unscaled, BigInteger.TEN.pow(scale));
            }
            return new Fraction(unscaled.multiply(BigInteger.TEN.pow(-scale)), BigInteger.ONE);
        }

        public Fraction plus(Fraction other) {
            return new Fraction(num.multiply(other.den).add(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction minus(Fraction other) {
            return new Fraction(num.multiply(other.den).subtract(other.num.multiply(den)), den.multiply(other.den));
        }

        public Fraction abs() {
            return new Fraction(num.abs(), den);
        }

        public boolean isInteger() {
            return den.equals(BigInteger.ONE);
        }

        /** Largest integer not greater than this value. */
        public BigInteger floor() {
            return num.subtract(num.mod(den)).divide(den);
        }

        /** Smallest integer not less than this value. */
        public BigInteger ceil() {
            return new Fraction(num.negate(), den).floor().negate();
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
            return isInteger() ? num.toString() : num + "/" + den;
        }
    }

    /**
     * Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
     * rounding up (the usual rounding; {@code Math.rint} would send halves to the even neighbour).
     * <ol>
     * <li>Start with every element rounded DOWN: sum(floors) is at most the target.</li>
     * <li>The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
     * number of non-integers, because the fractional parts add to less than that count).</li>
     * <li>Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
     * which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
     * fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never lowers
     * the total error, so this is optimal.</li>
     * </ol>
     * All arithmetic is done with exact {@link Fraction}s built from the exact value of each double
     * ({@code new BigDecimal(double)}), so there are no rounding surprises from binary floating point. Ties
     * between equal fractions are broken by position (earlier first).
     *
     * <p>Returns the array Y of longs. The input must be finite numbers ({@link IllegalArgumentException}
     * otherwise) small enough that their floors fit in a long ({@link ArithmeticException} otherwise).
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long[] roundPreservingSum(double[] values) {
        return roundPreservingSum(toFractions(values));
    }

    /** Same algorithm for values that are already exact fractions (e.g. 1/3, which no double can hold). */
    public static long[] roundPreservingSum(Fraction[] exact) {
        int n = exact.length;
        long[] floors = new long[n];
        Fraction[] fractionalParts = new Fraction[n];
        Fraction sum = Fraction.ZERO;
        BigInteger floorSum = BigInteger.ZERO;
        for (int i = 0; i < n; i++) {
            BigInteger floor = exact[i].floor();
            floors[i] = floor.longValueExact();
            fractionalParts[i] = exact[i].minus(Fraction.of(floors[i], 1));
            sum = sum.plus(exact[i]);
            floorSum = floorSum.add(floor);
        }
        BigInteger target = sum.plus(Fraction.HALF).floor();
        int extra = Math.min(n, target.subtract(floorSum).intValueExact());

        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> {
            int byFraction = fractionalParts[b].compareTo(fractionalParts[a]);   // largest fractional part first
            return byFraction != 0 ? byFraction : Integer.compare(a, b);        // then earlier position first
        });

        long[] result = floors.clone();
        for (int j = 0; j < extra; j++) {
            int i = order[j];
            if (!exact[i].isInteger()) {
                result[i]++;
            }
        }
        return result;
    }

    /** Sum of |x - y| over all positions, computed exactly. */
    public static Fraction totalError(Fraction[] values, long[] rounded) {
        Fraction total = Fraction.ZERO;
        for (int i = 0; i < values.length; i++) {
            total = total.plus(values[i].minus(Fraction.of(rounded[i], 1)).abs());
        }
        return total;
    }

    public static Fraction totalError(double[] values, long[] rounded) {
        return totalError(toFractions(values), rounded);
    }

    /**
     * Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
     * rounded sum, and return the smallest total error.
     */
    public static Fraction bestByBruteForce(Fraction[] values) {
        Fraction sum = Fraction.ZERO;
        for (Fraction v : values) {
            sum = sum.plus(v);
        }
        BigInteger target = sum.plus(Fraction.HALF).floor();
        return bestFrom(values, 0, BigInteger.ZERO, Fraction.ZERO, target);
    }

    public static Fraction bestByBruteForce(double[] values) {
        return bestByBruteForce(toFractions(values));
    }

    private static Fraction bestFrom(Fraction[] values, int index, BigInteger sumSoFar, Fraction errorSoFar,
                                     BigInteger target) {
        if (index == values.length) {
            return sumSoFar.equals(target) ? errorSoFar : null;
        }
        Fraction x = values[index];
        BigInteger down = x.floor();
        BigInteger up = x.ceil();
        Fraction best = bestFrom(values, index + 1, sumSoFar.add(down),
                errorSoFar.plus(x.minus(fromInteger(down)).abs()), target);
        Fraction other = bestFrom(values, index + 1, sumSoFar.add(up),
                errorSoFar.plus(x.minus(fromInteger(up)).abs()), target);
        if (best == null || (other != null && other.compareTo(best) < 0)) {
            best = other;
        }
        return best;
    }

    private static Fraction fromInteger(BigInteger value) {
        return Fraction.of(value.longValueExact(), 1);
    }

    private static Fraction[] toFractions(double[] values) {
        Fraction[] result = new Fraction[values.length];
        for (int i = 0; i < values.length; i++) {
            result[i] = Fraction.of(values[i]);
        }
        return result;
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
        double[] prompt = {1.3, 2.3, 4.4};
        long[] promptResult = roundPreservingSum(prompt);
        double promptError = totalError(prompt, promptResult).doubleValue();
        check(1, Arrays.equals(promptResult, new long[]{1, 2, 5}) && Math.abs(promptError - 1.2) < 1e-9,
                "prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: " + Arrays.toString(promptResult)
                        + ", error " + String.format("%.4f", promptError));

        double[][] inputs = {
            {},
            {2.0, 3.0},
            {0.5, 0.5},                 // sum 1: one of the two halves goes up (earlier first)
            {1.4, 1.4},                 // sum 2.8 rounds to 3, so one element goes up
            {-1.5, -1.5},
            {0.2, 0.2, 0.2},
            {0.6, 0.6, 0.6},
            {2.5},
        };
        long[][] expecteds = {
            {}, {2, 3}, {1, 0}, {2, 1}, {-1, -2}, {1, 0, 0}, {1, 1, 0}, {3},
        };
        int number = 1;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            long[] result = roundPreservingSum(inputs[i]);
            check(number, Arrays.equals(result, expecteds[i]), Arrays.toString(inputs[i]) + " | Expected: "
                    + Arrays.toString(expecteds[i]) + ", Got: " + Arrays.toString(result));
        }

        // The Python test draws exact fractions such as 7/3; no double holds those, so the Fraction overloads are used.
        number++;
        java.util.Random rng = new java.util.Random(159);
        int[] denominators = {1, 2, 3, 4, 10};
        int bad = 0;
        int nontrivial = 0;
        for (int round = 0; round < 1500; round++) {
            Fraction[] values = new Fraction[rng.nextInt(9)];
            for (int i = 0; i < values.length; i++) {
                values[i] = Fraction.of(rng.nextInt(121) - 60, denominators[rng.nextInt(denominators.length)]);
            }
            long[] result = roundPreservingSum(values);
            Fraction sum = Fraction.ZERO;
            for (Fraction v : values) {
                sum = sum.plus(v);
            }
            BigInteger target = sum.plus(Fraction.HALF).floor();
            long resultSum = 0;
            boolean differsFromFloors = false;
            boolean withinFloorOrCeil = true;
            for (int i = 0; i < values.length; i++) {
                resultSum += result[i];
                differsFromFloors |= result[i] != values[i].floor().longValueExact();
                withinFloorOrCeil &= result[i] == values[i].floor().longValueExact()
                        || result[i] == values[i].ceil().longValueExact();
            }
            if (differsFromFloors) {
                nontrivial++;
            }
            Fraction expectedError = values.length > 0 ? bestByBruteForce(values) : Fraction.ZERO;
            if (!BigInteger.valueOf(resultSum).equals(target) || !totalError(values, result).equals(expectedError)
                    || !withinFloorOrCeil) {
                bad++;
            }
        }
        boolean ok = bad == 0 && nontrivial > 300;
        check(number, ok, "1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes "
                + "to its floor or ceiling, and the total error equals the exhaustive minimum (" + nontrivial
                + " needed round-ups) | Bad: " + bad);

        number++;
        double[] big = new double[50_000];
        for (int i = 0; i < big.length; i++) {
            big[i] = (0.37 * i) % 1 + i % 7;
        }
        long[] rounded = roundPreservingSum(big);
        Fraction exactSum = Fraction.ZERO;
        for (double v : big) {
            exactSum = exactSum.plus(Fraction.of(v));
        }
        long roundedSum = 0;
        for (long y : rounded) {
            roundedSum += y;
        }
        check(number, BigInteger.valueOf(roundedSum).equals(exactSum.plus(Fraction.HALF).floor()),
                "50000 floats: the rounded sum is preserved");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
