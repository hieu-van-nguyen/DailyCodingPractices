/*
 * This problem was asked by Palantir.
 *
 * Write a program that checks whether an integer is a palindrome. For
 * example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
 * not convert the integer into a string.
 */

public final class PalindromeInteger {

    private PalindromeInteger() {
    }

    /**
     * Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
     * digit of n onto {@code reversedHalf} until reversedHalf >= n, which happens after half the digits have
     * moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before comparing.
     * Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
     * long, including Long.MAX_VALUE).
     *
     * <p>Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
     * either, unless it is 0 itself.
     *
     * <p>Time Complexity: O(log10 n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isPalindromeNumber(long n) {
        if (n < 0 || (n % 10 == 0 && n != 0)) {
            return false;
        }

        long reversedHalf = 0;
        while (n > reversedHalf) {
            reversedHalf = reversedHalf * 10 + n % 10;
            n /= 10;
        }
        return n == reversedHalf || n == reversedHalf / 10;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** The prompt forbids converting to a string in the solution; a string oracle is fine in a test. */
    private static boolean palindromeByString(long n) {
        String s = Long.toString(n);
        return n >= 0 && s.equals(new StringBuilder(s).reverse().toString());
    }

    public static void main(String[] args) {
        long[] inputs = {121, 888, 678, 0, 7, 10, 100, 11, 12, 1221, 12321, 123321, -121, 1000021,
            2147447412L,                // larger than a 32-bit-safe full reversal
            1000000000000000001L};
        boolean[] expected = {true, true, false, true, true, false, false, true, false, true, true, true, false, false,
            true, true};
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            boolean result = isPalindromeNumber(inputs[i]);
            check(number, result == expected[i], "n=" + inputs[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        java.util.List<Long> bad = new java.util.ArrayList<>();
        for (long n = -50; n < 20000; n++) {
            if (isPalindromeNumber(n) != palindromeByString(n)) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "every integer from -50 to 19999 matches a string-based oracle | Bad: "
                + bad.subList(0, Math.min(5, bad.size())));

        // Java-specific: fixed-width extremes must neither overflow nor misreport.
        number++;
        check(number, !isPalindromeNumber(Long.MAX_VALUE) && !isPalindromeNumber(Long.MIN_VALUE)
                && isPalindromeNumber(9_000_000_000_000_000_009L) && isPalindromeNumber(9_223_372_036_302_763_229L) == palindromeByString(9_223_372_036_302_763_229L),
                "extreme long values (Long.MAX_VALUE, Long.MIN_VALUE, 19-digit palindrome) are handled without overflow");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
