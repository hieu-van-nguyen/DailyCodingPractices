/*
 * This problem was asked by Apple.
 *
 * Gray code is a binary code where each successive value differ in only
 * one bit, as well as when wrapping around. Gray code is common in
 * hardware so that we don't see temporary spurious values during
 * transitions.
 *
 * Given a number of bits n, generate a possible gray code for it.
 *
 * For example, for n = 2, one gray code would be [00, 01, 11, 10].
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class GrayCode {

    private GrayCode() {
    }

    /**
     * The i-th Gray code is {@code i ^ (i >> 1)}: flipping the bit that changes between i and i + 1 in the binary
     * counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
     * from the first (0) in exactly one bit, so it wraps too.
     *
     * <p>Returns the 2^n codes as ints (format them with {@link #toBitStrings(int[], int)} for n-bit strings).
     * n = 0 gives [0]. A negative n throws {@link IllegalArgumentException}, and so does n above 30 because the
     * 2^n codes would not fit in a Java array of ints.
     *
     * <p>Time Complexity: O(2^n)
     * <p>Space Complexity: O(2^n)
     */
    public static int[] grayCode(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        if (n > 30) {
            throw new IllegalArgumentException("n must be at most 30");
        }
        int[] codes = new int[1 << n];
        for (int i = 0; i < codes.length; i++) {
            codes[i] = i ^ (i >> 1);
        }
        return codes;
    }

    /** Formats each code as a zero-padded n-bit binary string (the empty string when n = 0). */
    public static String[] toBitStrings(int[] codes, int n) {
        String[] result = new String[codes.length];
        for (int i = 0; i < codes.length; i++) {
            if (n > 0) {
                String bits = Integer.toBinaryString(codes[i]);
                result[i] = "0".repeat(Math.max(0, n - bits.length())) + bits;
            } else {
                result[i] = "";
            }
        }
        return result;
    }

    /** Independent check of the defining properties, including wrap-around. */
    public static boolean isValidGrayCode(int[] codes, int n) {
        if (n < 0 || n > 30 || codes.length != 1 << n) {
            return false;
        }
        Set<Integer> distinct = new HashSet<>();
        for (int c : codes) {
            distinct.add(c);
        }
        if (distinct.size() != codes.length) {
            return false;
        }
        for (int c : codes) {
            if (c < 0 || c >= 1 << n) {
                return false;
            }
        }
        for (int i = 0; i < codes.length; i++) {
            int next = codes[(i + 1) % codes.length];
            int differingBits = Integer.bitCount(codes[i] ^ next);
            if (codes.length > 1 && differingBits != 1) {
                return false;
            }
        }
        return true;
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
        String[] result = toBitStrings(grayCode(2), 2);
        check(1, Arrays.equals(result, new String[]{"00", "01", "11", "10"}),
                "n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: " + Arrays.toString(result));

        result = toBitStrings(grayCode(3), 3);
        String[] expected = {"000", "001", "011", "010", "110", "111", "101", "100"};
        check(2, Arrays.equals(result, expected), "n=3 | Expected: " + Arrays.toString(expected) + ", Got: " + Arrays.toString(result));

        check(3, Arrays.equals(grayCode(1), new int[]{0, 1}), "n=1 | Got: " + Arrays.toString(grayCode(1)));
        check(4, Arrays.equals(grayCode(0), new int[]{0}), "n=0 | Got: " + Arrays.toString(grayCode(0)));

        boolean ok = true;
        for (int n = 0; n <= 10; n++) {
            ok &= isValidGrayCode(grayCode(n), n);
        }
        check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around");

        // The validator itself must reject a bad sequence (plain binary counting).
        check(6, !isValidGrayCode(new int[]{0, 1, 2, 3}, 2), "validator rejects plain binary 0,1,2,3");

        boolean threw = false;
        try {
            grayCode(-1);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(7, threw, "n=-1 raises IllegalArgumentException");

        // Java-specific: the codes live in an int[], so n is capped.
        threw = false;
        try {
            grayCode(31);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(8, threw, "n=31 (more codes than a Java array can hold) raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
