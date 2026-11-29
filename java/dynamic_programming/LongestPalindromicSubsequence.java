/*
 * This problem was asked by Google.
 *
 * Given a string, return the length of the longest palindromic subsequence in the string.
 *
 * For example, given the following string:
 *
 * MAPTPTMTPA
 * Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
 *
 * Your algorithm should run in O(n^2) time and space.
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class LongestPalindromicSubsequence {

    private LongestPalindromicSubsequence() {
    }

    /** Fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..j] (inclusive). */
    private static int[][] buildTable(String s) {
        int n = s.length();
        int[][] best = new int[n][n];
        for (int i = n - 1; i >= 0; i--) {
            best[i][i] = 1;
            for (int j = i + 1; j < n; j++) {
                if (s.charAt(i) == s.charAt(j)) {
                    best[i][j] = 2 + (i + 1 <= j - 1 ? best[i + 1][j - 1] : 0);
                } else {
                    best[i][j] = Math.max(best[i + 1][j], best[i][j - 1]);
                }
            }
        }
        return best;
    }

    /**
     * Interval DP. best[i][j] is the length of the longest palindromic subsequence of s[i..j] (inclusive):
     * <ul>
     * <li>i == j: 1 (a single character);</li>
     * <li>s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);</li>
     * <li>otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).</li>
     * </ul>
     * An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
     * are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by UTF-16
     * code units.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n^2)
     */
    public static int longestPalindromicSubsequence(String s) {
        int n = s.length();
        if (n == 0) {
            return 0;
        }
        return buildTable(s)[0][n - 1];
    }

    /** The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself. */
    public static String palindromicSubsequence(String s) {
        int n = s.length();
        if (n == 0) {
            return "";
        }
        int[][] best = buildTable(s);
        StringBuilder left = new StringBuilder();
        StringBuilder right = new StringBuilder();
        int i = 0;
        int j = n - 1;
        while (i <= j) {
            if (i == j) {
                left.append(s.charAt(i));
                break;
            }
            if (s.charAt(i) == s.charAt(j)) {
                left.append(s.charAt(i));
                right.append(s.charAt(j));
                i++;
                j--;
            } else if (best[i + 1][j] >= best[i][j - 1]) {
                i++;
            } else {
                j--;
            }
        }
        return left.append(right.reverse()).toString();
    }

    /** Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse. */
    public static int longestPalindromicSubsequenceByLcs(String s) {
        String reverse = new StringBuilder(s).reverse().toString();
        int[] previous = new int[s.length() + 1];
        for (int a = 0; a < s.length(); a++) {
            int[] current = new int[s.length() + 1];
            for (int j = 1; j <= reverse.length(); j++) {
                current[j] = s.charAt(a) == reverse.charAt(j - 1)
                        ? previous[j - 1] + 1
                        : Math.max(previous[j], current[j - 1]);
            }
            previous = current;
        }
        return previous[s.length()];
    }

    /** Second oracle for short strings (at most 30 characters): test every subsequence. */
    public static int longestPalindromicSubsequenceByBruteForce(String s) {
        if (s.length() > 30) {
            throw new IllegalArgumentException("brute force is only meant for short strings");
        }
        int best = 0;
        for (int mask = 0; mask < (1 << s.length()); mask++) {
            StringBuilder piece = new StringBuilder();
            for (int i = 0; i < s.length(); i++) {
                if ((mask >> i & 1) == 1) {
                    piece.append(s.charAt(i));
                }
            }
            if (isPalindrome(piece)) {
                best = Math.max(best, piece.length());
            }
        }
        return best;
    }

    private static boolean isPalindrome(CharSequence text) {
        for (int i = 0, j = text.length() - 1; i < j; i++, j--) {
            if (text.charAt(i) != text.charAt(j)) {
                return false;
            }
        }
        return true;
    }

    public static boolean isSubsequence(String candidate, String s) {
        int pos = 0;
        for (int i = 0; i < s.length() && pos < candidate.length(); i++) {
            if (s.charAt(i) == candidate.charAt(pos)) {
                pos++;
            }
        }
        return pos == candidate.length();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String randomString(Random rng, String alphabet, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        int result = longestPalindromicSubsequence("MAPTPTMTPA");
        check(1, result == 7, "prompt example | Expected: 7, Got: " + result);

        String palindrome = palindromicSubsequence("MAPTPTMTPA");
        check(2, palindrome.length() == 7 && isPalindrome(palindrome) && isSubsequence(palindrome, "MAPTPTMTPA"),
                "a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: " + palindrome);

        String[] texts = {"", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa"};
        int[] expecteds = {0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4};
        int testNumber = 2;
        for (int i = 0; i < texts.length; i++) {
            testNumber++;
            result = longestPalindromicSubsequence(texts[i]);
            check(testNumber, result == expecteds[i] && expecteds[i] == longestPalindromicSubsequenceByLcs(texts[i]),
                    "\"" + texts[i] + "\" | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(196);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            String text = randomString(rng, "abcd", rng.nextInt(13));
            int length = longestPalindromicSubsequence(text);
            String built = palindromicSubsequence(text);
            if (length != longestPalindromicSubsequenceByBruteForce(text) || length != longestPalindromicSubsequenceByLcs(text)
                    || built.length() != length || !isPalindrome(built) || !isSubsequence(built, text)) {
                bad.add(text);
            }
        }
        check(testNumber, bad.isEmpty(), "1500 seeded random strings: the length equals brute force and the "
                + "LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        String text = randomString(rng, "abc", 1500);
        check(testNumber, longestPalindromicSubsequence(text) == longestPalindromicSubsequenceByLcs(text),
                "a 1500-character string (2.25 million table cells) agrees with the LCS method");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
