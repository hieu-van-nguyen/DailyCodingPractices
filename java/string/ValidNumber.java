/*
 * This problem was asked by LinkedIn.
 *
 * Given a string, return whether it represents a number. Here are the
 * different kinds of numbers:
 *
 * - "10", a positive integer
 * - "-10", a negative integer
 * - "10.1", a positive real number
 * - "-10.1", a negative real number
 * - "1e5", a number in scientific notation
 *
 * And here are examples of non-numbers:
 *
 * - "a"
 * - "x 1"
 * - "a -2"
 * - "-"
 */

public final class ValidNumber {

    private ValidNumber() {
    }

    private static boolean isDigit(char c) {
        return c >= '0' && c <= '9';
    }

    /**
     * Hand-written scanner for: [sign] digits-with-optional-dot [e [sign] digits].
     *
     * <p>Decisions where the prompt is silent: a leading '+' is allowed; "5." and ".5" are numbers but "." alone
     * is not (at least one digit must appear around the dot); 'e' or 'E' must be followed by an optionally signed
     * run of at least one digit; no whitespace is tolerated. Only the ASCII digits 0-9 count (not other Unicode
     * digits). The scanner is deliberately not Double.parseDouble, which would also accept things like
     * "Infinity", "NaN", "1d", "0x1p3" and surrounding whitespace.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isNumber(String s) {
        int i = 0;
        int n = s.length();

        if (i < n && (s.charAt(i) == '+' || s.charAt(i) == '-')) {
            i++;
        }

        int digitsBefore = 0;
        while (i < n && isDigit(s.charAt(i))) {
            i++;
            digitsBefore++;
        }

        int digitsAfter = 0;
        if (i < n && s.charAt(i) == '.') {
            i++;
            while (i < n && isDigit(s.charAt(i))) {
                i++;
                digitsAfter++;
            }
        }

        if (digitsBefore + digitsAfter == 0) {
            return false;
        }

        if (i < n && (s.charAt(i) == 'e' || s.charAt(i) == 'E')) {
            i++;
            if (i < n && (s.charAt(i) == '+' || s.charAt(i) == '-')) {
                i++;
            }
            int exponentDigits = 0;
            while (i < n && isDigit(s.charAt(i))) {
                i++;
                exponentDigits++;
            }
            if (exponentDigits == 0) {
                return false;
            }
        }

        return i == n;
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
        String[] valid = {"10", "-10", "10.1", "-10.1", "1e5", "+3", "5.", ".5", "1e+5", "-1.5E-3", "0"};
        String[] invalid = {"a", "x 1", "a -2", "-", "", ".", " 1", "1 ", "1e", "e5", "1e5.5",
                "--1", "1_0", "inf", "nan", "+.", "1.2.3", "-e3", "1e-"};

        int testNumber = 0;
        for (String s : valid) {
            testNumber++;
            boolean result = isNumber(s);
            check(testNumber, result, "isNumber(\"" + s + "\") | Expected: true, Got: " + result);
        }

        for (String s : invalid) {
            testNumber++;
            boolean result = isNumber(s);
            check(testNumber, !result, "isNumber(\"" + s + "\") | Expected: false, Got: " + result);
        }

        // Java-specific: Unicode digits and Java's own float syntax are not numbers here.
        testNumber++;
        check(testNumber, !isNumber("\u0661\u0662") && !isNumber("1d") && !isNumber("0x10") && !isNumber("Infinity")
                && !isNumber("NaN") && !isNumber("1f"),
                "non-ASCII digits and Java literal syntax (1d, 0x10, Infinity, NaN, 1f) are rejected");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
