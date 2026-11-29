/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the length of the smallest window that contains every
 * distinct character. Characters may appear more than once in the window.
 *
 * For example, given "jiujitsu", you should return 5, corresponding to the
 * final five letters.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class SmallestWindowAllDistinct {

    private SmallestWindowAllDistinct() {
    }

    /** A window's length together with its text (the Python version returns the tuple (length, window)). */
    public record Window(int length, String text) {
    }

    /**
     * Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
     * window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
     * record its size and then shrink it from the left as far as it still holds all D (dropping a character that
     * occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
     * shrinking). Every character is added once and removed at most once.
     *
     * <p>Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
     * "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
     * Characters are Java {@code char}s (UTF-16 code units).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(D)
     */
    public static Window smallestWindow(String text) {
        Set<Character> all = new HashSet<>();
        for (int i = 0; i < text.length(); i++) {
            all.add(text.charAt(i));
        }
        int distinct = all.size();
        Map<Character, Integer> counts = new HashMap<>();
        int held = 0;
        int bestLength = Integer.MAX_VALUE;
        int bestStart = 0;
        int left = 0;
        for (int right = 0; right < text.length(); right++) {
            char c = text.charAt(right);
            int count = counts.merge(c, 1, Integer::sum);
            if (count == 1) {
                held++;
            }
            while (held == distinct) {
                if (right - left + 1 < bestLength) {
                    bestLength = right - left + 1;
                    bestStart = left;
                }
                char leaving = text.charAt(left);
                int remaining = counts.merge(leaving, -1, Integer::sum);
                if (remaining == 0) {
                    held--;
                }
                left++;
            }
        }
        if (text.isEmpty()) {
            return new Window(0, "");
        }
        return new Window(bestLength, text.substring(bestStart, bestStart + bestLength));
    }

    /**
     * The number the prompt asks for.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(D)
     */
    public static int smallestWindowLength(String text) {
        return smallestWindow(text).length();
    }

    /**
     * Independent oracle: examine every substring from shortest to longest and take the first that has every
     * distinct character.
     */
    public static Window smallestWindowByBruteForce(String text) {
        Set<Character> distinct = new HashSet<>();
        for (int i = 0; i < text.length(); i++) {
            distinct.add(text.charAt(i));
        }
        for (int length = 1; length <= text.length(); length++) {
            for (int start = 0; start + length <= text.length(); start++) {
                Set<Character> inside = new HashSet<>();
                for (int i = start; i < start + length; i++) {
                    inside.add(text.charAt(i));
                }
                if (inside.equals(distinct)) {
                    return new Window(length, text.substring(start, start + length));
                }
            }
        }
        return new Window(0, "");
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
        Window result = smallestWindow("jiujitsu");
        boolean ok = result.equals(new Window(5, "ujits")) && new HashSet<>(List.of('j', 'i', 't', 's', 'u')).size() == 5
                && "jitsu".length() == result.length();
        check(1, ok, "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two "
                + "shortest; the leftmost, 'ujits', is returned | Got: " + result);

        String[] texts = {"", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb"};
        Window[] expecteds = {
            new Window(0, ""), new Window(1, "a"), new Window(1, "a"), new Window(3, "abc"), new Window(3, "abc"),
            new Window(4, "dbca"), new Window(9, "abbbbbbbc"), new Window(2, "ab"), new Window(3, "zyx"),
            new Window(2, "ab"),
        };
        int number = 1;
        for (int i = 0; i < texts.length; i++) {
            number++;
            Window got = smallestWindow(texts[i]);
            Window oracle = smallestWindowByBruteForce(texts[i]);
            check(number, got.length() == oracle.length() && got.equals(expecteds[i]), "\"" + texts[i]
                    + "\" | Expected: " + expecteds[i] + ", Got: " + got + ", brute force: " + oracle);
        }

        number++;
        check(number, smallestWindowLength("jiujitsu") == 5, "the length helper returns just the number");

        number++;
        java.util.Random rng = new java.util.Random(132);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            int alphabet = 1 + rng.nextInt(5);
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(15);
            for (int i = 0; i < length; i++) {
                sb.append((char) ('a' + rng.nextInt(alphabet)));
            }
            String text = sb.toString();
            if (!smallestWindow(text).equals(smallestWindowByBruteForce(text))) {
                bad.add(text);
            }
        }
        check(number, bad.isEmpty(), "1500 seeded random strings match trying every substring (length and leftmost "
                + "window) | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        String big = "ab".repeat(100_000) + "c" + "ba".repeat(100_000);
        check(number, smallestWindow(big).length() == 3, "a 400001-character string is handled in linear time");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
