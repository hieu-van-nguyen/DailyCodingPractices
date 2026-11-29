/*
 * This problem was asked by Yahoo.
 *
 * Write a function that returns the bitwise AND of all integers between M and
 * N, inclusive.
 */

import java.math.BigInteger;
import java.util.Random;

public final class RangeBitwiseAnd {

    private RangeBitwiseAnd() {
    }

    /**
     * Returns the bitwise AND of all integers from m to n inclusive.
     *
     * <p>Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some
     * number in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary
     * (the lower bits all flip somewhere between them, and the first differing bit position forces everything
     * below it to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal,
     * then put the zeros back.
     *
     * <p>Needs 0 &lt;= M &lt;= N (otherwise {@link IllegalArgumentException}). Supported range: any non-negative
     * {@code long}; see {@link #rangeBitwiseAnd(BigInteger, BigInteger)} for arbitrarily large integers. Never
     * loops over the range itself.
     *
     * <p>Time Complexity: O(log N)
     * <p>Space Complexity: O(1)
     */
    public static long rangeBitwiseAnd(long m, long n) {
        if (m < 0 || m > n) {
            throw new IllegalArgumentException("need 0 <= M <= N");
        }
        int shift = 0;
        while (m != n) {
            m >>= 1;
            n >>= 1;
            shift++;
        }
        return m << shift;
    }

    /**
     * Same as {@link #rangeBitwiseAnd(long, long)} for arbitrarily large non-negative integers (the Python version
     * works on unbounded integers).
     *
     * <p>Time Complexity: O(log N)
     * <p>Space Complexity: O(1) extra big-integer temporaries
     */
    public static BigInteger rangeBitwiseAnd(BigInteger m, BigInteger n) {
        if (m.signum() < 0 || m.compareTo(n) > 0) {
            throw new IllegalArgumentException("need 0 <= M <= N");
        }
        int shift = 0;
        while (!m.equals(n)) {
            m = m.shiftRight(1);
            n = n.shiftRight(1);
            shift++;
        }
        return m.shiftLeft(shift);
    }

    /**
     * Independent method: Brian Kernighan's trick n &amp; (n - 1) clears the lowest set bit; clearing the lowest
     * set bits of N until it is no longer above M leaves exactly the common prefix.
     *
     * <p>Supported range: non-negative {@code long}.
     */
    public static long rangeBitwiseAndKernighan(long m, long n) {
        if (m < 0 || m > n) {
            throw new IllegalArgumentException("need 0 <= M <= N");
        }
        while (n > m) {
            n &= n - 1;
        }
        return n;
    }

    /** {@link BigInteger} variant of {@link #rangeBitwiseAndKernighan(long, long)}. */
    public static BigInteger rangeBitwiseAndKernighan(BigInteger m, BigInteger n) {
        if (m.signum() < 0 || m.compareTo(n) > 0) {
            throw new IllegalArgumentException("need 0 <= M <= N");
        }
        while (n.compareTo(m) > 0) {
            n = n.and(n.subtract(BigInteger.ONE));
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

    private static BigInteger big(long v) {
        return BigInteger.valueOf(v);
    }

    private static BigInteger pow2(int e) {
        return BigInteger.ONE.shiftLeft(e);
    }

    private static long direct(long m, long n) {
        long acc = m;
        for (long v = m + 1; v <= n; v++) {
            acc &= v;
        }
        return acc;
    }

    private static BigInteger directBig(BigInteger m, BigInteger n) {
        BigInteger acc = m;
        for (BigInteger v = m.add(BigInteger.ONE); v.compareTo(n) <= 0; v = v.add(BigInteger.ONE)) {
            acc = acc.and(v);
        }
        return acc;
    }

    public static void main(String[] args) {
        long[][] ranges = {{5, 7}, {0, 0}, {5, 5}, {12, 15}, {1, 2}, {6, 7}, {26, 30}, {0, 1000}, {8, 15}, {8, 16}};
        long[] expected = {4, 0, 5, 12, 0, 6, 24, 0, 8, 0};
        int number = 0;
        for (int i = 0; i < ranges.length; i++) {
            number++;
            long m = ranges[i][0];
            long n = ranges[i][1];
            long result = rangeBitwiseAnd(m, n);
            check(number, result == expected[i], "M=" + m + ", N=" + n + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        String firstBad = null;
        for (long m = 0; m < 130 && firstBad == null; m++) {
            for (long n = m; n < 140; n++) {
                if (rangeBitwiseAnd(m, n) != direct(m, n)) {
                    firstBad = "(" + m + ", " + n + ")";
                    break;
                }
            }
        }
        check(number, firstBad == null,
                "every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: " + firstBad);

        number++;
        Random rng = new Random(130);
        int bad = 0;
        for (int round = 0; round < 600; round++) {
            BigInteger m = new BigInteger(1 + rng.nextInt(80), rng);
            BigInteger n = m.add(new BigInteger(rng.nextInt(81), rng));
            BigInteger result = rangeBitwiseAnd(m, n);
            boolean ok = result.equals(rangeBitwiseAndKernighan(m, n));
            if (ok && n.subtract(m).compareTo(big(2000)) <= 0) {
                ok = directBig(m, n).equals(result);
            }
            if (!ok) {
                bad++;
            }
        }
        check(number, bad == 0, "600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, "
                + "and equals the direct AND when the range is short | Bad: " + bad);

        number++;
        boolean huge = rangeBitwiseAnd(pow2(70).add(big(5)), pow2(70).add(big(9))).equals(pow2(70))
                && rangeBitwiseAnd(pow2(70).add(big(4)), pow2(70).add(big(5))).equals(pow2(70).add(big(4)))
                && rangeBitwiseAnd(pow2(62).subtract(big(3)), pow2(62).add(big(9))).signum() == 0
                && rangeBitwiseAnd(pow2(100), pow2(100)).equals(pow2(100))
                && rangeBitwiseAnd(BigInteger.ONE, BigInteger.TEN.pow(30)).signum() == 0;
        check(number, huge, "huge ranges that cannot be looped over: a shared prefix survives, "
                + "a range crossing a power of two gives 0");

        number++;
        long[][] badInputs = {{5, 3}, {-1, 4}, {-5, -2}};
        int accepted = 0;
        for (long[] args2 : badInputs) {
            try {
                rangeBitwiseAnd(args2[0], args2[1]);
                accepted++;
            } catch (IllegalArgumentException expectedException) {
                // expected
            }
            try {
                rangeBitwiseAnd(big(args2[0]), big(args2[1]));
                accepted++;
            } catch (IllegalArgumentException expectedException) {
                // expected
            }
        }
        check(number, accepted == 0, "M > N and negative inputs raise IllegalArgumentException (long and BigInteger) | Accepted: "
                + accepted);

        number++;
        long top = Long.MAX_VALUE;
        check(number, rangeBitwiseAnd(top - 3, top) == top - 3 && rangeBitwiseAnd(top - 4, top) == top - 7
                        && rangeBitwiseAnd(1L << 62, top) == 1L << 62 && rangeBitwiseAnd(0, top) == 0
                        && rangeBitwiseAnd(top, top) == top,
                "long extremes near Long.MAX_VALUE keep their common prefix without overflow");

        number++;
        bad = 0;
        for (int round = 0; round < 2000; round++) {
            long m = rng.nextLong() >>> (1 + rng.nextInt(63));
            long n = m + (rng.nextLong() >>> (1 + rng.nextInt(63)));
            if (n < m) {
                n = Long.MAX_VALUE;
            }
            long result = rangeBitwiseAnd(m, n);
            if (result != rangeBitwiseAndKernighan(m, n) || !big(result).equals(rangeBitwiseAnd(big(m), big(n)))) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random 63-bit ranges: long shift, long Kernighan and BigInteger versions agree | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
