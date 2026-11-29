/*
 * This problem was asked by Microsoft.
 *
 * Given a string and a pattern, find the starting indices of all
 * occurrences of the pattern in the string. For example, given the string
 * "abracadabra" and the pattern "abr", you should return [0, 7]
 *
 * This problem was asked by Dropbox.
 *
 * Implement an efficient string matching algorithm.
 *
 * That is, given a string of length N and a pattern of length k, write a
 * program that searches for the pattern in the string with less than
 * O(N * k) worst-case time complexity.
 *
 * If the pattern is found, return the start index of its location. If not,
 * return False.
 *
 * (The second prompt is the same KMP search, stopping at the first match:
 * `findFirstOccurrence`. In Java "False" is expressed as a null Integer.)
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class FindPatternOccurrences {

    private FindPatternOccurrences() {
    }

    /** fail[i] = length of the longest proper prefix of pattern[0..i] that is also its suffix. */
    private static int[] failureTable(String pattern) {
        int[] fail = new int[pattern.length()];
        int k = 0;
        for (int i = 1; i < pattern.length(); i++) {
            while (k > 0 && pattern.charAt(i) != pattern.charAt(k)) {
                k = fail[k - 1];
            }
            if (pattern.charAt(i) == pattern.charAt(k)) {
                k++;
            }
            fail[i] = k;
        }
        return fail;
    }

    /**
     * Knuth-Morris-Pratt. First build {@code fail}, where fail[i] is the length of the longest proper prefix of
     * pattern[0..i] that is also its suffix. While scanning the text, a mismatch falls back to fail[matched - 1]
     * instead of restarting, so no text character is examined twice. After a full match, fall back the same way
     * so overlapping occurrences are found too ("aa" occurs three times in "aaaa").
     *
     * <p>Returns the start indices in increasing order. An empty pattern is rejected with
     * {@link IllegalArgumentException} because it matches at every position and the intended answer is unclear.
     *
     * <p>Time Complexity: O(n + m)
     * <p>Space Complexity: O(m)
     */
    public static List<Integer> findAllOccurrences(String text, String pattern) {
        if (pattern.isEmpty()) {
            throw new IllegalArgumentException("pattern must not be empty");
        }
        int[] fail = failureTable(pattern);
        List<Integer> matches = new ArrayList<>();
        int matched = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            while (matched > 0 && c != pattern.charAt(matched)) {
                matched = fail[matched - 1];
            }
            if (c == pattern.charAt(matched)) {
                matched++;
            }
            if (matched == pattern.length()) {
                matches.add(i - pattern.length() + 1);
                matched = fail[matched - 1];
            }
        }
        return matches;
    }

    /**
     * The same Knuth-Morris-Pratt scan, stopping at the first full match, so the worst case stays O(N + k)
     * (never O(N * k)) and a match near the start returns without reading the rest of the text. Returns the
     * start index of the first occurrence, or {@code null} when there is none (the Python returns False; a null
     * Integer keeps index 0 distinct from "not found"). An empty pattern throws
     * {@link IllegalArgumentException}, as in {@link #findAllOccurrences}.
     *
     * <p>Time Complexity: O(N + k)
     * <p>Space Complexity: O(k)
     */
    public static Integer findFirstOccurrence(String text, String pattern) {
        if (pattern.isEmpty()) {
            throw new IllegalArgumentException("pattern must not be empty");
        }
        int[] fail = failureTable(pattern);
        int matched = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            while (matched > 0 && c != pattern.charAt(matched)) {
                matched = fail[matched - 1];
            }
            if (c == pattern.charAt(matched)) {
                matched++;
            }
            if (matched == pattern.length()) {
                return i - pattern.length() + 1;
            }
        }
        return null;
    }

    /** Independent oracle: compare the pattern at every start position. */
    public static List<Integer> findAllOccurrencesBruteForce(String text, String pattern) {
        List<Integer> result = new ArrayList<>();
        for (int i = 0; i <= text.length() - pattern.length(); i++) {
            if (text.startsWith(pattern, i)) {
                result.add(i);
            }
        }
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

    private static String randomString(Random rng, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append(rng.nextBoolean() ? 'a' : 'b');
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String[][] cases = {
            {"abracadabra", "abr"}, {"abracadabra", "a"}, {"aaaa", "aa"}, {"abcdef", "xyz"}, {"abc", "abc"},
            {"abc", "abcd"}, {"", "a"}, {"ababababab", "abab"}, {"aabaaabaaac", "aabaaac"}, {"mississippi", "issi"},
        };
        List<List<Integer>> expecteds = List.of(
                List.of(0, 7), List.of(0, 3, 5, 7, 10), List.of(0, 1, 2),     // overlapping matches
                List.of(), List.of(0), List.of(),                              // pattern longer than text
                List.of(), List.of(0, 2, 4, 6), List.of(4),                    // forces KMP fallbacks
                List.of(1, 4));
        int number = 0;
        for (int i = 0; i < cases.length; i++) {
            number++;
            List<Integer> result = findAllOccurrences(cases[i][0], cases[i][1]);
            check(number, result.equals(expecteds.get(i)), "text='" + cases[i][0] + "', pattern='" + cases[i][1]
                    + "' | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        number++;
        boolean threw = false;
        try {
            findAllOccurrences("abc", "");
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "empty pattern raises IllegalArgumentException");

        number++;
        Random rng = new Random(36);
        int bad = 0;
        for (int round = 0; round < 600; round++) {
            String text = randomString(rng, rng.nextInt(17));
            String pattern = randomString(rng, 1 + rng.nextInt(5));
            if (!findAllOccurrences(text, pattern).equals(findAllOccurrencesBruteForce(text, pattern))) {
                bad++;
            }
        }
        check(number, bad == 0, "600 seeded random cases match the brute-force scan | Bad: " + bad);

        Object[][] firstCases = {
            {"abracadabra", "cad", 4}, {"abracadabra", "abr", 0}, {"abracadabra", "xyz", null}, {"aaaa", "aa", 0},
            {"mississippi", "issip", 4}, {"abc", "abcd", null}, {"", "a", null},
        };
        for (Object[] c : firstCases) {
            number++;
            Integer expected = (Integer) c[2];
            Integer result = findFirstOccurrence((String) c[0], (String) c[1]);
            boolean ok = expected == null ? result == null : result != null && result.equals(expected);
            check(number, ok, "first occurrence of '" + c[1] + "' in '" + c[0] + "' | Expected: " + expected
                    + ", Got: " + result);
        }

        number++;
        bad = 0;
        for (int round = 0; round < 600; round++) {
            String text = randomString(rng, rng.nextInt(17));
            String pattern = randomString(rng, 1 + rng.nextInt(5));
            int expected = text.indexOf(pattern);
            Integer result = findFirstOccurrence(text, pattern);
            if ((result == null) != (expected == -1) || (expected != -1 && result != expected)) {
                bad++;
            }
        }
        check(number, bad == 0, "600 seeded random cases match String.indexOf, with null (not 0) for no match | Bad: " + bad);

        number++;
        // Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
        String text = "a".repeat(200000);
        String pattern = "a".repeat(1000) + "b";
        long started = System.nanoTime();
        Integer result = findFirstOccurrence(text, pattern);
        double elapsed = (System.nanoTime() - started) / 1e9;
        check(number, result == null && elapsed < 2, "a naive-scan worst case (200000 x 1001) finishes in linear time | "
                + String.format("%.3f", elapsed) + "s");

        number++;
        threw = false;
        try {
            findFirstOccurrence("abc", "");
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "empty pattern raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
