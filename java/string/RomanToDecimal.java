/*
 * This problem was asked by Facebook.
 *
 * Given a number in Roman numeral format, convert it to decimal.
 *
 * The values of Roman numerals are as follows:
 *
 * {
 *     'M': 1000,
 *     'D': 500,
 *     'C': 100,
 *     'L': 50,
 *     'X': 10,
 *     'V': 5,
 *     'I': 1
 * }
 *
 * In addition, note that the Roman numeral system uses subtractive notation
 * for numbers such as IV and XL.
 *
 * For the input XIV, for instance, you should return 14
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class RomanToDecimal {

    private RomanToDecimal() {
    }

    private static final Map<Character, Integer> ROMAN_VALUES = Map.of(
            'M', 1000, 'D', 500, 'C', 100, 'L', 50, 'X', 10, 'V', 5, 'I', 1);

    /**
     * Scan from the right, remembering the largest symbol value seen so far. A symbol smaller than that value is
     * subtracted (the subtractive notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going right to
     * left means everything to the right is already known, so a single pass suffices.
     *
     * <p>Only the seven symbols are checked: the result for non-canonical numerals like "IIII" or "VX" is
     * whatever the rule above yields, and the function does not verify that the input is a properly formed
     * numeral. Lower-case or unknown characters, and the empty string (or null), throw
     * {@link IllegalArgumentException}. The total is a long, so even absurdly long numerals cannot overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long romanToDecimal(String numeral) {
        if (numeral == null || numeral.isEmpty()) {
            throw new IllegalArgumentException("numeral must not be empty");
        }

        long total = 0;
        int previous = 0;
        for (int i = numeral.length() - 1; i >= 0; i--) {
            char symbol = numeral.charAt(i);
            Integer boxed = ROMAN_VALUES.get(symbol);
            if (boxed == null) {
                throw new IllegalArgumentException("invalid Roman numeral symbol '" + symbol + "'");
            }
            int value = boxed;
            total += value >= previous ? value : -value;
            previous = Math.max(previous, value);
        }
        return total;
    }

    /** Independent encoder (greedy over the standard value table) used by the round-trip test. */
    public static String decimalToRoman(int number) {
        int[] values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
        String[] symbols = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < values.length; i++) {
            int count = number / values[i];
            number %= values[i];
            sb.append(symbols[i].repeat(count));
        }
        return sb.toString();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean throwsIllegalArgument(String text) {
        try {
            romanToDecimal(text);
            return false;
        } catch (IllegalArgumentException e) {
            return true;
        }
    }

    public static void main(String[] args) {
        String[] numerals = {"XIV", "I", "III", "IV", "IX", "LVIII", "XL", "XC", "CD", "CM", "MCMXCIV", "MMXXVI",
            "MMMCMXCIX"};
        long[] expecteds = {14, 1, 3, 4, 9, 58, 40, 90, 400, 900, 1994, 2026, 3999};

        int testNumber = 0;
        for (int i = 0; i < numerals.length; i++) {
            testNumber++;
            long result = romanToDecimal(numerals[i]);
            check(testNumber, result == expecteds[i],
                    numerals[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n < 4000; n++) {
            if (romanToDecimal(decimalToRoman(n)) != n) {
                bad.add(n);
            }
        }
        check(testNumber, bad.isEmpty(), "round trip for every number 1..3999 | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        String[] invalid = {"", "ABC", "xiv"};
        for (String text : invalid) {
            testNumber++;
            check(testNumber, throwsIllegalArgument(text), "'" + text + "' raises IllegalArgumentException");
        }

        testNumber++;
        check(testNumber, throwsIllegalArgument(null), "null raises IllegalArgumentException");

        testNumber++;
        check(testNumber, romanToDecimal("IIII") == 4 && romanToDecimal("VX") == 5,
                "non-canonical numerals are not rejected: IIII = 4, VX = 5 (the single right-to-left rule)");

        testNumber++;
        long big = romanToDecimal("M".repeat(3_000_000));
        check(testNumber, big == 3_000_000_000L, "3,000,000 M's = 3000000000 (the total does not overflow an int)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
