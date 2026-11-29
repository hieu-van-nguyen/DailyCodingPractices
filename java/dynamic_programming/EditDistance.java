/*
 * This problem was asked by Google.
 *
 * The edit distance between two strings refers to the minimum number of
 * character insertions, deletions, and substitutions required to change one
 * string to the other. For example, the edit distance between "kitten" and
 * "sitting" is three: substitute the "k" for "s", substitute the "e" for
 * "i", and append a "g".
 *
 * Given two strings, compute the edit distance between them.
 */

public final class EditDistance {

    private EditDistance() {
    }

    /**
     * Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
     * (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
     * at a time since each row only depends on the row above it. Strings are compared char by char (UTF-16 code
     * units).
     *
     * <p>Time Complexity: O(len(a) * len(b))
     * <p>Space Complexity: O(len(b))
     */
    public static int editDistance(String a, String b) {
        if (a.equals(b)) {
            return 0;
        }

        int[] prev = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }

        for (int i = 1; i <= a.length(); i++) {
            int[] curr = new int[b.length() + 1];
            curr[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                if (a.charAt(i - 1) == b.charAt(j - 1)) {
                    curr[j] = prev[j - 1];
                } else {
                    curr[j] = 1 + Math.min(prev[j - 1], Math.min(prev[j], curr[j - 1]));
                }
            }
            prev = curr;
        }

        return prev[b.length()];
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
        String[][] pairs = {
            {"kitten", "sitting"},
            {"", ""},
            {"", "abc"},
            {"abc", ""},
            {"abc", "abc"},
            {"horse", "ros"},
            {"intention", "execution"},
        };
        int[] expected = {3, 0, 3, 3, 0, 3, 5};
        for (int i = 0; i < pairs.length; i++) {
            int result = editDistance(pairs[i][0], pairs[i][1]);
            check(i + 1, result == expected[i], "a='" + pairs[i][0] + "', b='" + pairs[i][1] + "' | Expected: "
                    + expected[i] + ", Got: " + result);
        }

        int number = pairs.length + 1;
        check(number, editDistance("sunday", "saturday") == editDistance("saturday", "sunday")
                        && editDistance("sunday", "saturday") == 3,
                "the distance is symmetric (sunday <-> saturday = 3)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
