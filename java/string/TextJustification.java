/*
 * This problem was asked by Palantir.
 *
 * Write an algorithm to justify text. Given a sequence of words and an
 * integer line length k, return a list of strings which represents each
 * line, fully justified.
 *
 * More specifically, you should have as many words as possible in each
 * line. There should be at least one space between each word. Pad extra
 * spaces when necessary so that each line has exactly length k. Spaces
 * should be distributed as equally as possible, with the extra spaces, if
 * any, distributed starting from the left.
 *
 * If you can only fit one word on a line, then you should pad the
 * right-hand side with spaces.
 *
 * Each word is guaranteed not to be longer than k.
 *
 * For example, given the list of words
 * ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
 * and k = 16, you should return the following:
 *
 * ["the  quick brown",  # 1 extra space on the left
 *  "fox  jumps  over",  # 2 extra spaces distributed evenly
 *  "the   lazy   dog"]  # 4 extra spaces distributed evenly
 */

import java.util.ArrayList;
import java.util.List;

public final class TextJustification {

    private TextJustification() {
    }

    /**
     * Greedily packs as many words as fit on each line (word lengths plus one mandatory space per gap), then
     * distributes k minus the words' total length across the gaps as evenly as possible, giving the left-most
     * gaps the extra space when it doesn't divide evenly. Every line -- including the last -- is justified this
     * way; a single-word line has no gaps to distribute into, so it is simply padded on the right.
     *
     * <p>Time Complexity: O(n * k) where n is the number of words
     * <p>Space Complexity: O(n) for the output lines
     */
    public static List<String> justify(List<String> words, int k) {
        List<String> lines = new ArrayList<>();
        int i = 0;
        int n = words.size();

        while (i < n) {
            List<String> lineWords = new ArrayList<>();
            lineWords.add(words.get(i));
            int length = words.get(i).length();
            i++;

            while (i < n && length + 1 + words.get(i).length() <= k) {
                length += 1 + words.get(i).length();
                lineWords.add(words.get(i));
                i++;
            }

            int gaps = lineWords.size() - 1;
            if (gaps == 0) {
                lines.add(lineWords.get(0) + " ".repeat(Math.max(0, k - lineWords.get(0).length())));
                continue;
            }

            int totalLetters = 0;
            for (String w : lineWords) {
                totalLetters += w.length();
            }
            int totalSpaces = k - totalLetters;
            int base = Math.floorDiv(totalSpaces, gaps);
            int extra = Math.floorMod(totalSpaces, gaps);

            StringBuilder sb = new StringBuilder(lineWords.get(0));
            for (int gapIndex = 0; gapIndex < gaps; gapIndex++) {
                int spaces = base + (gapIndex < extra ? 1 : 0);
                sb.append(" ".repeat(Math.max(0, spaces)));
                sb.append(lineWords.get(gapIndex + 1));
            }
            lines.add(sb.toString());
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
        List<List<String>> wordLists = List.of(
                List.of("the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"),
                List.of("a"),
                List.of("hi", "there"),
                List.of());
        int[] ks = {16, 5, 10, 10};
        List<List<String>> expecteds = List.of(
                List.of("the  quick brown", "fox  jumps  over", "the   lazy   dog"),
                List.of("a    "),                      // single word, right-padded
                List.of("hi   there"),                 // single line, extra space at the (only) gap
                List.of());                            // no words at all

        for (int i = 0; i < wordLists.size(); i++) {
            List<String> result = justify(wordLists.get(i), ks[i]);
            check(i + 1, result.equals(expecteds.get(i)), "Input: " + wordLists.get(i) + ", k=" + ks[i]
                    + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
