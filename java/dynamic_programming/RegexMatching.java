/*
 * This problem was asked by Facebook.
 *
 * Implement regular expression matching with the following special
 * characters:
 *
 * - `.` (period) which matches any single character
 * - `*` (asterisk) which matches zero or more of the preceding element
 *
 * That is, implement a function that takes in a string and a valid regular
 * expression and returns whether or not the string matches the regular
 * expression.
 *
 * For example, given the regular expression "ra." and the string "ray",
 * your function should return true. The same regular expression on the
 * string "raymond" should return false.
 *
 * Given the regular expression ".*at" and the string "chat", your function
 * should return true. The same regular expression on the string "chats"
 * should return false.
 */

import java.util.regex.Pattern;

public final class RegexMatching {

    private RegexMatching() {
    }

    /**
     * Recursive matcher with memoization on (textIndex, patternIndex), matching {@code java.util.regex}'s
     * {@code Pattern.matches} semantics (the whole string must be consumed, for patterns using only literals,
     * '.' and '*') without using the regex library. At each pair of indices: if the next pattern token is
     * followed by '*', we either skip it entirely (zero occurrences) or, if the current text character matches,
     * consume one character of text and stay on the same pattern token (one-or-more occurrences). Otherwise we
     * require a direct match and advance both indices by one.
     *
     * <p>Recursion depth is at most about text.length() + pattern.length().
     *
     * <p>Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
     * <p>Space Complexity: O(len(text) * len(pattern)) for the memo.
     */
    public static boolean isMatch(String text, String pattern) {
        Boolean[][] memo = new Boolean[text.length() + 1][pattern.length() + 1];
        return match(text, pattern, 0, 0, memo);
    }

    private static boolean matchesChar(String text, String pattern, int i, int j) {
        return i < text.length() && (pattern.charAt(j) == text.charAt(i) || pattern.charAt(j) == '.');
    }

    private static boolean match(String text, String pattern, int i, int j, Boolean[][] memo) {
        if (memo[i][j] != null) {
            return memo[i][j];
        }
        boolean result;
        if (j == pattern.length()) {
            result = i == text.length();
        } else if (j + 1 < pattern.length() && pattern.charAt(j + 1) == '*') {
            result = match(text, pattern, i, j + 2, memo)
                    || (matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j, memo));
        } else {
            result = matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j + 1, memo);
        }
        memo[i][j] = result;
        return result;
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
        String[] texts = {"ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab"};
        String[] patterns = {"ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*"};
        boolean[] expected = {true, false, true, false, true, true, true, true, false, true};
        int number = 0;
        for (int i = 0; i < texts.length; i++) {
            number++;
            boolean result = isMatch(texts[i], patterns[i]);
            check(number, result == expected[i], "text=\"" + texts[i] + "\", pattern=\"" + patterns[i]
                    + "\" | Expected: " + expected[i] + ", Got: " + result);
        }

        // Extra: independent oracle, java.util.regex full match on random valid patterns (literals, '.', 'x*').
        number++;
        java.util.Random rng = new java.util.Random(77);
        char[] tokens = {'a', 'b', 'c', '.'};
        int bad = 0;
        int matched = 0;
        String firstBad = null;
        for (int round = 0; round < 3000; round++) {
            StringBuilder pattern = new StringBuilder();
            int tokenCount = rng.nextInt(6);
            for (int t = 0; t < tokenCount; t++) {
                pattern.append(tokens[rng.nextInt(tokens.length)]);
                if (rng.nextInt(3) == 0) {
                    pattern.append('*');
                }
            }
            StringBuilder text = new StringBuilder();
            int length = rng.nextInt(8);
            for (int t = 0; t < length; t++) {
                text.append((char) ('a' + rng.nextInt(3)));
            }
            boolean mine = isMatch(text.toString(), pattern.toString());
            boolean oracle = Pattern.matches(pattern.toString(), text.toString());
            if (oracle) {
                matched++;
            }
            if (mine != oracle) {
                bad++;
                if (firstBad == null) {
                    firstBad = "text=" + text + ", pattern=" + pattern;
                }
            }
        }
        check(number, bad == 0 && matched > 300, "3000 seeded random texts/patterns match java.util.regex full "
                + "matching (" + matched + " matches) | Bad: " + bad + (firstBad == null ? "" : " e.g. " + firstBad));

        // Extra: the memo keeps pathological patterns polynomial.
        number++;
        String longText = "a".repeat(1500);
        boolean noMatch = isMatch(longText, "a*a*a*a*a*a*a*b");
        boolean yesMatch = isMatch(longText + "b", "a*a*a*a*a*a*a*b");
        check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
