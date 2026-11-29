/*
 * Find an efficient algorithm to find the smallest distance (measured in
 * number of words) between any two given words in a string.
 *
 * For example, given words "hello", and "world" and a text content of
 * "dog cat hello cat dog dog hello cat world", return 1 because there's
 * only one word "cat" in between the two words.
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class MinWordDistance {

    private MinWordDistance() {
    }

    /**
     * Single pass, remembering only the most recent position of each target word. Whenever one of them appears,
     * compare it with the last position of the *other* word: that's the closest earlier occurrence of the other
     * word, so checking at every occurrence covers every candidate pair. Distance is the number of words strictly
     * between the two, i.e. |position difference| - 1.
     *
     * <p>If word1 and word2 are the same word, the answer is the smallest gap between two different occurrences of
     * it. Returns null if either word is absent (or a repeated word occurs only once). Matching is exact and
     * case-sensitive on whitespace-separated words.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1) beyond the split words
     */
    public static Integer minWordDistance(String text, String word1, String word2) {
        List<String> words = splitWords(text);
        Integer last1 = null;
        Integer last2 = null;
        Integer best = null;
        boolean same = word1.equals(word2);

        for (int position = 0; position < words.size(); position++) {
            String word = words.get(position);
            if (same) {
                if (word.equals(word1)) {
                    if (last1 != null) {
                        best = smaller(best, position - last1 - 1);
                    }
                    last1 = position;
                }
                continue;
            }

            if (word.equals(word1)) {
                last1 = position;
                if (last2 != null) {
                    best = smaller(best, position - last2 - 1);
                }
            } else if (word.equals(word2)) {
                last2 = position;
                if (last1 != null) {
                    best = smaller(best, position - last1 - 1);
                }
            }
        }
        return best;
    }

    private static Integer smaller(Integer best, int gap) {
        return best == null ? Integer.valueOf(gap) : Integer.valueOf(Math.min(best, gap));
    }

    /** Splits on runs of whitespace (like Python's str.split()); no empty words are produced. */
    private static List<String> splitWords(String text) {
        List<String> words = new ArrayList<>();
        int start = -1;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            boolean space = Character.isWhitespace(c) || Character.isSpaceChar(c);
            if (space) {
                if (start >= 0) {
                    words.add(text.substring(start, i));
                    start = -1;
                }
            } else if (start < 0) {
                start = i;
            }
        }
        if (start >= 0) {
            words.add(text.substring(start));
        }
        return words;
    }

    /** Independent oracle: every pair of distinct positions holding the two words. */
    public static Integer minWordDistanceBruteForce(String text, String word1, String word2) {
        List<String> words = splitWords(text);
        Integer best = null;
        for (int i = 0; i < words.size(); i++) {
            for (int j = i + 1; j < words.size(); j++) {
                boolean pair = (words.get(i).equals(word1) && words.get(j).equals(word2))
                        || (words.get(i).equals(word2) && words.get(j).equals(word1));
                if (pair) {
                    best = smaller(best, j - i - 1);
                }
            }
        }
        return best;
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
        String text = "dog cat hello cat dog dog hello cat world";
        Object[][] cases = {
            {text, "hello", "world", 1},
            {text, "world", "hello", 1},          // argument order doesn't matter
            {"a b", "a", "b", 0},                 // adjacent words
            {"a x y z b", "a", "b", 3},
            {"a x b y a", "a", "b", 1},           // both 'a's are one word away from 'b'
            {"a b x x x a", "a", "b", 0},
            {text, "hello", "missing", null},
            {text, "missing", "hello", null},
            {"", "a", "b", null},
            {"a x a", "a", "a", 1},               // same word: gap between its two occurrences
            {"a a", "a", "a", 0},
            {"a x y", "a", "a", null},            // one occurrence can't pair with itself
            {"hello world", "hell", "world", null},   // substring is not a word match
        };

        int number = 0;
        for (Object[] c : cases) {
            number++;
            String txt = (String) c[0];
            String w1 = (String) c[1];
            String w2 = (String) c[2];
            Integer expected = (Integer) c[3];
            Integer result = minWordDistance(txt, w1, w2);
            check(number, java.util.Objects.equals(result, expected), "text=\"" + txt + "\", \"" + w1 + "\" vs \""
                    + w2 + "\" | Expected: " + expected + ", Got: " + result);
        }

        // Extra (Java): random texts over a tiny vocabulary against the all-pairs oracle; irregular whitespace.
        number++;
        Random rng = new Random(23);
        String[] vocabulary = {"a", "b", "c", "d"};
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(12);
            for (int i = 0; i < length; i++) {
                sb.append(vocabulary[rng.nextInt(vocabulary.length)]).append(i % 3 == 0 ? " \t " : " ");
            }
            String w1 = vocabulary[rng.nextInt(vocabulary.length)];
            String w2 = vocabulary[rng.nextInt(vocabulary.length)];
            if (!java.util.Objects.equals(minWordDistance(sb.toString(), w1, w2),
                    minWordDistanceBruteForce(sb.toString(), w1, w2))) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random texts match the all-pairs oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
