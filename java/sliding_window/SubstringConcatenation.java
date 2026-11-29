/*
 * This problem was asked by Dropbox.
 *
 * Given a string s and a list of words words, where each word is the same
 * length, find all starting indices of substrings in s that is a
 * concatenation of every word in words exactly once.
 *
 * For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
 * return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
 * index 13.
 *
 * Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
 * there are no substrings composed of "dog" and "cat" in s.
 *
 * The order of the indices does not matter.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class SubstringConcatenation {

    private SubstringConcatenation() {
    }

    private static Map<String, Integer> countWords(List<String> words) {
        Map<String, Integer> counts = new HashMap<>();
        for (String word : words) {
            counts.merge(word, 1, Integer::sum);
        }
        return counts;
    }

    /**
     * Let L be the common word length and m the number of words. A match is a window of length L * m that splits
     * into m consecutive L-sized chunks whose multiset equals {@code words}. Any start index falls into one of L
     * residue classes mod L, so slide a word-sized window separately within each class: add the word entering on
     * the right, and whenever a word is over-represented drop words from the left until it is fine again. When
     * the window holds exactly m valid words, record the start. Repeated words in {@code words} are handled by
     * counting multiplicities, and a word must be used exactly as many times as it appears.
     *
     * <p>Returns the matching start indices in increasing order. An empty {@code words} list (or an empty
     * string) returns an empty list.
     *
     * <p>Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
     * <p>Space Complexity: O(m)
     */
    public static List<Integer> findConcatenations(String s, List<String> words) {
        List<Integer> results = new ArrayList<>();
        if (words.isEmpty() || s.isEmpty()) {
            return results;
        }

        int wordLen = words.get(0).length();
        int totalWords = words.size();
        Map<String, Integer> need = countWords(words);

        for (int offset = 0; offset < wordLen; offset++) {
            int left = offset;
            Map<String, Integer> window = new HashMap<>();
            int matched = 0;
            for (int right = offset; right < s.length() - wordLen + 1; right += wordLen) {
                String word = s.substring(right, right + wordLen);
                if (need.containsKey(word)) {
                    window.merge(word, 1, Integer::sum);
                    matched++;
                    while (window.get(word) > need.get(word)) {
                        String dropped = s.substring(left, left + wordLen);
                        window.merge(dropped, -1, Integer::sum);
                        matched--;
                        left += wordLen;
                    }
                    if (matched == totalWords) {
                        results.add(left);
                        String dropped = s.substring(left, left + wordLen);
                        window.merge(dropped, -1, Integer::sum);
                        matched--;
                        left += wordLen;
                    }
                } else {
                    window.clear();
                    matched = 0;
                    left = right + wordLen;
                }
            }
        }

        Collections.sort(results);
        return results;
    }

    /** Independent oracle: test every start by chunking and comparing multisets. */
    public static List<Integer> findConcatenationsBruteForce(String s, List<String> words) {
        List<Integer> results = new ArrayList<>();
        if (words.isEmpty() || s.isEmpty()) {
            return results;
        }
        int wordLen = words.get(0).length();
        int total = words.size();
        Map<String, Integer> need = countWords(words);
        for (int i = 0; i <= s.length() - wordLen * total; i++) {
            List<String> chunks = new ArrayList<>();
            for (int k = 0; k < total; k++) {
                chunks.add(s.substring(i + k * wordLen, i + (k + 1) * wordLen));
            }
            if (countWords(chunks).equals(need)) {
                results.add(i);
            }
        }
        return results;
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
        Object[][] cases = {
            {"dogcatcatcodecatdog", List.of("cat", "dog"), List.of(0, 13)},
            {"barfoobazbitbyte", List.of("dog", "cat"), List.of()},
            {"barfoothefoobarman", List.of("foo", "bar"), List.of(0, 9)},
            {"wordgoodgoodgoodbestword", List.of("word", "good", "best", "word"), List.of()},
            {"wordgoodgoodgoodbestword", List.of("word", "good", "best", "good"), List.of(8)},
            {"aaaa", List.of("aa", "aa"), List.of(0)},                    // non-overlapping chunks only
            {"aaa", List.of("a", "a"), List.of(0, 1)},                    // overlapping windows both count
            {"", List.of("a"), List.of()},
            {"abc", List.of(), List.of()},
            {"lingmindraboofooowingdingbarrwingmonkeypoundcake", List.of("fooo", "barr", "wing", "ding", "wing"),
                List.of(13)},
            {"catcat", List.of("cat", "dog"), List.of()},                 // each word must be used exactly once
        };
        int number = 0;
        for (Object[] c : cases) {
            number++;
            String s = (String) c[0];
            @SuppressWarnings("unchecked")
            List<String> words = (List<String>) c[1];
            @SuppressWarnings("unchecked")
            List<Integer> expected = (List<Integer>) c[2];
            List<Integer> result = findConcatenations(s, words);
            check(number, result.equals(expected), "s=\"" + s + "\", words=" + words + " | Expected: " + expected
                    + ", Got: " + result);
        }

        number++;
        java.util.Random rng = new java.util.Random(4);
        List<String> mismatches = new ArrayList<>();
        for (int round = 0; round < 400; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(15);
            for (int i = 0; i < length; i++) {
                sb.append(rng.nextBoolean() ? 'a' : 'b');
            }
            String s = sb.toString();
            int wordLen = 1 + rng.nextInt(2);
            List<String> words = new ArrayList<>();
            int count = 1 + rng.nextInt(3);
            for (int w = 0; w < count; w++) {
                StringBuilder word = new StringBuilder();
                for (int i = 0; i < wordLen; i++) {
                    word.append(rng.nextBoolean() ? 'a' : 'b');
                }
                words.add(word.toString());
            }
            if (!findConcatenations(s, words).equals(findConcatenationsBruteForce(s, words))) {
                mismatches.add(s + " " + words);
            }
        }
        check(number, mismatches.isEmpty(), "400 seeded random cases (repeated words included) match the oracle | "
                + "Mismatches: " + mismatches.subList(0, Math.min(2, mismatches.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
