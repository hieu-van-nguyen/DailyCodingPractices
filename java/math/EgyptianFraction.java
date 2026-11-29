/*
 * This problem was asked by Palantir.
 *
 * The ancient Egyptians used to express fractions as a sum of several terms
 * where each numerator is one. For example, 4 / 13 can be represented as
 * 1 / 4 + 1 / 18 + 1 / 468.
 *
 * Create an algorithm to turn an ordinary fraction a / b, where a < b, into
 * an Egyptian fraction.
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class EgyptianFraction {

    private EgyptianFraction() {
    }

    /**
     * Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
     * 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
     * than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
     * The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
     * 1/4 + 1/18 + 1/468.
     *
     * <p>Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 &lt; a &lt; b
     * ({@link IllegalArgumentException} otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
     *
     * <p>The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
     * {@link BigInteger}s, which are exact like Python's unbounded integers.
     *
     * <p>Time Complexity: O(a) steps, each on possibly large integers
     * <p>Space Complexity: O(a) terms
     */
    public static List<BigInteger> egyptianFraction(long a, long b) {
        if (!(0 < a && a < b)) {
            throw new IllegalArgumentException("need integers with 0 < a < b");
        }
        BigInteger numerator = BigInteger.valueOf(a);
        BigInteger denominator = BigInteger.valueOf(b);
        List<BigInteger> denominators = new ArrayList<>();
        while (numerator.signum() != 0) {
            BigInteger[] qr = denominator.divideAndRemainder(numerator);
            BigInteger d = qr[1].signum() == 0 ? qr[0] : qr[0].add(BigInteger.ONE);     // ceil(b / a), exactly
            denominators.add(d);
            BigInteger newNumerator = numerator.multiply(d).subtract(denominator);
            denominator = denominator.multiply(d);
            numerator = newNumerator;
        }
        return denominators;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Is the sum of 1/d over the denominators exactly a/b? (exact BigInteger arithmetic) */
    private static boolean sumsTo(List<BigInteger> denominators, long a, long b) {
        BigInteger num = BigInteger.ZERO;
        BigInteger den = BigInteger.ONE;
        for (BigInteger d : denominators) {
            num = num.multiply(d).add(den);
            den = den.multiply(d);
        }
        return num.multiply(BigInteger.valueOf(b)).equals(BigInteger.valueOf(a).multiply(den));
    }

    private static boolean strictlyIncreasing(List<BigInteger> denominators) {
        for (int i = 0; i < denominators.size(); i++) {
            if (denominators.get(i).compareTo(BigInteger.ONE) < 0
                    || (i > 0 && denominators.get(i - 1).compareTo(denominators.get(i)) >= 0)) {
                return false;
            }
        }
        return true;
    }

    private static List<BigInteger> list(long... values) {
        List<BigInteger> result = new ArrayList<>();
        for (long v : values) {
            result.add(BigInteger.valueOf(v));
        }
        return result;
    }

    public static void main(String[] args) {
        List<BigInteger> result = egyptianFraction(4, 13);
        check(1, result.equals(list(4, 18, 468)),
                "prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: " + result);

        long[][] testCases = {
            {1, 2}, {1, 7},                  // 1/7 is already a unit fraction
            {2, 3}, {3, 4}, {6, 7},
            {2, 4},                          // not in lowest terms
            {5, 6}, {7, 15},
        };
        List<List<BigInteger>> expecteds = List.of(list(2), list(7), list(2, 6), list(2, 4), list(2, 3, 42), list(2),
                list(2, 3), list(3, 8, 120));
        int number = 1;
        for (int i = 0; i < testCases.length; i++) {
            number++;
            result = egyptianFraction(testCases[i][0], testCases[i][1]);
            check(number, result.equals(expecteds.get(i)), testCases[i][0] + "/" + testCases[i][1]
                    + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        number++;
        result = egyptianFraction(5, 121);
        boolean ok = sumsTo(result, 5, 121) && strictlyIncreasing(result) && result.size() > 3;
        check(number, ok, "5/121 needs huge denominators; the exact sum still matches | Largest denominator has "
                + result.get(result.size() - 1).toString().length() + " digits");

        number++;
        List<String> bad = new ArrayList<>();
        for (int b = 2; b < 80; b++) {
            for (int a = 1; a < b; a++) {
                List<BigInteger> denominators = egyptianFraction(a, b);
                if (!sumsTo(denominators, a, b) || !strictlyIncreasing(denominators)) {
                    bad.add(a + "/" + b);
                }
            }
        }
        check(number, bad.isEmpty(), "every a/b with b < 80: the exact sum equals a/b and the denominators are distinct "
                + "and increasing | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        long[][] invalid = {{0, 5}, {5, 5}, {6, 5}, {-1, 3}};
        for (long[] pair : invalid) {
            number++;
            try {
                egyptianFraction(pair[0], pair[1]);
                check(number, false, pair[0] + "/" + pair[1] + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException e) {
                check(number, true, pair[0] + "/" + pair[1] + " raises IllegalArgumentException");
            }
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
