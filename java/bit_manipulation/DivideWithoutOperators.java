/*
 * This problem was asked by ContextLogic.
 *
 * Implement division of two positive integers without using the division,
 * multiplication, or modulus operators. Return the quotient as an integer,
 * ignoring the remainder.
 *
 * This problem was asked by Nextdoor.
 *
 * Implement integer division without using the division operator.
 *
 * Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
 *
 * For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
 *
 * Bonus: Can you do it in O(log n) time?
 *
 * (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
 * divideWithRemainder below solves the second prompt and returns the pair as a two-element array.)
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class DivideWithoutOperators {

    private DivideWithoutOperators() {
    }

    /**
     * Quotient of two positive integers, without the division, multiplication or modulus operators (and without
     * any BigInteger division method). Positive integers only, per the prompt: divisor == 0 throws
     * {@link ArithmeticException} (matching Java's own division rather than silently returning a sentinel), a
     * negative divisor throws {@link IllegalArgumentException}, and a dividend that is zero or negative gives 0.
     *
     * <p>Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
     * (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
     * still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
     * repeat on the remainder. Arbitrary sizes are supported through {@link BigInteger}.
     *
     * <p>Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
     * O(log dividend) shifts
     * <p>Space Complexity: O(1)
     */
    public static BigInteger divide(BigInteger dividend, BigInteger divisor) {
        if (divisor.signum() == 0) {
            throw new ArithmeticException("division by zero");
        }
        if (divisor.signum() < 0) {
            throw new IllegalArgumentException("divisor must be positive");
        }
        if (dividend.signum() <= 0) {
            return BigInteger.ZERO;
        }

        BigInteger quotient = BigInteger.ZERO;
        BigInteger remaining = dividend;

        while (remaining.compareTo(divisor) >= 0) {
            BigInteger chunk = divisor;
            BigInteger multiple = BigInteger.ONE;
            while (chunk.shiftLeft(1).compareTo(remaining) <= 0) {
                chunk = chunk.shiftLeft(1);
                multiple = multiple.shiftLeft(1);
            }
            remaining = remaining.subtract(chunk);
            quotient = quotient.add(multiple);
        }

        return quotient;
    }

    /**
     * Same algorithm on longs (same validation as the {@link BigInteger} overload). The doubling step stays in
     * range because the chunk is only doubled while the doubled value is still at most the remaining dividend,
     * which is at most Long.MAX_VALUE; the overflow check is written as a subtraction-free comparison on the
     * unsigned shifted value.
     *
     * <p>Time Complexity: O(log(dividend) ^ 2)
     * <p>Space Complexity: O(1)
     */
    public static long divide(long dividend, long divisor) {
        if (divisor == 0) {
            throw new ArithmeticException("division by zero");
        }
        if (divisor < 0) {
            throw new IllegalArgumentException("divisor must be positive");
        }
        if (dividend <= 0) {
            return 0;
        }

        long quotient = 0;
        long remaining = dividend;

        while (remaining >= divisor) {
            long chunk = divisor;
            long multiple = 1;
            // chunk <= remaining <= Long.MAX_VALUE, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
            while (Long.compareUnsigned(chunk << 1, remaining) <= 0 && (chunk << 1) > 0) {
                chunk <<= 1;
                multiple <<= 1;
            }
            remaining -= chunk;
            quotient += multiple;
        }

        return quotient;
    }

    /**
     * Returns {quotient, remainder} for non-negative integers without using /, * or %, in O(log n) steps: binary
     * long division. Walk the bits of the dividend from the most significant down; shift the running remainder
     * left, bring in the next bit, and whenever it is at least the divisor subtract it and set that bit of the
     * quotient. That is exactly school long division in base 2, one step per bit. Only shifts, comparisons,
     * additions and subtractions are used.
     *
     * <p>divisor == 0 throws {@link ArithmeticException}; a negative dividend or divisor throws
     * {@link IllegalArgumentException}. (Python's extra type checks for float and bool arguments have no Java
     * counterpart: the parameter types already rule them out.)
     *
     * <p>Time Complexity: O(log dividend)
     * <p>Space Complexity: O(1)
     */
    public static BigInteger[] divideWithRemainder(BigInteger dividend, BigInteger divisor) {
        if (dividend.signum() < 0 || divisor.signum() < 0) {
            throw new IllegalArgumentException("dividend and divisor must be non-negative integers");
        }
        if (divisor.signum() == 0) {
            throw new ArithmeticException("division by zero");
        }
        BigInteger quotient = BigInteger.ZERO;
        BigInteger remainder = BigInteger.ZERO;
        for (int bit = dividend.bitLength() - 1; bit >= 0; bit--) {
            remainder = remainder.shiftLeft(1);
            if (dividend.testBit(bit)) {
                remainder = remainder.setBit(0);
            }
            if (remainder.compareTo(divisor) >= 0) {
                remainder = remainder.subtract(divisor);
                quotient = quotient.setBit(bit);
            }
        }
        return new BigInteger[]{quotient, remainder};
    }

    /**
     * Same algorithm on longs, returning {quotient, remainder}. The running remainder is always below the
     * divisor before the shift, so it stays below 2^64 and is compared unsigned.
     *
     * <p>Time Complexity: O(log dividend)
     * <p>Space Complexity: O(1)
     */
    public static long[] divideWithRemainder(long dividend, long divisor) {
        if (dividend < 0 || divisor < 0) {
            throw new IllegalArgumentException("dividend and divisor must be non-negative integers");
        }
        if (divisor == 0) {
            throw new ArithmeticException("division by zero");
        }
        long quotient = 0;
        long remainder = 0;
        for (int bit = 63 - Long.numberOfLeadingZeros(dividend); bit >= 0; bit--) {
            remainder = (remainder << 1) | ((dividend >>> bit) & 1);
            if (Long.compareUnsigned(remainder, divisor) >= 0) {
                remainder -= divisor;
                quotient |= 1L << bit;
            }
        }
        return new long[]{quotient, remainder};
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static BigInteger big(String value) {
        return new BigInteger(value);
    }

    private static BigInteger[] pair(BigInteger a, BigInteger b) {
        return new BigInteger[]{a, b};
    }

    public static void main(String[] args) {
        long[][] testCases = {
            {10, 2, 5},
            {7, 2, 3},
            {1, 1, 1},
            {0, 5, 0},
            {3, 10, 0},      // dividend < divisor -> 0
            {100, 3, 33},
            {1000000, 7, 142857},
        };

        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long result = divide(testCase[0], testCase[1]);
            check(number, result == testCase[2] && divide(BigInteger.valueOf(testCase[0]), BigInteger.valueOf(testCase[1]))
                    .equals(BigInteger.valueOf(testCase[2])),
                    "divide(" + testCase[0] + ", " + testCase[1] + ") | Expected: " + testCase[2] + ", Got: " + result);
        }

        // Division by zero raises, matching Java's own division semantics.
        number++;
        boolean threw = false;
        try {
            divide(5, 0);
        } catch (ArithmeticException e) {
            threw = true;
        }
        try {
            divide(BigInteger.valueOf(5), BigInteger.ZERO);
            threw = false;
        } catch (ArithmeticException e) {
            // expected for both overloads
        }
        check(number, threw, "divide(5, 0) raises ArithmeticException");

        // --- second prompt: quotient AND remainder in O(log n) ---
        number++;
        long[] second = divideWithRemainder(10, 3);
        check(number, Arrays.equals(second, new long[]{3, 1}), "second prompt: divide(10, 3) -> (3, 1) | Got: " + Arrays.toString(second));

        number++;
        BigInteger twoTo64 = BigInteger.TWO.pow(64);
        BigInteger thirty = big("1000000000000000000000000000007");
        BigInteger fifteen = BigInteger.TEN.pow(15);
        Object[][] cases = {
            {BigInteger.ZERO, BigInteger.valueOf(5), pair(BigInteger.ZERO, BigInteger.ZERO)},
            {BigInteger.valueOf(3), BigInteger.TEN, pair(BigInteger.ZERO, BigInteger.valueOf(3))},
            {BigInteger.valueOf(7), BigInteger.valueOf(7), pair(BigInteger.ONE, BigInteger.ZERO)},
            {BigInteger.ONE, BigInteger.ONE, pair(BigInteger.ONE, BigInteger.ZERO)},
            {BigInteger.valueOf(100), BigInteger.ONE, pair(BigInteger.valueOf(100), BigInteger.ZERO)},
            {twoTo64, BigInteger.valueOf(3), twoTo64.divideAndRemainder(BigInteger.valueOf(3))},
            {thirty, fifteen, thirty.divideAndRemainder(fifteen)},
        };
        boolean ok = true;
        for (Object[] c : cases) {
            ok &= Arrays.equals(divideWithRemainder((BigInteger) c[0], (BigInteger) c[1]), (BigInteger[]) c[2]);
        }
        long[] longCase = divideWithRemainder(Long.MAX_VALUE, 1_000_003);
        ok &= longCase[0] == Long.MAX_VALUE / 1_000_003 && longCase[1] == Long.MAX_VALUE % 1_000_003;
        check(number, ok, "zero, dividend below divisor, equal values, huge integers");

        number++;
        int errors = 0;
        try {
            divideWithRemainder(5, 0);
        } catch (ArithmeticException e) {
            errors++;
        }
        try {
            divideWithRemainder(-5, 2);
        } catch (IllegalArgumentException e) {
            errors++;
        }
        try {
            divideWithRemainder(5, -2);
        } catch (IllegalArgumentException e) {
            errors++;
        }
        try {
            divideWithRemainder(BigInteger.valueOf(-5), BigInteger.TWO);
        } catch (IllegalArgumentException e) {
            errors++;
        }
        try {
            divideWithRemainder(BigInteger.valueOf(5), BigInteger.ZERO);
        } catch (ArithmeticException e) {
            errors++;
        }
        check(number, errors == 5, "zero divisor raises ArithmeticException; negative arguments raise IllegalArgumentException");

        number++;
        Random rng = new Random(380);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 5000; round++) {
            BigInteger a = new BigInteger(1 + rng.nextInt(133), rng);
            BigInteger b = new BigInteger(1 + rng.nextInt(66), rng).add(BigInteger.ONE);
            BigInteger[] expected = a.divideAndRemainder(b);
            if (!Arrays.equals(divideWithRemainder(a, b), expected) || !divide(a, b).equals(expected[0])) {
                bad.add(a + "/" + b);
            }
        }
        check(number, bad.isEmpty(),
                "5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: "
                        + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
