/*
 * This problem was asked by Google.
 *
 * Given a word W and a string S, find all starting indices in S which are
 * anagrams of W.
 *
 * For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class AnagramIndices {

    private AnagramIndices() {
    }

    /**
     * Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
     * incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
     * window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
     * real entries. Characters are UTF-16 chars.
     *
     * <p>An empty W has no meaningful anagram positions, so it returns an empty list.
     *
     * <p>Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
     * compares two small count tables)
     * <p>Space Complexity: O(k)
     */
    public static List<Integer> findAnagramIndices(String w, String s) {
        int size = w.length();
        List<Integer> indices = new ArrayList<>();
        if (size == 0 || size > s.length()) {
            return indices;
        }

        Map<Character, Integer> need = new HashMap<>();
        for (int i = 0; i < size; i++) {
            need.merge(w.charAt(i), 1, Integer::sum);
        }
        Map<Character, Integer> window = new HashMap<>();
        for (int i = 0; i < size; i++) {
            window.merge(s.charAt(i), 1, Integer::sum);
        }

        for (int start = 0; start <= s.length() - size; start++) {
            if (start > 0) {
                char leaving = s.charAt(start - 1);
                if (window.merge(leaving, -1, Integer::sum) == 0) {
                    window.remove(leaving);
                }
                window.merge(s.charAt(start + size - 1), 1, Integer::sum);
            }
            if (window.equals(need)) {
                indices.add(start);
            }
        }
        return indices;
    }

    /** Independent oracle: sort every window and compare it with the sorted word. */
    public static List<Integer> findAnagramIndicesBySorting(String w, String s) {
        List<Integer> indices = new ArrayList<>();
        int size = w.length();
        if (size == 0 || size > s.length()) {
            return indices;
        }
        char[] sortedW = w.toCharArray();
        Arrays.sort(sortedW);
        for (int start = 0; start + size <= s.length(); start++) {
            char[] window = s.substring(start, start + size).toCharArray();
            Arrays.sort(window);
            if (Arrays.equals(window, sortedW)) {
                indices.add(start);
            }
        }
        return indices;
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
        String[] ws = {"ab", "aa", "abc", "", "a", "abc", "ab"};
        String[] ss = {"abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"};
        List<List<Integer>> expecteds = List.of(
                List.of(0, 3, 4),
                List.of(0, 1, 2),           // overlapping matches
                List.of(),                  // W longer than S
                List.of(),
                List.of(),
                List.of(0, 6),
                List.of(0, 1, 2));

        int number = 0;
        for (int i = 0; i < ws.length; i++) {
            number++;
            List<Integer> result = findAnagramIndices(ws[i], ss[i]);
            check(number, result.equals(expecteds.get(i)), "W=\"" + ws[i] + "\", S=\"" + ss[i] + "\" | Expected: "
                    + expecteds.get(i) + ", Got: " + result);
        }

        // Extra (Java): seeded random strings match the sort-every-window oracle.
        number++;
        Random rng = new Random(33);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            StringBuilder w = new StringBuilder();
            StringBuilder s = new StringBuilder();
            int wl = rng.nextInt(5);
            int sl = rng.nextInt(16);
            for (int i = 0; i < wl; i++) {
                w.append((char) ('a' + rng.nextInt(3)));
            }
            for (int i = 0; i < sl; i++) {
                s.append((char) ('a' + rng.nextInt(3)));
            }
            if (!findAnagramIndices(w.toString(), s.toString()).equals(findAnagramIndicesBySorting(w.toString(), s.toString()))) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random strings match sorting every window | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
