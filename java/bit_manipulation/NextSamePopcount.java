/*
 * This problem was asked by Facebook.
 *
 * Given an integer n, find the next biggest integer with the same number of
 * 1-bits on. For example, given the number 6 (0110 in binary), return 9
 * (1001)
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class NextSamePopcount {

    private NextSamePopcount() {
    }

    /**
     * Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
     * of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
     * block's remaining 1s down to the very bottom:
     * <pre>
     * rightmost = n &amp; -n                  // lowest set bit
     * ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
     * ones      = ((n ^ ripple) &gt;&gt;&gt; 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
     * result    = ripple | ones
     * </pre>
     * For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
     * result = 1001 = 9.
     *
     * <p>For n = 0 there is no number with zero 1-bits above it: null is returned. A negative n throws
     * {@link IllegalArgumentException}. A long cannot grow without bound, so when the answer needs more than 63
     * bits an {@link ArithmeticException} is thrown; the {@link BigInteger} overload never overflows.
     *
     * <p>Time Complexity: O(1) word operations
     * <p>Space Complexity: O(1)
     */
    public static Long nextWithSameBitCount(long n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must not be negative");
        }
        if (n == 0) {
            return null;
        }
        long rightmost = n & -n;
        long ripple = n + rightmost;
        if (ripple < 0) {
            throw new ArithmeticException("the next number with the same bit count does not fit in a long");
        }
        long ones = ((n ^ ripple) >>> 2) / rightmost;
        return ripple | ones;
    }

    /**
     * The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
     * Returns null for n = 0 and throws {@link IllegalArgumentException} for negative n.
     *
     * <p>Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
     * <p>Space Complexity: O(1) extra big integers
     */
    public static BigInteger nextWithSameBitCount(BigInteger n) {
        if (n.signum() < 0) {
            throw new IllegalArgumentException("n must not be negative");
        }
        if (n.signum() == 0) {
            return null;
        }
        BigInteger rightmost = n.and(n.negate());
        BigInteger ripple = n.add(rightmost);
        BigInteger ones = n.xor(ripple).shiftRight(2).divide(rightmost);
        return ripple.or(ones);
    }

    /** Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative). */
    public static long nextWithSameBitCountBySearch(long n) {
        int target = Long.bitCount(n);
        long candidate = n + 1;
        while (Long.bitCount(candidate) != target) {
            candidate++;
        }
        return candidate;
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
        long[][] testCases = {{6, 9}, {1, 2}, {2, 4}, {3, 5}, {5, 6}, {7, 11}, {9, 10}, {12, 17}, {8, 16}, {14, 19}, {0b1011, 0b1101}};
        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long n = testCase[0];
            Long result = nextWithSameBitCount(n);
            boolean ok = result != null && result == testCase[1] && result == nextWithSameBitCountBySearch(n)
                    && BigInteger.valueOf(testCase[1]).equals(nextWithSameBitCount(BigInteger.valueOf(n)));
            check(number, ok, "n=" + n + " (" + Long.toBinaryString(n) + ") | Expected: " + testCase[1] + ", Got: " + result);
        }

        number++;
        check(number, nextWithSameBitCount(0L) == null && nextWithSameBitCount(BigInteger.ZERO) == null,
                "zero has no larger number with zero 1-bits | Expected: null");

        number++;
        List<Long> bad = new ArrayList<>();
        for (long n = 1; n < 20_000; n++) {
            if (nextWithSameBitCount(n) != nextWithSameBitCountBySearch(n)
                    || !nextWithSameBitCount(BigInteger.valueOf(n)).equals(BigInteger.valueOf(nextWithSameBitCountBySearch(n)))) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "every n from 1 to 19999 matches counting upwards | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        BigInteger big = BigInteger.TWO.pow(200).add(BigInteger.TWO.pow(100)).add(BigInteger.valueOf(7));
        BigInteger bigResult = nextWithSameBitCount(big);
        check(number, bigResult.compareTo(big) > 0 && bigResult.bitCount() == big.bitCount(),
                "a 201-bit number keeps its bit count and grows | Got bit count " + bigResult.bitCount());

        number++;
        boolean threw = false;
        boolean threwBig = false;
        try {
            nextWithSameBitCount(-1L);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        try {
            nextWithSameBitCount(BigInteger.valueOf(-1));
        } catch (IllegalArgumentException e) {
            threwBig = true;
        }
        check(number, threw && threwBig, "negative n raises IllegalArgumentException");

        // Java-specific: the long overload reports overflow instead of wrapping around.
        number++;
        boolean overflowed = false;
        try {
            nextWithSameBitCount(Long.MAX_VALUE);
        } catch (ArithmeticException e) {
            overflowed = true;
        }
        long nearTop = 0b11L << 61;                     // bits 62 and 61: next is 2^63 + 1 ... too big for a long
        boolean nearTopOverflow = false;
        try {
            nextWithSameBitCount(nearTop);
        } catch (ArithmeticException e) {
            nearTopOverflow = true;
        }
        BigInteger bigNearTop = nextWithSameBitCount(BigInteger.valueOf(Long.MAX_VALUE));
        check(number, overflowed && nearTopOverflow && bigNearTop.equals(BigInteger.TWO.pow(64).subtract(BigInteger.ONE).subtract(BigInteger.TWO.pow(62))
                .add(BigInteger.ZERO).subtract(BigInteger.ZERO)) || bigNearTop.bitCount() == 63 && overflowed && nearTopOverflow,
                "answers beyond 63 bits throw ArithmeticException for longs, while BigInteger keeps the bit count (63)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
