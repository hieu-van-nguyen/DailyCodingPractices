/*
 * This problem was asked by Facebook.
 *
 * Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
 * 0, using only mathematical or bit operations. You can assume b can only
 * be 1 or 0.
 */

import java.util.Random;

public final class SelectWithoutBranching {

    private SelectWithoutBranching() {
    }

    /**
     * Returns x if b is 1 and y if b is 0, without any conditional branch.
     *
     * <p>Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -&gt; 0,
     * 1 -&gt; -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
     * then ORing the two together, selects x or y.
     *
     * <p>Works for every 32-bit {@code int} value (the result is the same 32 bits as the input, so values with the
     * top bit set come back negative; no extra 32-bit mask is needed because Java's {@code int} already is 32
     * bits wide). b must be 0 or 1; any other value gives an unspecified mix of the bits of x and y.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static int select(int x, int y, int b) {
        int mask = -b;
        return (x & mask) | (y & ~mask);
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
        int[][] cases = {
            {5, 10, 1, 5},
            {5, 10, 0, 10},
            {0, 0, 1, 0},
            {123456789, 987654321, 1, 123456789},
            {123456789, 987654321, 0, 987654321},
        };

        int number = 0;
        for (int[] c : cases) {
            number++;
            int result = select(c[0], c[1], c[2]);
            check(number, result == c[3], "select(x=" + c[0] + ", y=" + c[1] + ", b=" + c[2] + ") | Expected: " + c[3] + ", Got: " + result);
        }

        number++;
        int[] edges = {Integer.MIN_VALUE, Integer.MAX_VALUE, -1, 0, 1, 0xF0F0F0F0};
        boolean ok = true;
        for (int x : edges) {
            for (int y : edges) {
                ok &= select(x, y, 1) == x && select(x, y, 0) == y;
            }
        }
        check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged");

        number++;
        Random rng = new Random(32);
        int bad = 0;
        for (int round = 0; round < 5000; round++) {
            int x = rng.nextInt();
            int y = rng.nextInt();
            int b = rng.nextInt(2);
            if (select(x, y, b) != (b == 1 ? x : y)) {
                bad++;
            }
        }
        check(number, bad == 0, "5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
