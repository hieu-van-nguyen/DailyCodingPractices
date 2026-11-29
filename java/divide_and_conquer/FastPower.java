/*
 * This problem was asked by Google.
 *
 * Implement integer exponentiation. That is, implement the pow(x, y)
 * function, where x and y are integers and returns x^y.
 *
 * Do this faster than the naive method of repeated multiplication.
 *
 * For example, pow(2, 10) should return 1024.
 */

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.MathContext;
import java.util.Random;

public final class FastPower {

    private FastPower() {
    }

    /**
     * Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
     * exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
     * result is a {@link BigInteger} (exact for any size). A negative exponent is not an integer result; use
     * {@link #fastPowDouble(long, long)} for that case ({@link IllegalArgumentException} here).
     *
     * <p>Time Complexity: O(log y) multiplications
     * <p>Space Complexity: O(log y) recursion depth
     */
    public static BigInteger fastPow(BigInteger x, long y) {
        if (y < 0) {
            throw new IllegalArgumentException("negative exponent has no integer result; use fastPowDouble");
        }
        if (y == 0) {
            return BigInteger.ONE;
        }
        BigInteger half = fastPow(x, y / 2);
        if (y % 2 == 0) {
            return half.multiply(half);
        }
        return half.multiply(half).multiply(x);
    }

    /**
     * Same as {@link #fastPow(BigInteger, long)} for long arguments, but a negative exponent is handled by computing
     * the positive-exponent result and inverting it (1 / x^|y|), which gives a double, the only sensible meaning for
     * integer x and negative integer y. For a non-negative exponent the exact integer is converted to double, so
     * only values below 2^53 stay exact there (use the BigInteger overload for exact big results). 0 raised to a
     * negative exponent throws {@link ArithmeticException} (Python's ZeroDivisionError); a reciprocal too small
     * for a double becomes 0.0.
     *
     * <p>Time Complexity: O(log |y|) multiplications
     * <p>Space Complexity: O(log |y|) recursion depth
     */
    public static double fastPowDouble(long x, long y) {
        BigInteger bx = BigInteger.valueOf(x);
        if (y >= 0) {
            return fastPow(bx, y).doubleValue();
        }
        BigInteger positive = fastPow(bx, Math.negateExact(y));
        if (positive.signum() == 0) {
            throw new ArithmeticException("0 cannot be raised to a negative power");
        }
        return BigDecimal.ONE.divide(new BigDecimal(positive), MathContext.DECIMAL128).doubleValue();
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
        long[][] intCases = {
            {2, 10, 1024},
            {2, 0, 1},
            {5, 1, 5},
            {3, 4, 81},
            {-2, 3, -8},
            {-2, 2, 4},
            {0, 5, 0},
        };
        int number = 0;
        for (int i = 0; i < intCases.length; i++) {
            number++;
            if (i == 4) {
                // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
                double result = fastPowDouble(2, -2);
                check(number, result == 0.25, "fastPow(2, -2) | Expected: 0.25, Got: " + result);
                number++;
            }
            long x = intCases[i][0];
            long y = intCases[i][1];
            BigInteger result = fastPow(BigInteger.valueOf(x), y);
            check(number, result.equals(BigInteger.valueOf(intCases[i][2])),
                    "fastPow(" + x + ", " + y + ") | Expected: " + intCases[i][2] + ", Got: " + result);
        }

        number++;
        BigInteger twoTo1000 = fastPow(BigInteger.TWO, 1000);
        check(number, twoTo1000.equals(BigInteger.ONE.shiftLeft(1000)) && fastPow(BigInteger.valueOf(-3), 777)
                .equals(BigInteger.valueOf(-3).pow(777)), "huge results are exact (2^1000, (-3)^777), as with Python ints");

        number++;
        boolean zeroOk = fastPow(BigInteger.ZERO, 0).equals(BigInteger.ONE);
        boolean errors = false;
        try {
            fastPowDouble(0, -1);
        } catch (ArithmeticException e) {
            errors = true;
        }
        boolean negativeIntegerRejected = false;
        try {
            fastPow(BigInteger.TWO, -1);
        } catch (IllegalArgumentException e) {
            negativeIntegerRejected = true;
        }
        check(number, zeroOk && errors && negativeIntegerRejected,
                "edge cases: 0^0 is 1, 0^-1 throws ArithmeticException, the integer API rejects negative exponents");

        number++;
        Random rng = new Random(2468);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            long x = rng.nextInt(41) - 20;
            long y = rng.nextInt(60);
            if (!fastPow(BigInteger.valueOf(x), y).equals(BigInteger.valueOf(x).pow((int) y))) {
                bad++;
            }
            if (x != 0 && y > 0) {
                double reciprocal = fastPowDouble(x, -y);
                double expected = 1.0 / BigInteger.valueOf(x).pow((int) y).doubleValue();
                if (Math.abs(reciprocal - expected) > Math.abs(expected) * 1e-12) {
                    bad++;
                }
            }
        }
        check(number, bad == 0, "2000 seeded random bases/exponents match BigInteger.pow and the reciprocal for negative exponents | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
