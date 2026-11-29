/*
 * This problem was asked by Oracle.
 *
 * We say a number is sparse if there are no adjacent ones in its binary
 * representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
 * For a given input N, find the smallest sparse number greater than or equal
 * to N.
 *
 * Do this in faster than O(N log N) time
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class NextSparseNumber {

    private NextSparseNumber() {
    }

    /**
     * Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
     * 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
     * carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
     * clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
     * up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
     * log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
     *
     * <p>A negative n throws {@link IllegalArgumentException}. The largest sparse long is 0x5555555555555555, so
     * for n above that the answer (2^63) does not fit and an {@link ArithmeticException} is thrown; the
     * {@link BigInteger} overload has no such limit.
     *
     * <p>Time Complexity: O(log^2 n)
     * <p>Space Complexity: O(1)
     */
    public static long nextSparse(long n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }

        while (true) {
            long pair = n & (n >> 1);               // bit i is set where bits i and i + 1 are both 1
            if (pair == 0) {
                return n;
            }
            int i = 63 - Long.numberOfLeadingZeros(pair);        // highest such position
            int shift = i + 2;
            long next = ((n >> shift) + 1) << shift;
            if (next < 0) {
                throw new ArithmeticException("the next sparse number does not fit in a long");
            }
            n = next;
        }
    }

    /** The same algorithm for arbitrarily large non-negative integers. */
    public static BigInteger nextSparse(BigInteger n) {
        if (n.signum() < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }

        while (true) {
            BigInteger pair = n.and(n.shiftRight(1));
            if (pair.signum() == 0) {
                return n;
            }
            int shift = pair.bitLength() + 1;                  // highest position i is bitLength - 1, shift = i + 2
            n = n.shiftRight(shift).add(BigInteger.ONE).shiftLeft(shift);
        }
    }

    public static boolean isSparse(long n) {
        return (n & (n >> 1)) == 0;
    }

    public static boolean isSparse(BigInteger n) {
        return n.and(n.shiftRight(1)).signum() == 0;
    }

    /** Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid). */
    public static long nextSparseBruteForce(long n) {
        while (Long.toBinaryString(n).contains("11")) {        // "11" occurs in the text of the binary form
            n++;
        }
        return n;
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
            {21, 21},            // 10101 already sparse
            {22, 32},            // 10110 -> next sparse is 100000
            {0, 0},
            {1, 1},
            {2, 2},
            {3, 4},              // 11 -> 100
            {6, 8},              // 110 -> 1000
            {11, 16},            // 1011
            {12, 16},            // 1100
            {38, 40},            // 100110 -> 101000
            {44, 64},            // 101100 -> 1000000 (the carry makes a new 11 on the way)
            {1L << 40, 1L << 40},
            {(1L << 40) - 1, 1L << 40},   // forty 1s
        };

        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long result = nextSparse(testCase[0]);
            BigInteger bigResult = nextSparse(BigInteger.valueOf(testCase[0]));
            check(number, result == testCase[1] && isSparse(result) && bigResult.equals(BigInteger.valueOf(testCase[1])),
                    "n=" + testCase[0] + " | Expected: " + testCase[1] + ", Got: " + result);
        }

        number++;
        List<Long> bad = new ArrayList<>();
        for (long n = 0; n < 40000; n++) {
            if (nextSparse(n) != nextSparseBruteForce(n) || !nextSparse(BigInteger.valueOf(n)).equals(BigInteger.valueOf(nextSparseBruteForce(n)))) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "0..39999 match the incrementing oracle | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        BigInteger big = BigInteger.ONE.shiftLeft(200).subtract(BigInteger.ONE);
        BigInteger result = nextSparse(big);
        check(number, result.equals(BigInteger.ONE.shiftLeft(200)) && isSparse(result),
                "a 200-bit input is handled instantly without scanning");

        number++;
        boolean threw = false;
        boolean threwBig = false;
        try {
            nextSparse(-1L);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        try {
            nextSparse(BigInteger.valueOf(-1));
        } catch (IllegalArgumentException e) {
            threwBig = true;
        }
        check(number, threw && threwBig, "negative input raises IllegalArgumentException");

        // Java-specific: the long overload stops at the largest sparse long and reports overflow beyond it.
        number++;
        long largestSparse = 0x5555555555555555L;
        boolean overflowed = false;
        try {
            nextSparse(largestSparse + 1);
        } catch (ArithmeticException e) {
            overflowed = true;
        }
        BigInteger beyond = nextSparse(BigInteger.valueOf(largestSparse + 1));
        check(number, nextSparse(largestSparse) == largestSparse && overflowed && beyond.equals(BigInteger.ONE.shiftLeft(63)),
                "0x5555555555555555 is its own answer; one more needs 2^63, which throws ArithmeticException for longs");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
