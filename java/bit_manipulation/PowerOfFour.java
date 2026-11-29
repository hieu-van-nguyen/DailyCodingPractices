/*
 * This problem was asked by Indeed.
 *
 * Given a 32-bit positive integer N, determine whether it is a power of four
 * in faster than O(log N) time
 */

import java.io.IOException;
import java.math.BigInteger;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class PowerOfFour {

    private PowerOfFour() {
    }

    /**
     * Constant-time bit test, no loop and no division:
     * <ol>
     * <li>{@code n > 0 && (n & (n - 1)) == 0}: exactly one bit is set, so n is a power of two (n - 1 turns that
     * bit off and all lower bits on);</li>
     * <li>{@code (n & 0x55555555) != 0}: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
     * position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.</li>
     * </ol>
     * Together they mean "a single bit, at an even position".
     *
     * <p>Valid for 32-bit positive integers (up to 2^32 - 1, which is why the parameter is a long: the unsigned
     * 32-bit range does not fit in an int); a larger value throws {@link IllegalArgumentException} since the mask
     * would be too short. Zero and negative numbers are simply not powers of four.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static boolean isPowerOfFour(long n) {
        if (n >= 1L << 32) {
            throw new IllegalArgumentException("n must fit in 32 bits");
        }
        return n > 0 && (n & (n - 1)) == 0 && (n & 0x55555555L) != 0;
    }

    /** The same idea for integers of any size: one set bit whose position (bitLength - 1) is even. */
    public static boolean isPowerOfFourAnySize(BigInteger n) {
        return n.signum() > 0 && n.and(n.subtract(BigInteger.ONE)).signum() == 0 && (n.bitLength() - 1) % 2 == 0;
    }

    /** Independent oracle: the O(log n) loop the prompt wants to beat. */
    public static boolean isPowerOfFourByDivision(long n) {
        if (n < 1) {
            return false;
        }
        while (n % 4 == 0) {
            n /= 4;
        }
        return n == 1;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String stripCommentsAndStrings(String code) {
        return code.replaceAll("(?s)/\\*.*?\\*/", " ")
                .replaceAll("//[^\n]*", " ")
                .replaceAll("\"(\\\\.|[^\"\\\\])*\"", "\"\"");
    }

    /** Bodies (text between the braces) of every method whose declaration matches the signature pattern. */
    private static List<String> methodBodies(String source, Pattern signature) {
        List<String> bodies = new ArrayList<>();
        Matcher matcher = signature.matcher(source);
        while (matcher.find()) {
            int open = source.indexOf('{', matcher.end());
            int depth = 0;
            int i = open;
            for (; i < source.length(); i++) {
                char c = source.charAt(i);
                if (c == '{') {
                    depth++;
                } else if (c == '}') {
                    depth--;
                    if (depth == 0) {
                        break;
                    }
                }
            }
            bodies.add(stripCommentsAndStrings(source.substring(open + 1, i)));
        }
        return bodies;
    }

    private static String readOwnSource() {
        for (String candidate : new String[]{"bit_manipulation/PowerOfFour.java", "PowerOfFour.java"}) {
            try {
                return Files.readString(Path.of(candidate));
            } catch (IOException | RuntimeException e) {
                // try the next location
            }
        }
        return null;
    }

    public static void main(String[] args) {
        long fourTo15 = 1L << 30;
        long[] inputs = {
            1, 4, 16, 64, 256, fourTo15,
            2, 8, 32, 1L << 31,
            0, -4, 3, 5, 12, 17,
            fourTo15 + 1, (1L << 32) - 1,
        };
        boolean[] expected = {
            true, true, true, true, true, true,
            false, false, false, false,
            false, false, false, false, false, false,
            false, false,
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            boolean result = isPowerOfFour(inputs[i]);
            check(number, result == expected[i], "n=" + inputs[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        List<Long> bad = new ArrayList<>();
        for (long n = 0; n < 70000; n++) {
            if (isPowerOfFour(n) != isPowerOfFourByDivision(n)) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "0..69999 match the division loop | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        bad = new ArrayList<>();
        for (int i = 0; i < 32; i++) {
            long p = 1L << i;
            int bitLength = 64 - Long.numberOfLeadingZeros(p);
            if (isPowerOfFour(p) != (bitLength % 2 == 1)) {
                bad.add(p);
            }
        }
        check(number, bad.isEmpty(),
                "each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: "
                        + bad.subList(0, Math.min(3, bad.size())));

        number++;
        BigInteger fourTo200 = BigInteger.valueOf(4).pow(200);
        boolean ok = isPowerOfFourAnySize(fourTo200) && !isPowerOfFourAnySize(fourTo200.shiftLeft(1));
        for (long n = 0; n < 5000; n++) {
            ok &= isPowerOfFourAnySize(BigInteger.valueOf(n)) == isPowerOfFourByDivision(n);
        }
        check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999");

        number++;
        boolean threw = false;
        try {
            isPowerOfFour(1L << 32);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "a value that does not fit in 32 bits raises IllegalArgumentException");

        number++;
        String source = readOwnSource();
        if (source == null) {
            check(number, true, "the isPowerOfFour body has no loop and no division or modulo "
                    + "(source file not found from this directory; check skipped)");
        } else {
            List<String> bodies = methodBodies(source, Pattern.compile("public static boolean isPowerOfFour\\(long"));
            Pattern forbidden = Pattern.compile("\\b(for|while|do)\\b|/|%");
            List<String> found = new ArrayList<>();
            for (String body : bodies) {
                Matcher matcher = forbidden.matcher(body);
                while (matcher.find()) {
                    found.add(matcher.group());
                }
            }
            check(number, bodies.size() == 1 && found.isEmpty(),
                    "the isPowerOfFour body (" + bodies.size() + " found) has no loop and no division or modulo "
                            + "(also inside compound assignments) | Found: " + found);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
