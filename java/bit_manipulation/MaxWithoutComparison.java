/*
 * This problem was asked by Nvidia.
 *
 * Find the maximum of two numbers without using any if-else statements,
 * branching, or direct comparisons
 */

import java.io.IOException;
import java.math.BigInteger;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MaxWithoutComparison {

    private MaxWithoutComparison() {
    }

    /**
     * The sign of the difference selects the answer. With diff = a - b, shifting diff right by 63 (arithmetic
     * shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with that mask
     * gives diff when a < b and 0 when a >= b, so {@code a - (diff & mask)} is a - (a - b) = b when a < b, and a
     * otherwise. No if, no comparison operator, no branching.
     *
     * <p>Overflow: ints are widened to long before subtracting, so diff is exact for every pair of ints. For
     * arbitrarily large values use the {@link BigInteger} overload.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static int maxOfTwo(int a, int b) {
        long diff = (long) a - b;
        long signMask = diff >> 63;        // -1 if diff is negative, else 0
        return (int) (a - (diff & signMask));
    }

    /**
     * The same trick for integers of any size and sign. {@code diff.shiftRight(diff.bitLength())} shifts all the
     * value bits out, leaving only the sign (-1 when diff is negative, 0 otherwise), mirroring Python's
     * {@code diff >> diff.bit_length()}. BigInteger has unlimited width, so there is no overflow concern.
     *
     * <p>Time Complexity: O(log |a - b|) bit operations
     * <p>Space Complexity: O(1)
     */
    public static BigInteger maxOfTwo(BigInteger a, BigInteger b) {
        BigInteger diff = a.subtract(b);
        BigInteger signMask = diff.shiftRight(diff.bitLength());        // -1 if diff is negative, else 0
        return a.subtract(diff.and(signMask));
    }

    /** The mirror image: {@code b + (diff & mask)} is a when a < b and b otherwise. */
    public static int minOfTwo(int a, int b) {
        long diff = (long) a - b;
        long signMask = diff >> 63;
        return (int) (b + (diff & signMask));
    }

    public static BigInteger minOfTwo(BigInteger a, BigInteger b) {
        BigInteger diff = a.subtract(b);
        BigInteger signMask = diff.shiftRight(diff.bitLength());
        return b.add(diff.and(signMask));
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
        for (String candidate : new String[]{"bit_manipulation/MaxWithoutComparison.java", "MaxWithoutComparison.java"}) {
            try {
                return Files.readString(Path.of(candidate));
            } catch (IOException | RuntimeException e) {
                // try the next location
            }
        }
        return null;
    }

    public static void main(String[] args) {
        int[][] testCases = {
            {3, 7, 7},
            {7, 3, 7},
            {5, 5, 5},
            {0, 0, 0},
            {-1, 1, 1},
            {-5, -9, -5},
            {-9, -5, -5},
            {0, -1, 0},
        };

        int number = 0;
        for (int[] testCase : testCases) {
            number++;
            int result = maxOfTwo(testCase[0], testCase[1]);
            boolean same = maxOfTwo(BigInteger.valueOf(testCase[0]), BigInteger.valueOf(testCase[1]))
                    .equals(BigInteger.valueOf(testCase[2]));
            check(number, result == testCase[2] && same,
                    "max(" + testCase[0] + ", " + testCase[1] + ") | Expected: " + testCase[2] + ", Got: " + result);
        }

        BigInteger thirty = BigInteger.TEN.pow(30);
        number++;
        BigInteger bigResult = maxOfTwo(thirty, thirty.add(BigInteger.ONE));
        check(number, bigResult.equals(thirty.add(BigInteger.ONE)),
                "max(10^30, 10^30 + 1) | Expected: " + thirty.add(BigInteger.ONE) + ", Got: " + bigResult);
        number++;
        bigResult = maxOfTwo(thirty.negate(), thirty.negate().subtract(BigInteger.ONE));
        check(number, bigResult.equals(thirty.negate()),
                "max(-10^30, -10^30 - 1) | Expected: " + thirty.negate() + ", Got: " + bigResult);

        number++;
        Random rng = new Random(67);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 20000; round++) {
            int a = rng.nextInt(2_000_001) - 1_000_000;
            int b = rng.nextInt(2_000_001) - 1_000_000;
            BigInteger bigA = BigInteger.valueOf(a);
            BigInteger bigB = BigInteger.valueOf(b);
            if (maxOfTwo(a, b) != Math.max(a, b) || minOfTwo(a, b) != Math.min(a, b)
                    || !maxOfTwo(bigA, bigB).equals(bigA.max(bigB)) || !minOfTwo(bigA, bigB).equals(bigA.min(bigB))) {
                bad.add("(" + a + ", " + b + ")");
            }
        }
        check(number, bad.isEmpty(), "20000 seeded random pairs agree with the built-in max and min | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        // Java-specific: extremes of the int range, where a - b overflows int (the long widening handles it).
        number++;
        int[] extremes = {Integer.MIN_VALUE, Integer.MIN_VALUE + 1, -1, 0, 1, Integer.MAX_VALUE - 1, Integer.MAX_VALUE};
        boolean extremesOk = true;
        for (int a : extremes) {
            for (int b : extremes) {
                extremesOk &= maxOfTwo(a, b) == Math.max(a, b) && minOfTwo(a, b) == Math.min(a, b);
            }
        }
        check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min");

        number++;
        String source = readOwnSource();
        if (source == null) {
            check(number, true, "the maxOfTwo bodies have no if, conditional expression, comparison, boolean operator "
                    + "or loop (source file not found from this directory; check skipped)");
        } else {
            List<String> bodies = methodBodies(source, Pattern.compile("public static \\w+ maxOfTwo\\("));
            Pattern forbidden = Pattern.compile("\\b(if|else|while|for|do|switch|case|compareTo|max|min|signum|abs)\\b"
                    + "|\\?|==|!=|<=|>=|&&|\\|\\||(?<!<)<(?![<=])|(?<!>)>(?![>=])");
            List<String> found = new ArrayList<>();
            for (String body : bodies) {
                Matcher matcher = forbidden.matcher(body);
                while (matcher.find()) {
                    found.add(matcher.group());
                }
            }
            check(number, bodies.size() == 2 && found.isEmpty(),
                    "the maxOfTwo bodies (" + bodies.size() + " found) have no if, conditional expression, comparison, "
                            + "boolean operator or loop | Found: " + found);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
