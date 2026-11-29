/*
 * This problem was asked by YouTube.
 *
 * Write a program that computes the length of the longest common
 * subsequence of three given strings. For example, given "epidemiologist",
 * "refrigeration", and "supercalifragilisticexpialodocious", it should
 * return 5, since the longest common subsequence is "eieio"
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class LcsThreeStrings {

    private LcsThreeStrings() {
    }

    /**
     * The two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of the prefixes
     * a[:i], b[:j], c[:k]:
     *
     * <pre>
     * if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
     * else: the best of dropping the last character of one string:
     *       max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
     * </pre>
     *
     * Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept.
     *
     * <p>Time Complexity: O(n * m * p)
     * <p>Space Complexity: O(m * p)
     */
    public static int lcs3Length(String a, String b, String c) {
        int m = b.length();
        int p = c.length();
        int[][] previous = new int[m + 1][p + 1];
        for (int i = 1; i <= a.length(); i++) {
            int[][] current = new int[m + 1][p + 1];
            for (int j = 1; j <= m; j++) {
                for (int k = 1; k <= p; k++) {
                    if (a.charAt(i - 1) == b.charAt(j - 1) && b.charAt(j - 1) == c.charAt(k - 1)) {
                        current[j][k] = previous[j - 1][k - 1] + 1;
                    } else {
                        current[j][k] = Math.max(previous[j][k], Math.max(current[j - 1][k], current[j][k - 1]));
                    }
                }
            }
            previous = current;
        }
        return previous[m][p];
    }

    /**
     * Independent oracle: longest subsequence of the shortest string that is also one of the others (every
     * subset of the shortest string's positions is tried, so the shortest string may have at most 30
     * characters).
     */
    public static int lcs3BruteForce(String a, String b, String c) {
        String[] sorted = {a, b, c};
        java.util.Arrays.sort(sorted, java.util.Comparator.comparingInt(String::length));
        String shortest = sorted[0];
        if (shortest.length() > 30) {
            throw new IllegalArgumentException("the brute-force oracle supports at most 30 characters");
        }
        int best = 0;
        for (int mask = 1; mask < (1 << shortest.length()); mask++) {
            int length = Integer.bitCount(mask);
            if (length <= best) {
                continue;
            }
            StringBuilder candidate = new StringBuilder();
            for (int i = 0; i < shortest.length(); i++) {
                if ((mask >> i & 1) == 1) {
                    candidate.append(shortest.charAt(i));
                }
            }
            if (isSubsequence(candidate, sorted[1]) && isSubsequence(candidate, sorted[2])) {
                best = length;
            }
        }
        return best;
    }

    private static boolean isSubsequence(CharSequence small, String big) {
        int at = 0;
        for (int i = 0; i < big.length() && at < small.length(); i++) {
            if (big.charAt(i) == small.charAt(at)) {
                at++;
            }
        }
        return at == small.length();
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
        int result = lcs3Length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious");
        check(1, result == 5, "prompt example (eieio) | Expected: 5, Got: " + result);

        String[][] triples = {
            {"abc", "abc", "abc"},
            {"abc", "def", "ghi"},
            {"", "abc", "abc"},
            {"abcd", "acbd", "abdc"},               // "abd" is in all three
            {"aaaa", "aa", "aaa"},
            {"xyz", "xyz", ""},
            {"axbycz", "abc", "aabbcc"},
        };
        int[] expected = {3, 0, 0, 3, 2, 0, 3};
        int number = 1;
        for (int i = 0; i < triples.length; i++) {
            number++;
            result = lcs3Length(triples[i][0], triples[i][1], triples[i][2]);
            check(number, result == expected[i], "'" + triples[i][0] + "', '" + triples[i][1] + "', '" + triples[i][2]
                    + "' | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        boolean ok = lcs3Length("abcde", "bdxe", "xbde") == 3 && lcs3Length("xbde", "abcde", "bdxe") == 3
                && lcs3Length("bdxe", "xbde", "abcde") == 3;
        check(number, ok, "argument order does not matter (bde) | Expected: 3");

        number++;
        Random rng = new Random(35);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            String[] strings = new String[3];
            for (int s = 0; s < 3; s++) {
                StringBuilder sb = new StringBuilder();
                int length = rng.nextInt(8);
                for (int i = 0; i < length; i++) {
                    sb.append("abc".charAt(rng.nextInt(3)));
                }
                strings[s] = sb.toString();
            }
            if (lcs3Length(strings[0], strings[1], strings[2]) != lcs3BruteForce(strings[0], strings[1], strings[2])) {
                bad.add(String.join("/", strings));
            }
        }
        check(number, bad.isEmpty(), "300 seeded random triples match the subsequence-enumeration oracle | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
