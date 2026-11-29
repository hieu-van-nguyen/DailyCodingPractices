/*
 * This problem was asked by Pivotal.
 *
 * Write an algorithm that finds the total number of set bits in all integers
 * between 1 and N
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class CountSetBitsUpToN {

    private CountSetBitsUpToN() {
    }

    /**
     * Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
     * 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
     * <ul>
     * <li>each COMPLETE period contributes 2^i ones;</li>
     * <li>the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
     * first 2^i are zeros).</li>
     * </ul>
     * Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
     * 0..n and 1..n agree.
     *
     * <p>N = 0 gives 0; a negative N throws {@link IllegalArgumentException}. The total grows like
     * N * log2(N) / 2, which overflows a long for N close to 2^63, so the result is a {@link BigInteger} and N may
     * be arbitrarily large.
     *
     * <p>Time Complexity: O(log N) big-integer steps
     * <p>Space Complexity: O(1)
     */
    public static BigInteger countSetBitsUpTo(BigInteger n) {
        if (n.signum() < 0) {
            throw new IllegalArgumentException("N must not be negative");
        }
        BigInteger total = BigInteger.ZERO;
        BigInteger count = n.add(BigInteger.ONE);
        for (int bit = 0; bit < n.bitLength(); bit++) {
            BigInteger half = BigInteger.ONE.shiftLeft(bit);
            BigInteger period = half.shiftLeft(1);
            BigInteger[] quotientAndRemainder = count.divideAndRemainder(period);
            total = total.add(quotientAndRemainder[0].multiply(half))
                    .add(quotientAndRemainder[1].subtract(half).max(BigInteger.ZERO));
        }
        return total;
    }

    /**
     * Convenience overload for a long N (0 to 2^63 - 1). The total is returned as a long, so an
     * {@link ArithmeticException} is thrown when it does not fit (N above about 2^57); use the
     * {@link BigInteger} overload for such values. A negative N throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(log N)
     * <p>Space Complexity: O(1)
     */
    public static long countSetBitsUpTo(long n) {
        return countSetBitsUpTo(BigInteger.valueOf(n)).longValueExact();
    }

    /**
     * Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set bits in
     * total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are those
     * of 0..(n - 2^k).
     *
     * <p>Time Complexity: O(log N) recursion levels, one per set bit of N
     * <p>Space Complexity: O(log N)
     */
    public static BigInteger countSetBitsByRecurrence(BigInteger n) {
        if (n.signum() == 0) {
            return BigInteger.ZERO;
        }
        int k = n.bitLength() - 1;
        BigInteger power = BigInteger.ONE.shiftLeft(k);
        return BigInteger.valueOf(k).multiply(power.shiftRight(1))
                .add(n.subtract(power).add(BigInteger.ONE))
                .add(countSetBitsByRecurrence(n.subtract(power)));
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
        long[][] testCases = {{0, 0}, {1, 1}, {2, 2}, {3, 4}, {4, 5}, {7, 12}, {8, 13}, {10, 17}, {15, 32}, {16, 33}};
        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long result = countSetBitsUpTo(testCase[0]);
            check(number, result == testCase[1], "N=" + testCase[0] + " | Expected: " + testCase[1] + ", Got: " + result);
        }

        number++;
        long running = 0;
        List<Long> bad = new ArrayList<>();
        for (long n = 0; n < 70_000; n++) {
            running += Long.bitCount(n);
            if (countSetBitsUpTo(n) != running) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(),
                "every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        BigInteger two = BigInteger.TWO;
        BigInteger[] huge = {
            two.pow(20).subtract(BigInteger.ONE), two.pow(20), two.pow(40).add(BigInteger.valueOf(12345)),
            BigInteger.TEN.pow(12), BigInteger.TEN.pow(18), two.pow(64).subtract(BigInteger.ONE),
            BigInteger.valueOf(3).multiply(BigInteger.TEN.pow(30)),
        };
        List<BigInteger> badHuge = new ArrayList<>();
        for (BigInteger n : huge) {
            if (!countSetBitsUpTo(n).equals(countSetBitsByRecurrence(n))) {
                badHuge.add(n);
            }
        }
        check(number, badHuge.isEmpty(), "huge N (up to 3 * 10^30) matches the independent recurrence | Bad: " + badHuge);

        number++;
        boolean ok = true;
        for (int k = 1; k < 64; k++) {
            BigInteger expected = BigInteger.valueOf(k).multiply(two.pow(k - 1));
            ok &= countSetBitsUpTo(two.pow(k).subtract(BigInteger.ONE)).equals(expected);
        }
        check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)");

        number++;
        boolean threwLong = false;
        boolean threwBig = false;
        try {
            countSetBitsUpTo(-1L);
        } catch (IllegalArgumentException e) {
            threwLong = true;
        }
        try {
            countSetBitsUpTo(BigInteger.valueOf(-1));
        } catch (IllegalArgumentException e) {
            threwBig = true;
        }
        check(number, threwLong && threwBig, "negative N raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
