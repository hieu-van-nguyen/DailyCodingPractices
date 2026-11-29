/*
 * This problem was asked by Yelp.
 *
 * Given a mapping of digits to letters (as in a phone number), and a digit
 * string, return all possible letters the number could represent. You can
 * assume each valid number in the mapping is a single digit.
 *
 * For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
 * "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
 *
 * (Normalized the prompt's mapping to all-string keys -- the original text
 * mixed a string key "2" with an int key 3.)
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class PhoneLetterCombinations {

    public static final Map<String, List<String>> DEFAULT_MAPPING = Map.of(
            "2", List.of("a", "b", "c"),
            "3", List.of("d", "e", "f"),
            "4", List.of("g", "h", "i"),
            "5", List.of("j", "k", "l"),
            "6", List.of("m", "n", "o"),
            "7", List.of("p", "q", "r", "s"),
            "8", List.of("t", "u", "v"),
            "9", List.of("w", "x", "y", "z"));

    private PhoneLetterCombinations() {
    }

    /** Same as {@link #letterCombinations(String, Map)} using {@link #DEFAULT_MAPPING}. */
    public static List<String> letterCombinations(String digits) {
        return letterCombinations(digits, null);
    }

    /**
     * Backtracking: build up one combination at a time, choosing each possible letter for the current digit
     * before recursing into the rest of the digit string. The order digits/letters are explored in directly
     * produces the combinations in lexicographic order. A {@code null} mapping means {@link #DEFAULT_MAPPING};
     * an empty digit string returns an empty list; a digit missing from the mapping has no letters, so the
     * result is empty.
     *
     * <p>Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
     * <p>Space Complexity: O(n) recursion depth, plus O(4^n) for the output
     */
    public static List<String> letterCombinations(String digits, Map<String, List<String>> mapping) {
        Map<String, List<String>> map = mapping == null ? DEFAULT_MAPPING : mapping;
        List<String> result = new ArrayList<>();
        if (digits.isEmpty()) {
            return result;
        }
        backtrack(digits, 0, new StringBuilder(), map, result);
        return result;
    }

    private static void backtrack(String digits, int index, StringBuilder current, Map<String, List<String>> mapping,
                                  List<String> result) {
        if (index == digits.length()) {
            result.add(current.toString());
            return;
        }
        for (String letter : mapping.getOrDefault(String.valueOf(digits.charAt(index)), List.of())) {
            int length = current.length();
            current.append(letter);
            backtrack(digits, index + 1, current, mapping, result);
            current.setLength(length);
        }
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
        String[] inputs = {"23", "", "2", "7"};
        List<List<String>> expected = List.of(
                List.of("ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"),
                List.of(),
                List.of("a", "b", "c"),
                List.of("p", "q", "r", "s"));
        for (int i = 0; i < inputs.length; i++) {
            List<String> result = letterCombinations(inputs[i]);
            check(i + 1, result.equals(expected.get(i)),
                    "digits='" + inputs[i] + "' | Expected: " + expected.get(i) + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
