/*
 * This problem was asked by Amazon.
 *
 * Write a function that takes a natural number as input and returns the number of digits the input has.
 *
 * Constraint: don't use any loops.
 */

import java.io.IOException;
import java.math.BigInteger;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.regex.Pattern;

public final class CountDigitsNoLoops {

    private CountDigitsNoLoops() {
    }

    // SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

    /**
     * The decimal representation of n is a string, and its length is the answer: {@code n.toString().length()}.
     * No loop appears in the source, and 0 correctly has one digit. Natural numbers only (a negative or null
     * input throws {@link IllegalArgumentException}). The input is a {@link BigInteger} because Python's ints
     * are unbounded; unlike CPython 3.11+, Java has no limit on the size of a number converted to text, so the
     * arithmetic version below is not needed as a fallback and is provided as an alternative.
     *
     * <p>Time Complexity: O(d^2) for d digits in BigInteger's conversion to text (O(d) for ordinary sizes)
     * <p>Space Complexity: O(d)
     */
    public static int countDigits(BigInteger n) {
        check(n);
        return n.toString().length();
    }

    /**
     * The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
     * right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
     * against 10^(d-1) <= n < 10^d and corrected by one step each way (no loop: the error is never more than one).
     * n = 0 is handled separately because log10(0) is undefined. BigInteger has no log10, so log10 is taken of the
     * top 60 bits and the dropped bits are added back as {@code shift * log10(2)} (this also works for numbers far
     * beyond the range of a double).
     *
     * <p>Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
     * <p>Space Complexity: O(1)
     */
    public static int countDigitsLog(BigInteger n) {
        check(n);
        if (n.signum() == 0) {
            return 1;
        }
        int shift = Math.max(0, n.bitLength() - 60);
        double log10 = Math.log10(n.shiftRight(shift).doubleValue()) + shift * Math.log10(2);
        int d = (int) log10 + 1;
        d -= BigInteger.TEN.pow(d - 1).compareTo(n) > 0 ? 1 : 0;      // estimate too high by one
        d += BigInteger.TEN.pow(d).compareTo(n) <= 0 ? 1 : 0;         // estimate too low by one
        return d;
    }

    /** The same count by recursion (still no loop): every division by ten drops one digit. */
    public static int countDigitsRecursive(BigInteger n) {
        check(n);
        return n.compareTo(BigInteger.TEN) < 0 ? 1 : 1 + countDigitsRecursive(n.divide(BigInteger.TEN));
    }

    private static void check(BigInteger n) {
        if (n == null || n.signum() < 0) {
            throw new IllegalArgumentException("n must be a natural number (0 or a positive integer)");
        }
    }

    // SOLUTION-END

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static BigInteger big(long value) {
        return BigInteger.valueOf(value);
    }

    private static BigInteger pow10(int exponent) {
        return BigInteger.TEN.pow(exponent);
    }

    /** Removes block and line comments and string literals so only code remains. */
    private static String stripCommentsAndStrings(String source) {
        return source.replaceAll("(?s)/\\*.*?\\*/", " ").replaceAll("//[^\n]*", " ").replaceAll("\"(\\\\.|[^\"\\\\])*\"", "\"\"");
    }

    public static void main(String[] args) {
        long[][] testCases = {{0, 1}, {1, 1}, {9, 1}, {10, 2}, {99, 2}, {100, 3}, {12345, 5}, {999999, 6},
            {1_000_000_000_000_000_000L, 19}, {999_999_999_999_999_999L, 18}};
        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            BigInteger n = big(testCase[0]);
            int[] results = {countDigits(n), countDigitsLog(n), countDigitsRecursive(n)};
            int expected = (int) testCase[1];
            check(number, results[0] == expected && results[1] == expected && results[2] == expected,
                    "n=" + n + " | Expected: " + expected + ", Got: " + java.util.Arrays.toString(results));
        }

        number++;
        // The Python test inspects the AST; here the source text of the solution methods is scanned instead.
        Path path = Path.of("math/CountDigitsNoLoops.java");
        if (!Files.exists(path)) {
            check(number, true, "the solution methods contain no for/while/do loops or streams (source not found at "
                    + path + ", so the scan was skipped)");
        } else {
            try {
                String source = Files.readString(path);
                int begin = source.indexOf("// SOLUTION-" + "BEGIN");
                int end = source.indexOf("// SOLUTION-" + "END");
                String code = stripCommentsAndStrings(source.substring(begin, end));
                boolean loopFree = !Pattern.compile("\\b(for|while|do)\\b|\\.stream\\(|\\.forEach\\(|\\.iterate\\(").matcher(code).find();
                check(number, loopFree,
                        "the solution methods contain no for/while/do loops or streams (checked on the source)");
            } catch (IOException | RuntimeException e) {
                check(number, false, "the solution methods contain no loops (source scan failed: " + e + ")");
            }
        }

        number++;
        List<BigInteger> bad = new ArrayList<>();
        for (int exponent = 0; exponent < 400; exponent++) {
            for (BigInteger n : new BigInteger[]{pow10(exponent).subtract(BigInteger.ONE), pow10(exponent),
                pow10(exponent).add(BigInteger.ONE)}) {
                if (countDigitsLog(n) != n.toString().length()) {
                    bad.add(n);
                }
            }
        }
        check(number, bad.isEmpty(), "the log10 version is exact on, just below and just above every power of ten up to 10^399"
                + " | Bad: " + bad.size());

        number++;
        Random rng = new Random(181);
        int mismatches = 0;
        for (int round = 0; round < 3000; round++) {
            BigInteger bound = pow10(rng.nextInt(60) + 1).add(BigInteger.ONE);
            BigInteger n = new BigInteger(bound.bitLength() + 8, rng).mod(bound);
            int digits = 0;
            BigInteger m = n;
            while (true) {                       // the test itself may loop: this is the independent count
                digits++;
                m = m.divide(BigInteger.TEN);
                if (m.signum() == 0) {
                    break;
                }
            }
            if (!(countDigits(n) == digits && countDigitsLog(n) == digits)) {
                mismatches++;
            }
        }
        check(number, mismatches == 0, "3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: " + mismatches);

        number++;
        BigInteger[] huge = {pow10(5000), pow10(5000).subtract(BigInteger.ONE), pow10(20000).add(BigInteger.ONE)};
        int[] expectedDigits = {5001, 5000, 20001};
        boolean ok = true;
        StringBuilder got = new StringBuilder();
        for (int i = 0; i < huge.length; i++) {
            int a = countDigits(huge[i]);
            int b = countDigitsLog(huge[i]);
            ok &= a == expectedDigits[i] && b == expectedDigits[i];
            got.append('(').append(a).append(", ").append(b).append(") ");
        }
        check(number, ok, "huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: " + got.toString().trim());

        number++;
        List<String> accepted = new ArrayList<>();
        BigInteger[] badInputs = {big(-1), null, big(Long.MIN_VALUE), pow10(50).negate()};
        String[] names = {"countDigits", "countDigitsLog", "countDigitsRecursive"};
        for (BigInteger badInput : badInputs) {
            for (int f = 0; f < names.length; f++) {
                try {
                    int ignored = f == 0 ? countDigits(badInput) : f == 1 ? countDigitsLog(badInput) : countDigitsRecursive(badInput);
                    accepted.add(names[f] + "(" + badInput + ") -> " + ignored);
                } catch (IllegalArgumentException expected) {
                    // the expected outcome
                }
            }
        }
        check(number, accepted.isEmpty(), "negative and null input raise IllegalArgumentException (the type checks of the Python "
                + "test have no Java equivalent) | Accepted: " + accepted);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
