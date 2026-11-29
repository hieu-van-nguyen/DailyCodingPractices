/*
 * This problem was asked by Square.
 *
 * Given a string and a set of characters, return the shortest substring
 * containing all the characters in the set.
 *
 * For example, given the string "figehaeci" and the set of characters
 * {a, e, i}, you should return "aeci".
 *
 * If there is no substring containing all the characters in the set,
 * return null.
 */

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class ShortestSubstringWithChars {

    private ShortestSubstringWithChars() {
    }

    /**
     * Variable-size sliding window. Expand {@code right} one character at a time, tracking how many times each
     * needed character appears in the window and how many <em>distinct</em> needed characters are currently
     * covered ({@code formed}). Whenever every needed character is covered, record the window if it's the
     * shortest so far, then shrink from {@code left} until coverage breaks, and keep expanding.
     *
     * <p>An empty character set is trivially satisfied by the empty string. Ties for shortest return the
     * leftmost window. Returns {@code null} when no substring contains every character of the set.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), where k is the size of the character set
     */
    public static String shortestSubstring(String s, Set<Character> chars) {
        Set<Character> need = Set.copyOf(chars);
        if (need.isEmpty()) {
            return "";
        }

        Map<Character, Integer> counts = new HashMap<>();
        int formed = 0;
        int bestStart = -1;
        int bestEnd = -1;
        int left = 0;

        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            if (need.contains(ch)) {
                if (counts.merge(ch, 1, Integer::sum) == 1) {
                    formed++;
                }
            }

            while (formed == need.size()) {
                if (bestStart < 0 || right - left + 1 < bestEnd - bestStart) {
                    bestStart = left;
                    bestEnd = right + 1;
                }
                char leftCh = s.charAt(left);
                if (need.contains(leftCh)) {
                    if (counts.merge(leftCh, -1, Integer::sum) == 0) {
                        formed--;
                    }
                }
                left++;
            }
        }

        return bestStart < 0 ? null : s.substring(bestStart, bestEnd);
    }

    /** Independent oracle: check every substring, shortest first, leftmost first. */
    public static String shortestSubstringBruteForce(String s, Set<Character> chars) {
        if (chars.isEmpty()) {
            return "";
        }
        for (int length = 1; length <= s.length(); length++) {
            for (int start = 0; start + length <= s.length(); start++) {
                String candidate = s.substring(start, start + length);
                boolean all = true;
                for (char c : chars) {
                    if (candidate.indexOf(c) < 0) {
                        all = false;
                        break;
                    }
                }
                if (all) {
                    return candidate;
                }
            }
        }
        return null;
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
        String[] strings = {"figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"};
        List<Set<Character>> sets = List.of(Set.of('a', 'e', 'i'), Set.of('z'), Set.of('a'), Set.of('a', 'b'), Set.of('a'),
                Set.<Character>of(), Set.of('A', 'B', 'C'));
        String[] expecteds = {"aeci", null, "a", "ab", null, "", "BANC"};   // "aab" shrinks past the duplicate 'a'

        int number = 0;
        for (int i = 0; i < strings.length; i++) {
            number++;
            String result = shortestSubstring(strings[i], sets.get(i));
            boolean ok = expecteds[i] == null ? result == null : expecteds[i].equals(result);
            check(number, ok, "s=\"" + strings[i] + "\", chars=" + new TreeSet<>(sets.get(i)) + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        // Extra (Java): seeded random strings match the exhaustive oracle.
        number++;
        Random rng = new Random(61);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(16);
            for (int i = 0; i < length; i++) {
                sb.append((char) ('a' + rng.nextInt(5)));
            }
            Set<Character> chars = new java.util.HashSet<>();
            int count = rng.nextInt(4);
            for (int i = 0; i < count; i++) {
                chars.add((char) ('a' + rng.nextInt(5)));
            }
            String s = sb.toString();
            String got = shortestSubstring(s, chars);
            String want = shortestSubstringBruteForce(s, chars);
            if (got == null ? want != null : !got.equals(want)) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random strings match the exhaustive oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
