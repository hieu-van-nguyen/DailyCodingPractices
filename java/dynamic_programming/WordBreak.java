/*
 * This problem was asked by Microsoft.
 *
 * Given a dictionary of words and a string made up of those words (no
 * spaces), return the original sentence in a list. If there is more than
 * one possible reconstruction, return any of them. If there is no possible
 * reconstruction, then return null.
 *
 * For example, given the set of words 'quick', 'brown', 'the', 'fox', and
 * the string "thequickbrownfox", you should return
 * ['the', 'quick', 'brown', 'fox'].
 *
 * Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
 * string "bedbathandbeyond", return either
 * ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class WordBreak {

    private WordBreak() {
    }

    /**
     * Top-down search with memoization keyed on the starting index. At each index, try every prefix of the
     * remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
     * reconstruction. Failed indices are memoized as null so we never re-explore a dead suffix.
     *
     * <p>Returns the list of words, an empty list for the empty string, or null when no reconstruction exists.
     *
     * <p>Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
     * worst case.
     * <p>Space Complexity: O(n) for the memo and recursion stack.
     */
    public static List<String> wordBreak(String s, Set<String> words) {
        return helper(s, words, 0, new HashMap<>());
    }

    private static List<String> helper(String s, Set<String> words, int start, Map<Integer, List<String>> memo) {
        if (start == s.length()) {
            return new ArrayList<>();
        }
        if (memo.containsKey(start)) {
            return memo.get(start);
        }

        List<String> result = null;
        for (int end = start + 1; end <= s.length(); end++) {
            String word = s.substring(start, end);
            if (words.contains(word)) {
                List<String> rest = helper(s, words, end, memo);
                if (rest != null) {
                    result = new ArrayList<>();
                    result.add(word);
                    result.addAll(rest);
                    break;
                }
            }
        }

        memo.put(start, result);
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
        Set<String> words1 = Set.of("quick", "brown", "the", "fox");
        Set<String> words2 = Set.of("bed", "bath", "bedbath", "and", "beyond");
        Set<String> words3 = Set.of("a", "aa");

        List<String> result = wordBreak("thequickbrownfox", words1);
        check(1, List.of("the", "quick", "brown", "fox").equals(result),
                "Input: \"thequickbrownfox\" | Expected: [the, quick, brown, fox], Got: " + result);

        // Two valid answers, so either is accepted.
        result = wordBreak("bedbathandbeyond", words2);
        boolean ok = List.of("bed", "bath", "and", "beyond").equals(result) || List.of("bedbath", "and", "beyond").equals(result);
        check(2, ok, "Input: \"bedbathandbeyond\" | Got: " + result);

        result = wordBreak("aaab", words3);
        check(3, result == null, "Input: \"aaab\" (no valid reconstruction) | Expected: null, Got: " + result);

        result = wordBreak("", words1);
        check(4, result != null && result.isEmpty(), "Input: \"\" (empty string reconstructs to no words) | Expected: [], Got: " + result);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
