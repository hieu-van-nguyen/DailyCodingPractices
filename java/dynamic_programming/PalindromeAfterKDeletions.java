/*
 * This problem was asked by Google.
 *
 * Given a string which we can delete at most k, return whether you can
 * make a palindrome.
 *
 * For example, given 'waterrfetawx' and a k of 2, you could delete f and x
 * to get 'waterretaw'
 */

public final class PalindromeAfterKDeletions {

    private PalindromeAfterKDeletions() {
    }

    /**
     * The fewest deletions that turn s into a palindrome is
     * len(s) - LPS(s), where LPS is the length of the longest palindromic
     * <em>subsequence</em> (keep that subsequence, delete everything else). LPS(s)
     * equals the longest common subsequence of s and its reverse, computed
     * here with a single rolling DP row. Characters are compared as UTF-16 units.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n)
     */
    public static boolean canMakePalindrome(String s, int k) {
        int n = s.length();
        String reversed = new StringBuilder(s).reverse().toString();

        int[] previous = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            int[] current = new int[n + 1];
            for (int j = 1; j <= n; j++) {
                if (s.charAt(i - 1) == reversed.charAt(j - 1)) {
                    current[j] = previous[j - 1] + 1;
                } else {
                    current[j] = Math.max(previous[j], current[j - 1]);
                }
            }
            previous = current;
        }

        int lps = previous[n];
        return n - lps <= k;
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
        Object[][] testCases = {
            {"waterrfetawx", 2, true},
            {"waterrfetawx", 1, false},     // needs both the f and the x removed
            {"abc", 2, true},
            {"abc", 1, false},
            {"", 0, true},
            {"racecar", 0, true},           // already a palindrome
            {"ab", 0, false},
            {"abcdeca", 2, true},           // keep "acdca"
            {"abcdeca", 1, false},
        };

        for (int i = 0; i < testCases.length; i++) {
            String s = (String) testCases[i][0];
            int k = (Integer) testCases[i][1];
            boolean expected = (Boolean) testCases[i][2];
            boolean result = canMakePalindrome(s, k);
            check(i + 1, result == expected, "s='" + s + "', k=" + k + " | Expected: " + expected + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
