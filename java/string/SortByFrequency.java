/*
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 *
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class SortByFrequency {

    private SortByFrequency() {
    }

    /**
     * Count the characters (Unicode code points), then write each character repeated by its count, most frequent
     * first. Equal counts are ordered by first appearance in the input (the prompt allows any order), which makes
     * the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first). All copies of a
     * character stay together, as in the prompt's examples.
     *
     * <p>Time Complexity: O(n + k log k) for k distinct characters
     * <p>Space Complexity: O(n)
     */
    public static String sortByFrequency(String s) {
        Map<Integer, Integer> counts = countCodePoints(s);        // insertion order = first appearance
        List<Integer> ordered = new ArrayList<>(counts.keySet());
        ordered.sort((a, b) -> Integer.compare(counts.get(b), counts.get(a)));   // List.sort is stable: ties keep first-appearance order
        StringBuilder sb = new StringBuilder(s.length());
        for (int cp : ordered) {
            for (int i = counts.get(cp); i > 0; i--) {
                sb.appendCodePoint(cp);
            }
        }
        return sb.toString();
    }

    private static Map<Integer, Integer> countCodePoints(String s) {
        Map<Integer, Integer> counts = new LinkedHashMap<>();
        s.codePoints().forEach(cp -> counts.merge(cp, 1, Integer::sum));
        return counts;
    }

    /** True if result is a rearrangement of original with each character's copies together and counts never increasing. */
    public static boolean isValidFrequencySort(String original, String result) {
        int[] a = original.codePoints().sorted().toArray();
        int[] b = result.codePoints().sorted().toArray();
        if (!Arrays.equals(a, b)) {
            return false;
        }
        Map<Integer, Integer> counts = countCodePoints(original);
        List<Integer> groups = new ArrayList<>();
        for (int cp : result.codePoints().toArray()) {
            if (groups.isEmpty() || groups.get(groups.size() - 1) != cp) {
                groups.add(cp);
            }
        }
        if (groups.size() != counts.size()) {
            return false;
        }
        for (int i = 0; i + 1 < groups.size(); i++) {
            if (counts.get(groups.get(i)) < counts.get(groups.get(i + 1))) {
                return false;
            }
        }
        return true;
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
        String result = sortByFrequency("tweet");
        check(1, result.equals("tteew"), "prompt example: tweet -> tteew | Got: " + result);

        check(2, isValidFrequencySort("tweet", "tteew") && isValidFrequencySort("tweet", "eettw")
                && !isValidFrequencySort("tweet", "tewet") && !isValidFrequencySort("tweet", "wtteee"),
                "sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)");

        String[][] cases = {{"", ""}, {"a", "a"}, {"aab", "aab"}, {"baa", "aab"}, {"abc", "abc"}, {"cccaaa", "cccaaa"},
            {"Aabb", "bbAa"}, {"112233", "112233"}, {"mississippi", "iiiissssppm"}};
        int testNumber = 2;
        for (String[] c : cases) {
            testNumber++;
            result = sortByFrequency(c[0]);
            check(testNumber, result.equals(c[1]) && isValidFrequencySort(c[0], result),
                    "'" + c[0] + "' | Expected: '" + c[1] + "', Got: '" + result + "'");
        }

        testNumber++;
        Random rng = new Random(189);
        String alphabet = "abcdeAB 1";
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 2000; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(31);
            for (int i = 0; i < length; i++) {
                sb.append(alphabet.charAt(rng.nextInt(alphabet.length())));
            }
            String text = sb.toString();
            if (!isValidFrequencySort(text, sortByFrequency(text))) {
                bad.add(text);
            }
        }
        check(testNumber, bad.isEmpty(), "2000 seeded random strings give a valid frequency ordering | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        testNumber++;
        StringBuilder bigBuilder = new StringBuilder();
        for (int rep = 0; rep < 400; rep++) {
            for (int i = 0; i < 26; i++) {
                bigBuilder.append(String.valueOf((char) ('a' + i)).repeat(i + 1));
            }
        }
        String text = bigBuilder.toString();
        result = sortByFrequency(text);
        check(testNumber, isValidFrequencySort(text, result) && result.charAt(0) == 'z',
                text.length() + " characters in O(n + k log k)");

        testNumber++;
        String emoji = "a\uD83D\uDE00\uD83D\uDE00b";
        String sorted = sortByFrequency(emoji);
        check(testNumber, sorted.equals("\uD83D\uDE00\uD83D\uDE00ab") && isValidFrequencySort(emoji, sorted),
                "characters outside the BMP (surrogate pairs) are kept whole");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
