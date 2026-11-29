/*
 * This problem was asked by Zillow.
 *
 * Let's define a "sevenish" number to be one which is either a power of 7,
 * or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
 * 8, 49, and so on. Create an algorithm to find the nth sevenish number
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class SevenishNumbers {

    private SevenishNumbers() {
    }

    /**
     * Sevenish numbers are exactly the numbers whose base-7 digits are all 0 or 1, and they are ordered like
     * binary numbers: choosing which powers of 7 to include is choosing a subset, and subsets of
     * {7^0, 7^1, ...} sorted by sum are in the same order as the binary numbers that mark them. So the nth
     * sevenish number is the binary representation of n reread in base 7: n = 3 is 11 in binary, which gives
     * 7 + 1 = 8; n = 4 is 100 and gives 49.
     *
     * <p>Counting starts at 1 (the first sevenish number is 1 = 7^0). Throws {@link IllegalArgumentException}
     * for n &lt; 1. The result is a BigInteger because it grows like n^2.8 (about 7^63 for a 63-bit n); n itself
     * may be any BigInteger.
     *
     * <p>Time Complexity: O(log n) multiplications
     * <p>Space Complexity: O(1) extra big numbers
     */
    public static BigInteger nthSevenish(BigInteger n) {
        if (n.signum() < 1) {
            throw new IllegalArgumentException("n must be at least 1");
        }
        BigInteger result = BigInteger.ZERO;
        BigInteger power = BigInteger.ONE;
        BigInteger seven = BigInteger.valueOf(7);
        for (int bit = 0; bit < n.bitLength(); bit++) {
            if (n.testBit(bit)) {
                result = result.add(power);
            }
            power = power.multiply(seven);
        }
        return result;
    }

    public static BigInteger nthSevenish(long n) {
        return nthSevenish(BigInteger.valueOf(n));
    }

    /** Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1. */
    public static List<Long> sevenishNumbersBruteForce(int count) {
        List<Long> found = new ArrayList<>();
        long candidate = 0;
        while (found.size() < count) {
            candidate++;
            boolean allZeroOrOne = true;
            for (long rest = candidate; rest > 0; rest /= 7) {
                if (rest % 7 > 1) {
                    allZeroOrOne = false;
                    break;
                }
            }
            if (allZeroOrOne) {
                found.add(candidate);
            }
        }
        return found;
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
        long[][] testCases = {{1, 1}, {2, 7}, {3, 8}, {4, 49}, {5, 50}, {6, 56}, {7, 57}, {8, 343}};
        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            BigInteger result = nthSevenish(testCase[0]);
            check(number, result.equals(BigInteger.valueOf(testCase[1])), "n=" + testCase[0] + " | Expected: "
                    + testCase[1] + ", Got: " + result);
        }

        number++;
        List<Long> expected = sevenishNumbersBruteForce(100);
        List<Long> result = new ArrayList<>();
        for (int n = 1; n <= 100; n++) {
            result.add(nthSevenish(n).longValueExact());
        }
        String mismatch = "none";
        for (int i = 0; i < 100; i++) {
            if (!result.get(i).equals(expected.get(i))) {
                mismatch = "(" + result.get(i) + ", " + expected.get(i) + ")";
                break;
            }
        }
        check(number, result.equals(expected), "the first 100 match a scan of the integers | First mismatch: " + mismatch);

        number++;
        BigInteger sixtyOnes = BigInteger.valueOf(7).pow(60).subtract(BigInteger.ONE).divide(BigInteger.valueOf(6));
        check(number, nthSevenish(BigInteger.TWO.pow(60).subtract(BigInteger.ONE)).equals(sixtyOnes),
                "n = 2^60 - 1 is the sum of the first 60 powers of 7");

        number++;
        try {
            nthSevenish(0);
            check(number, false, "n = 0 | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "n = 0 raises IllegalArgumentException");
        }

        // Java-specific: the largest long n still works (result needs BigInteger) and negative n is rejected too.
        number++;
        boolean negativeRejected = false;
        try {
            nthSevenish(-5);
        } catch (IllegalArgumentException e) {
            negativeRejected = true;
        }
        BigInteger sixtyThreeOnes = BigInteger.valueOf(7).pow(63).subtract(BigInteger.ONE).divide(BigInteger.valueOf(6));
        check(number, negativeRejected && nthSevenish(Long.MAX_VALUE).equals(sixtyThreeOnes),
                "n = -5 is rejected; n = Long.MAX_VALUE (63 one-bits) gives the sum of the first 63 powers of 7");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
