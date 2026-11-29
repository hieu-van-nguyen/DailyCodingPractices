/*
 * This problem was asked by Stripe.
 *
 * Given an integer n, return the length of the longest consecutive run of
 * 1s in its binary representation.
 *
 * For example, given 156, you should return 3
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class LongestRunOfOnes {

    private LongestRunOfOnes() {
    }

    /**
     * 156 is 10011100 in binary. The trick: {@code n & (n << 1)} shortens every run of 1s by one, because each 1
     * survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
     * many rounds as the longest run is long, with no per-bit scanning.
     *
     * <p>Supports every non-negative long. A negative n throws {@link IllegalArgumentException} (Python integers
     * have no fixed width, so a negative number's binary form is infinite; Java's two's complement form would
     * give a different, width-dependent answer). Use the {@link BigInteger} overload for larger values.
     *
     * <p>Time Complexity: O(L) for a longest run of length L, at most O(log n)
     * <p>Space Complexity: O(1)
     */
    public static int longestRunOfOnes(long n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }

        int rounds = 0;
        while (n != 0) {
            n &= n << 1;
            rounds++;
        }
        return rounds;
    }

    /** The same algorithm for arbitrarily large non-negative integers. */
    public static int longestRunOfOnes(BigInteger n) {
        if (n.signum() < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }

        int rounds = 0;
        while (n.signum() != 0) {
            n = n.and(n.shiftLeft(1));
            rounds++;
        }
        return rounds;
    }

    /** Independent oracle: walk the bits, tracking the current and best run (n must be non-negative). */
    public static int longestRunOfOnesByScanning(long n) {
        int best = 0;
        int current = 0;
        while (n != 0) {
            if ((n & 1) != 0) {
                current++;
                best = Math.max(best, current);
            } else {
                current = 0;
            }
            n >>>= 1;
        }
        return best;
    }

    /** Independent oracle for {@link BigInteger} values (n must be non-negative). */
    public static int longestRunOfOnesByScanning(BigInteger n) {
        int best = 0;
        int current = 0;
        for (int bit = 0; bit < n.bitLength(); bit++) {
            if (n.testBit(bit)) {
                current++;
                best = Math.max(best, current);
            } else {
                current = 0;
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

    public static void main(String[] args) {
        long[][] testCases = {
            {156, 3},          // 10011100
            {0, 0},
            {1, 1},
            {2, 1},            // 10
            {7, 3},
            {8, 1},
            {255, 8},
            {256, 1},
            {0b1011101111L, 4},
            {0b110111011111L, 5},
        };

        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long n = testCase[0];
            int result = longestRunOfOnes(n);
            check(number, result == testCase[1] && longestRunOfOnes(BigInteger.valueOf(n)) == result,
                    "n=" + n + " (" + Long.toBinaryString(n) + ") | Expected: " + testCase[1] + ", Got: " + result);
        }

        number++;
        BigInteger hundredOnes = BigInteger.ONE.shiftLeft(100).subtract(BigInteger.ONE);   // one hundred 1s
        int hundredResult = longestRunOfOnes(hundredOnes);
        check(number, hundredResult == 100 && longestRunOfOnesByScanning(hundredOnes) == 100,
                "n=2^100-1 (one hundred 1s, BigInteger overload) | Expected: 100, Got: " + hundredResult);

        number++;
        List<Long> bad = new ArrayList<>();
        for (long n = 0; n < 50000; n++) {
            if (longestRunOfOnes(n) != longestRunOfOnesByScanning(n)
                    || longestRunOfOnes(BigInteger.valueOf(n)) != longestRunOfOnesByScanning(BigInteger.valueOf(n))) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "0..49999 match the bit-scanning oracle | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        boolean threw = false;
        boolean threwBig = false;
        try {
            longestRunOfOnes(-1L);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        try {
            longestRunOfOnes(BigInteger.valueOf(-1));
        } catch (IllegalArgumentException e) {
            threwBig = true;
        }
        check(number, threw && threwBig, "negative input raises IllegalArgumentException");

        // Java-specific: the full 63-bit range of long, where a naive left shift could lose the top bit.
        number++;
        check(number, longestRunOfOnes(Long.MAX_VALUE) == 63 && longestRunOfOnes(1L << 62) == 1
                && longestRunOfOnes(Long.MAX_VALUE - (1L << 31)) == 31,
                "Long.MAX_VALUE has a run of 63; a hole at bit 31 leaves 31");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
