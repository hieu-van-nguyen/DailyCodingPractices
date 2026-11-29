/*
 * This problem was asked by Google.
 *
 * Given a string of words delimited by spaces, reverse the words in
 * string. For example, given "hello world here", return "here world hello"
 *
 * Follow-up: given a mutable string representation, can you perform this
 * operation in-place?
 */

import java.util.Arrays;

public final class ReverseWords {

    private ReverseWords() {
    }

    /**
     * Split on single spaces and join the pieces back in reverse order. Splitting on ' ' (rather than any
     * whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String reverseWords(String s) {
        String[] pieces = s.split(" ", -1);
        StringBuilder out = new StringBuilder(s.length());
        for (int i = pieces.length - 1; i >= 0; i--) {
            out.append(pieces[i]);
            if (i > 0) {
                out.append(' ');
            }
        }
        return out.toString();
    }

    private static void reverseRange(char[] chars, int lo, int hi) {
        while (lo < hi) {
            char tmp = chars[lo];
            chars[lo] = chars[hi];
            chars[hi] = tmp;
            lo++;
            hi--;
        }
    }

    /**
     * Follow-up, for a mutable array of characters: reverse the entire buffer (which reverses word order but
     * also spells every word backwards), then reverse each word on its own to fix its spelling. Only swaps --
     * no extra buffer.
     *
     * <p>Mutates {@code chars} and returns it.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static char[] reverseWordsInPlace(char[] chars) {
        int n = chars.length;
        reverseRange(chars, 0, n - 1);

        int i = 0;
        while (i < n) {
            if (chars[i] == ' ') {
                i++;
                continue;
            }
            int j = i;
            while (j < n && chars[j] != ' ') {
                j++;
            }
            reverseRange(chars, i, j - 1);
            i = j;
        }
        return chars;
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
            {"hello world here", "here world hello"},
            {"single", "single"},
            {"", ""},
            {"a b", "b a"},
            {"a  b", "b  a"},           // repeated space preserved in mirrored place
        };

        int testNumber = 0;
        for (String[] testCase : testCases) {
            testNumber++;
            String result = reverseWords(testCase[0]);
            check(testNumber, result.equals(testCase[1]),
                    "reverseWords(\"" + testCase[0] + "\") | Expected: \"" + testCase[1] + "\", Got: \"" + result + "\"");
        }

        for (String[] testCase : testCases) {
            testNumber++;
            char[] chars = testCase[0].toCharArray();
            char[] result = reverseWordsInPlace(chars);
            check(testNumber, result == chars && new String(chars).equals(testCase[1]),
                    "in place \"" + testCase[0] + "\" | Expected: \"" + testCase[1] + "\", Got: \"" + new String(chars)
                            + "\", same object: " + (result == chars));
        }

        // Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
        testNumber++;
        java.util.Random rng = new java.util.Random(77);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            char[] chars = new char[rng.nextInt(12)];
            for (int i = 0; i < chars.length; i++) {
                chars[i] = "ab ".charAt(rng.nextInt(3));
            }
            String s = new String(chars);
            char[] copy = Arrays.copyOf(chars, chars.length);
            if (!new String(reverseWordsInPlace(copy)).equals(reverseWords(s))) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "2000 seeded random strings: in-place version matches reverseWords | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
