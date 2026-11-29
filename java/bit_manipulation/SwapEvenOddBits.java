/*
 * This problem was asked by Cisco.
 *
 * Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
 * 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
 * on.
 *
 * For example, 10101010 should be 01010101. 11100010 should be 11010001.
 *
 * Bonus: Can you do this in one line?
 */

public final class SwapEvenOddBits {

    private SwapEvenOddBits() {
    }

    /**
     * Swaps the even and odd bits of an unsigned 8-bit integer.
     *
     * <p>0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
     * first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
     * Masking before shifting keeps the result inside 8 bits. (The body is the one-line bonus solution.)
     *
     * <p>The value is passed as an {@code int} in 0..255 (Java has no unsigned byte); throws
     * {@link IllegalArgumentException} if n is outside that range.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static int swapEvenOddBits(int n) {
        if (n < 0 || n > 0xFF) {
            throw new IllegalArgumentException("n must be an unsigned 8-bit integer (0..255)");
        }
        return ((n & 0xAA) >> 1) | ((n & 0x55) << 1);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String bin8(int v) {
        String s = Integer.toBinaryString(v);
        return "0".repeat(Math.max(0, 8 - s.length())) + s;
    }

    public static void main(String[] args) {
        int[][] cases = {
            {0b10101010, 0b01010101},
            {0b11100010, 0b11010001},
            {0b00000000, 0b00000000},
            {0b11111111, 0b11111111},
            {0b00000001, 0b00000010},
            {0b00000010, 0b00000001},
            {0b01000000, 0b10000000},
            {0b00001111, 0b00001111},
        };

        int number = 0;
        for (int[] c : cases) {
            number++;
            int result = swapEvenOddBits(c[0]);
            check(number, result == c[1], "n=" + bin8(c[0]) + " | Expected: " + bin8(c[1]) + ", Got: " + bin8(result));
        }

        for (int bad : new int[] {256, -1}) {
            number++;
            try {
                swapEvenOddBits(bad);
                check(number, false, "n=" + bad + " | Expected: IllegalArgumentException, Got: no exception");
            } catch (IllegalArgumentException expected) {
                check(number, true, "n=" + bad + " raises IllegalArgumentException");
            }
        }

        // Extra Java check: exhaustive over all 256 inputs against a bit-by-bit swap.
        number++;
        int bad = 0;
        for (int n = 0; n < 256; n++) {
            int expected = 0;
            for (int pair = 0; pair < 4; pair++) {
                int low = (n >> (2 * pair)) & 1;
                int high = (n >> (2 * pair + 1)) & 1;
                expected |= (low << (2 * pair + 1)) | (high << (2 * pair));
            }
            if (swapEvenOddBits(n) != expected) {
                bad++;
            }
        }
        check(number, bad == 0, "all 256 inputs match a pair-by-pair swap | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
