/*
 * This problem was asked by Facebook.
 *
 * Given a 32-bit integer, return the number with its bits reversed.
 *
 * For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
 * 0000, return 0000 1111 0000 1111 0000 1111 0000 1111
 */

import java.util.Random;

public final class ReverseBits {

    private ReverseBits() {
    }

    /**
     * Reverses the 32 bits of an unsigned 32-bit value.
     *
     * <p>Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
     * expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
     * bit.
     *
     * <p>The value is passed and returned as a {@code long} holding an unsigned 32-bit value, so that the top bit
     * does not turn into a sign bit (an {@code int} such as 0xF0F0F0F0 is negative). Use
     * {@link Integer#toUnsignedLong(int)} to convert an {@code int}. Throws {@link IllegalArgumentException} if n
     * is not in [0, 2^32).
     *
     * <p>Time Complexity: O(32) = O(1)
     * <p>Space Complexity: O(1)
     */
    public static long reverseBits(long n) {
        if (n < 0 || n >= (1L << 32)) {
            throw new IllegalArgumentException("n must be an unsigned 32-bit integer");
        }

        long result = 0;
        for (int i = 0; i < 32; i++) {
            result = (result << 1) | (n & 1);
            n >>>= 1;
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

    private static String bin32(long v) {
        String s = Long.toBinaryString(v);
        return "0".repeat(Math.max(0, 32 - s.length())) + s;
    }

    public static void main(String[] args) {
        long[][] cases = {
            {0xF0F0F0F0L, 0x0F0F0F0FL},                 // the prompt's example
            {0x00000000L, 0x00000000L},
            {0xFFFFFFFFL, 0xFFFFFFFFL},
            {0x00000001L, 0x80000000L},
            {0x80000000L, 0x00000001L},
            {0x00000002L, 0x40000000L},
            {0b1011L, 0b11010000000000000000000000000000L},  // 1011 -> 1101 followed by 28 zeros
        };

        int number = 0;
        for (long[] c : cases) {
            number++;
            long result = reverseBits(c[0]);
            check(number, result == c[1], "n=" + bin32(c[0]) + " | Expected: " + bin32(c[1]) + ", Got: " + bin32(result));
        }

        // Reversing twice must return the original, for a spread of values.
        number++;
        long[] samples = {0, 1, 12345, 0xDEADBEEFL, 0x12345678L, 0xFFFFFFFEL, (1L << 31) + 1};
        boolean ok = true;
        for (long n : samples) {
            ok &= reverseBits(reverseBits(n)) == n;
        }
        check(number, ok, "reversing twice restores the original");

        // Cross-check against the string-reversal formulation.
        number++;
        ok = true;
        for (long n : samples) {
            ok &= reverseBits(n) == Long.parseLong(new StringBuilder(bin32(n)).reverse().toString(), 2);
        }
        check(number, ok, "matches reversing the 32-character binary string");

        for (long bad : new long[] {-1L, 1L << 32}) {
            number++;
            try {
                reverseBits(bad);
                check(number, false, "n=" + bad + " | Expected: IllegalArgumentException, Got: no exception");
            } catch (IllegalArgumentException expected) {
                check(number, true, "n=" + bad + " raises IllegalArgumentException");
            }
        }

        // Extra Java check: agrees with the JDK's Integer.reverse on the unsigned view of random ints.
        number++;
        Random rng = new Random(32);
        int bad = 0;
        for (int round = 0; round < 5000; round++) {
            int x = rng.nextInt();
            if (reverseBits(Integer.toUnsignedLong(x)) != Integer.toUnsignedLong(Integer.reverse(x))) {
                bad++;
            }
        }
        check(number, bad == 0, "5000 seeded random ints match Integer.reverse (via Integer.toUnsignedLong) | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
