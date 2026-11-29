/*
 * This problem was asked by Quora.
 *
 * Given a string, find the palindrome that can be made by inserting the
 * fewest number of characters as possible anywhere in the word. If there is
 * more than one palindrome of minimum length that can be made, return the
 * lexicographically earliest one (the first one alphabetically).
 *
 * For example, given the string "race", you should return "ecarace", since
 * we can add three letters to it (which is the smallest amount to make a
 * palindrome). There are seven other palindromes that can be made from
 * "race" by adding three letters, but "ecarace" comes first alphabetically.
 *
 * As another example, given the string "google", you should return
 * "elgoogle".
 */

import java.util.HashMap;
import java.util.Map;

public final class PalindromeByInsertion {

    private PalindromeByInsertion() {
    }

    /**
     * Recursive, memoized construction over the range [i, j] of the
     * original string. When s[i] == s[j], they can anchor the outer pair of
     * the palindrome directly, so recurse on the inner range. Otherwise one
     * character must be inserted: either mirror s[i] onto the far end
     * (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
     * mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
     * candidates keep every original character in its original order --
     * only a single new character is added at this level. Whichever
     * candidate is shorter wins; ties are broken lexicographically.
     *
     * <p>Time Complexity: O(n^2) states, each doing O(n) string concatenation
     * -&gt; O(n^3) worst case.
     * <p>Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
     */
    public static String shortestPalindrome(String s) {
        if (s.isEmpty()) {
            return "";
        }
        return build(s, 0, s.length() - 1, new HashMap<>());
    }

    private static String build(String s, int i, int j, Map<Long, String> memo) {
        if (i > j) {
            return "";
        }
        if (i == j) {
            return String.valueOf(s.charAt(i));
        }
        long key = (long) i * s.length() + j;
        String cached = memo.get(key);
        if (cached != null) {
            return cached;
        }

        String result;
        if (s.charAt(i) == s.charAt(j)) {
            result = s.charAt(i) + build(s, i + 1, j - 1, memo) + s.charAt(j);
        } else {
            String insertAfter = s.charAt(i) + build(s, i + 1, j, memo) + s.charAt(i);
            String insertBefore = s.charAt(j) + build(s, i, j - 1, memo) + s.charAt(j);
            if (insertAfter.length() < insertBefore.length()) {
                result = insertAfter;
            } else if (insertBefore.length() < insertAfter.length()) {
                result = insertBefore;
            } else {
                result = insertAfter.compareTo(insertBefore) <= 0 ? insertAfter : insertBefore;
            }
        }

        memo.put(key, result);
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
        String[][] testCases = {
            {"race", "ecarace"},
            {"google", "elgoogle"},
            {"", ""},
            {"a", "a"},
            {"aa", "aa"},
            {"ab", "aba"},
        };

        for (int i = 0; i < testCases.length; i++) {
            String result = shortestPalindrome(testCases[i][0]);
            check(i + 1, result.equals(testCases[i][1]), "Input: '" + testCases[i][0] + "' | Expected: '"
                    + testCases[i][1] + "', Got: '" + result + "'");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
