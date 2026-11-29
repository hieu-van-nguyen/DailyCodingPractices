/*
 * This problem was asked by Google.
 *
 * Given a string, return the first recurring character in it, or null if
 * there is no recurring character.
 *
 * For example, given the string "acbbac", return "b". Given the string
 * "abcdef", return null
 */

import java.util.HashSet;
import java.util.Set;

public final class FirstRecurringChar {

    private FirstRecurringChar() {
    }

    /**
     * "First recurring" means the character whose <em>second</em> occurrence comes earliest in the string, so
     * "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
     * though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
     * first one already in it.
     *
     * <p>Characters are Unicode code points (not UTF-16 units), so an emoji counts as one character. The result is
     * a one-character string, or null if there is no recurring character.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), where k is the number of distinct characters
     */
    public static String firstRecurringChar(String s) {
        Set<Integer> seen = new HashSet<>();
        for (int i = 0; i < s.length(); ) {
            int codePoint = s.codePointAt(i);
            if (!seen.add(codePoint)) {
                return new String(Character.toChars(codePoint));
            }
            i += Character.charCount(codePoint);
        }
        return null;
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
        String[][] testCases = {
            {"acbbac", "b"},
            {"abcdef", null},
            {"", null},
            {"a", null},
            {"aa", "a"},
            {"abcba", "b"},            // 'b' repeats (idx 3) before 'a' does (idx 4)
            {"abab", "a"},             // 'a' repeats at idx 2, 'b' at idx 3
            {"Aa", null},              // case-sensitive
            {"1231", "1"},
            {"  ", " "},               // whitespace counts as a character
            {"\uD83D\uDE00\uD83D\uDE01", null},   // two different emoji share a high surrogate: no repeat
            {"\uD83D\uDE00x\uD83D\uDE00", "\uD83D\uDE00"},   // the same emoji twice
        };

        for (int i = 0; i < testCases.length; i++) {
            String s = testCases[i][0];
            String expected = testCases[i][1];
            String result = firstRecurringChar(s);
            boolean ok = expected == null ? result == null : expected.equals(result);
            check(i + 1, ok, "s=\"" + s + "\" | Expected: " + expected + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
