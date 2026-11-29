/*
 * This problem was asked by Google.
 *
 * Given a string, split it into as few strings as possible such that each
 * string is a palindrome.
 *
 * For example, given the input string racecarannakayak, return
 * ["racecar", "anna", "kayak"].
 *
 * Given the input string abc, return ["a", "b", "c"]
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class MinPalindromePartition {

    private MinPalindromePartition() {
    }

    /**
     * Two-stage DP.
     * <ol>
     * <li>isPal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
     * end characters match and its interior s[j+1..i-1) is one (or has length <= 1).</li>
     * <li>best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
     * palindrome: best[i] = best[j] + 1. {@code previous[i]} remembers the chosen j so the pieces can be rebuilt
     * by walking back from the end.</li>
     * </ol>
     * Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
     * the number of pieces is always minimal. An empty string gives an empty list.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n^2) for the palindrome table
     */
    public static List<String> minPalindromePartition(String s) {
        int n = s.length();
        if (n == 0) {
            return new ArrayList<>();
        }

        boolean[][] isPal = new boolean[n + 1][n + 1];
        for (int i = 0; i <= n; i++) {
            isPal[i][i] = true;                       // empty slice
        }
        for (int length = 1; length <= n; length++) {
            for (int j = 0; j + length <= n; j++) {
                int i = j + length;
                if (length == 1) {
                    isPal[j][i] = true;
                } else {
                    isPal[j][i] = s.charAt(j) == s.charAt(i - 1) && isPal[j + 1][i - 1];
                }
            }
        }

        int[] best = new int[n + 1];                  // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
        java.util.Arrays.fill(best, n + 1);
        best[0] = 0;
        int[] previous = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            for (int j = 0; j < i; j++) {
                if (isPal[j][i] && best[j] + 1 < best[i]) {
                    best[i] = best[j] + 1;
                    previous[i] = j;
                }
            }
        }

        List<String> pieces = new ArrayList<>();
        int i = n;
        while (i > 0) {
            pieces.add(s.substring(previous[i], i));
            i = previous[i];
        }
        Collections.reverse(pieces);
        return pieces;
    }

    /** Independent oracle: exhaustively try every first palindrome piece. */
    public static int minPiecesBruteForce(String s) {
        if (s.isEmpty()) {
            return 0;
        }
        int best = Integer.MAX_VALUE;
        for (int k = 1; k <= s.length(); k++) {
            if (isPalindrome(s.substring(0, k))) {
                best = Math.min(best, 1 + minPiecesBruteForce(s.substring(k)));
            }
        }
        return best;
    }

    private static boolean isPalindrome(String text) {
        return new StringBuilder(text).reverse().toString().equals(text);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean valid(String s, List<String> pieces) {
        if (!String.join("", pieces).equals(s)) {
            return false;
        }
        for (String piece : pieces) {
            if (piece.isEmpty() || !isPalindrome(piece)) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        List<String> result = minPalindromePartition("racecarannakayak");
        check(1, result.equals(List.of("racecar", "anna", "kayak")),
                "prompt example | Expected: [racecar, anna, kayak], Got: " + result);

        result = minPalindromePartition("abc");
        check(2, result.equals(List.of("a", "b", "c")), "no palindromes longer than 1 | Expected: [a, b, c], Got: " + result);

        check(3, minPalindromePartition("").isEmpty(), "empty string");
        check(4, minPalindromePartition("a").equals(List.of("a")), "single character");

        result = minPalindromePartition("level");
        check(5, result.equals(List.of("level")), "whole string is a palindrome | Got: " + result);

        result = minPalindromePartition("aab");
        check(6, result.equals(List.of("aa", "b")), "Expected: [aa, b], Got: " + result);

        String s = "abacdc";                // "aba" + "cdc" = 2
        result = minPalindromePartition(s);
        check(7, valid(s, result) && result.size() == 2, "two palindromes | Got: " + result);

        s = "abbaabc";                      // minimality is verified by the oracle
        result = minPalindromePartition(s);
        boolean ok = valid(s, result) && result.size() == minPiecesBruteForce(s);
        check(8, ok, "\"" + s + "\" is minimal and valid | Got: " + result);

        Random rng = new Random(8);
        String alphabet = "abc";
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            StringBuilder sb = new StringBuilder();
            for (int i = rng.nextInt(12); i > 0; i--) {
                sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
            }
            s = sb.toString();
            List<String> pieces = minPalindromePartition(s);
            if (!valid(s, pieces) || pieces.size() != minPiecesBruteForce(s)) {
                bad.add(s + " -> " + pieces);
            }
        }
        check(9, bad.isEmpty(), "500 seeded random strings: valid pieces and minimal count match the oracle | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
