/*
 * This problem was asked by Amazon.
 *
 * Given a string s and an integer k, break up the string into multiple
 * lines such that each line has a length of k or less. You must break it
 * up so that words don't break across lines. Each line has to have the
 * maximum possible amount of words. If there's no way to break the text
 * up, then return null.
 *
 * You can assume that there are no spaces at the ends of the string and
 * that there is exactly one space between each word.
 *
 * For example, given the string "the quick brown fox jumps over the lazy
 * dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
 * over", "the lazy", "dog"]. No string in the list has a length of more
 * than 10.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class LineWrap {

    private LineWrap() {
    }

    /**
     * Not the same problem as {@code TextJustification} -- there is no space padding here, lines are just the
     * greedy maximal run of words that fits within k characters (plus the single separating spaces).
     *
     * <p>Greedy: walk the words left to right, packing as many as possible onto the current line (1 space
     * between consecutive words) before it would exceed k, then start a new line. If any single word is longer
     * than k, it can never fit on a line by itself, so return null.
     *
     * <p>Time Complexity: O(n), where n is the length of s
     * <p>Space Complexity: O(n) for the output lines
     */
    public static List<String> wrapLines(String s, int k) {
        String[] words = s.split(" ", -1);

        for (String word : words) {
            if (word.length() > k) {
                return null;
            }
        }

        List<String> lines = new ArrayList<>();
        List<String> currentLine = new ArrayList<>();
        int currentLength = 0;

        for (String word : words) {
            int extra = currentLine.isEmpty() ? word.length() : word.length() + 1;
            if (currentLength + extra > k) {
                lines.add(String.join(" ", currentLine));
                currentLine = new ArrayList<>();
                currentLine.add(word);
                currentLength = word.length();
            } else {
                currentLine.add(word);
                currentLength += extra;
            }
        }

        if (!currentLine.isEmpty()) {
            lines.add(String.join(" ", currentLine));
        }

        return lines;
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
        String[] inputs = {"the quick brown fox jumps over the lazy dog", "a", "a b c", "hello", "one two three"};
        int[] ks = {10, 1, 1, 3, 100};
        List<List<String>> expecteds = Arrays.asList(
                Arrays.asList("the quick", "brown fox", "jumps over", "the lazy", "dog"),
                Arrays.asList("a"),
                Arrays.asList("a", "b", "c"),
                null,                                   // word longer than k
                Arrays.asList("one two three"));

        for (int i = 0; i < inputs.length; i++) {
            List<String> result = wrapLines(inputs[i], ks[i]);
            boolean ok = result == null ? expecteds.get(i) == null : result.equals(expecteds.get(i));
            check(i + 1, ok, "s=\"" + inputs[i] + "\", k=" + ks[i] + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        List<String> lines = wrapLines("the quick brown fox jumps over the lazy dog", 10);
        boolean allWithinLimit = true;
        for (String line : lines) {
            allWithinLimit &= line.length() <= 10;
        }
        check(6, allWithinLimit, "All lines <= k=10 chars | Lines: " + lines);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
