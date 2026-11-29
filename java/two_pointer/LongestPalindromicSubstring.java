/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the longest palindromic contiguous substring. If
 * there are more than one with the maximum length, return any one.
 *
 * For example, the longest palindromic substring of "aabcdcb" is "bcdcb".
 * The longest palindromic substring of "bananas" is "anana".
 */

import java.util.Random;

public final class LongestPalindromicSubstring {

    private LongestPalindromicSubstring() {
    }

    /**
     * Expand around center: every palindrome has either a single character center (odd length) or a gap between
     * two characters as its center (even length). Trying both kinds of center for every position and growing
     * outward with two pointers while characters match finds the longest palindrome without the O(n^2) space a
     * full DP table would need. A null or empty string gives "". Characters are compared as UTF-16 chars.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(1) (excluding the returned substring)
     */
    public static String longestPalindromicSubstring(String s) {
        if (s == null || s.isEmpty()) {
            return "";
        }

        int start = 0;
        int end = 0;

        for (int i = 0; i < s.length(); i++) {
            int[] odd = expand(s, i, i);
            if (odd[1] - odd[0] > end - start) {
                start = odd[0];
                end = odd[1];
            }

            int[] even = expand(s, i, i + 1);
            if (even[1] - even[0] > end - start) {
                start = even[0];
                end = even[1];
            }
        }

        return s.substring(start, end + 1);
    }

    /** Grows outward from (left, right) while the characters match; returns the last valid bounds. */
    private static int[] expand(String s, int left, int right) {
        while (left >= 0 && right < s.length() && s.charAt(left) == s.charAt(right)) {
            left--;
            right++;
        }
        return new int[]{left + 1, right - 1};
    }

    /** Independent oracle: length of the longest palindromic substring by checking every substring. */
    public static int longestPalindromeLengthBruteForce(String s) {
        int best = 0;
        for (int i = 0; i < s.length(); i++) {
            for (int j = i; j < s.length(); j++) {
                if (j - i + 1 > best && isPalindrome(s.substring(i, j + 1))) {
                    best = j - i + 1;
                }
            }
        }
        return best;
    }

    private static boolean isPalindrome(String s) {
        return new StringBuilder(s).reverse().toString().equals(s);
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
        String[][] cases = {
            {"aabcdcb", "bcdcb"},
            {"bananas", "anana"},
            {"", ""},
            {"a", "a"},
            {"aa", "aa"},
            {"ab", "a"},         // any single character is a valid longest palindrome
            {"racecar", "racecar"},
        };

        int number = 0;
        for (String[] c : cases) {
            number++;
            String s = c[0];
            String expectedOneOption = c[1];
            String result = longestPalindromicSubstring(s);
            boolean ok = isPalindrome(result) && result.length() == expectedOneOption.length() && s.contains(result);
            check(number, ok, "Input: \"" + s + "\" | Got: \"" + result + "\" (len " + result.length()
                    + ", expected len " + expectedOneOption.length() + ")");
        }

        // Extra (Java): random strings over a tiny alphabet against the every-substring oracle; null gives "".
        number++;
        Random rng = new Random(5);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(20);
            for (int i = 0; i < length; i++) {
                sb.append("abc".charAt(rng.nextInt(3)));
            }
            String s = sb.toString();
            String result = longestPalindromicSubstring(s);
            if (!isPalindrome(result) || !s.contains(result) || result.length() != longestPalindromeLengthBruteForce(s)) {
                bad++;
            }
        }
        check(number, bad == 0 && longestPalindromicSubstring(null).isEmpty(),
                "500 seeded random strings match the every-substring oracle; null gives \"\" | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
