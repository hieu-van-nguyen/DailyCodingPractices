/*
 * This problem was asked by Pivotal.
 *
 * A step word is formed by taking a given word, adding a letter, and
 * anagramming the result. For example, starting with the word "APPLE", you
 * can add an "A" and anagram to get "APPEAL".
 *
 * Given a dictionary of words and an input word, create a function that
 * returns all valid step words.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class StepWords {

    private StepWords() {
    }

    private static Map<Integer, Integer> letterCounts(String s) {
        Map<Integer, Integer> counts = new HashMap<>();
        s.toLowerCase(Locale.ROOT).codePoints().forEach(cp -> counts.merge(cp, 1, Integer::sum));
        return counts;
    }

    /**
     * A dictionary word is a step word of {@code word} exactly when it is one letter longer and its multiset of
     * letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
     * every added letter and every anagram: subtracting the input's counts from the candidate's must leave
     * exactly one letter, and the input must have nothing left over. An anagram may be the identity
     * arrangement, so "APPLES" (APPLE plus S, in order) counts.
     *
     * <p>Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
     * without duplicates.
     *
     * <p>Time Complexity: O(D * L) for D dictionary words of length about L
     * <p>Space Complexity: O(alphabet) per comparison
     */
    public static List<String> stepWords(List<String> dictionary, String word) {
        Map<Integer, Integer> target = letterCounts(word);
        int size = word.codePointCount(0, word.length()) + 1;
        List<String> found = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String candidate : dictionary) {
            if (candidate.codePointCount(0, candidate.length()) != size || seen.contains(candidate)) {
                continue;
            }
            Map<Integer, Integer> counts = letterCounts(candidate);
            boolean targetCovered = true;                        // target - counts is empty
            for (Map.Entry<Integer, Integer> entry : target.entrySet()) {
                if (counts.getOrDefault(entry.getKey(), 0) < entry.getValue()) {
                    targetCovered = false;
                    break;
                }
            }
            int extra = 0;                                       // sum of (counts - target)
            for (Map.Entry<Integer, Integer> entry : counts.entrySet()) {
                extra += Math.max(0, entry.getValue() - target.getOrDefault(entry.getKey(), 0));
            }
            if (targetCovered && extra == 1) {
                found.add(candidate);
                seen.add(candidate);
            }
        }
        return found;
    }

    private static String sortedLetters(String s) {
        int[] codePoints = s.toLowerCase(Locale.ROOT).codePoints().toArray();
        Arrays.sort(codePoints);
        return new String(codePoints, 0, codePoints.length);
    }

    /** Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words. */
    public static List<String> stepWordsByTryingLetters(List<String> dictionary, String word) {
        Set<String> reachable = new HashSet<>();
        for (char letter = 'a'; letter <= 'z'; letter++) {
            reachable.add(sortedLetters(word.toLowerCase(Locale.ROOT) + letter));
        }
        List<String> found = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String candidate : dictionary) {
            if (reachable.contains(sortedLetters(candidate))
                    && candidate.codePointCount(0, candidate.length()) == word.codePointCount(0, word.length()) + 1
                    && !seen.contains(candidate)) {
                found.add(candidate);
                seen.add(candidate);
            }
        }
        return found;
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
        List<String> dictionary = List.of("APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY");
        List<String> result = stepWords(dictionary, "APPLE");
        List<String> expected = List.of("APPEAL", "APPLES", "LAPPED", "PAPALE");
        check(1, result.equals(expected), "prompt word APPLE (APPEAL = APPLE + A) | Expected: " + expected + ", Got: " + result);

        result = stepWords(List.of("ABC", "ABCD", "ABDC", "XBCD", "ABCDE"), "ABC");
        check(2, result.equals(List.of("ABCD", "ABDC")), "same letters plus D, in any order | Got: " + result);

        check(3, stepWords(dictionary, "ZZZZ").isEmpty(), "no step words");
        check(4, stepWords(List.of(), "APPLE").isEmpty(), "empty dictionary");

        result = stepWords(List.of("aa", "ab", "ba"), "a");
        check(5, result.equals(List.of("aa", "ab", "ba")), "a one-letter word | Got: " + result);

        result = stepWords(List.of("Apples", "APPLES", "apples"), "apple");
        check(6, result.equals(List.of("Apples", "APPLES", "apples")), "case-insensitive, original spelling kept | Got: " + result);

        result = stepWords(List.of("APPLES", "APPLES"), "APPLE");
        check(7, result.equals(List.of("APPLES")), "duplicates in the dictionary appear once | Got: " + result);

        boolean ok = stepWords(List.of("ABB"), "AB").equals(List.of("ABB")) && stepWords(List.of("AAB"), "AB").equals(List.of("AAB"))
                && stepWords(List.of("ABC"), "AA").isEmpty();
        check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

        Random rng = new Random(94);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(4) + 1;
            for (int i = 0; i < length; i++) {
                sb.append("abc".charAt(rng.nextInt(3)));
            }
            String word = sb.toString();
            List<String> words = new ArrayList<>();
            for (int w = 0; w < 12; w++) {
                StringBuilder candidate = new StringBuilder();
                int candidateLength = rng.nextInt(6) + 1;
                for (int i = 0; i < candidateLength; i++) {
                    candidate.append("abcd".charAt(rng.nextInt(4)));
                }
                words.add(candidate.toString());
            }
            if (!stepWords(words, word).equals(stepWordsByTryingLetters(words, word))) {
                bad++;
            }
        }
        check(9, bad == 0, "500 seeded random cases match the add-a-letter-and-sort oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
