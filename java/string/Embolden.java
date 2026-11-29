/*
 * This problem was asked by Gusto.
 *
 * Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.
 *
 * If two bold tags overlap or are contiguous, they should be merged.
 *
 * For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.
 *
 * Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class Embolden {

    private Embolden() {
    }

    /**
     * Mark which characters of s must be bold, then emit one tag pair per run of marked characters:
     * <ol>
     * <li>For every substring in lst, find every occurrence in s (overlapping occurrences included: "aa" in
     * "aaa" occurs at 0 and 1) and mark all of its characters.</li>
     * <li>Walk through s; each maximal run of consecutive marked characters becomes {@code <b>...</b>}.
     * Overlapping substrings and substrings that touch (the end of one right next to the start of the next)
     * form one run, so they are merged automatically, as the prompt requires.</li>
     * </ol>
     * Empty substrings are ignored. Matching is case sensitive.
     *
     * <p>Time Complexity: O(n * m) for m substrings of length up to n (String.indexOf is used for each start)
     * <p>Space Complexity: O(n)
     */
    public static String embolden(String s, List<String> lst) {
        boolean[] bold = new boolean[s.length()];
        for (String word : lst) {
            if (word.isEmpty()) {
                continue;
            }
            int start = s.indexOf(word);
            while (start != -1) {
                for (int i = start; i < start + word.length(); i++) {
                    bold[i] = true;
                }
                start = s.indexOf(word, start + 1);
            }
        }
        StringBuilder pieces = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            if (bold[i] && (i == 0 || !bold[i - 1])) {
                pieces.append("<b>");
            }
            pieces.append(s.charAt(i));
            if (bold[i] && (i == s.length() - 1 || !bold[i + 1])) {
                pieces.append("</b>");
            }
        }
        return pieces.toString();
    }

    /** Independent oracle: collect [start, end) intervals, merge overlapping or touching ones, then wrap them. */
    public static String emboldenByIntervals(String s, List<String> lst) {
        List<int[]> intervals = new ArrayList<>();
        for (String word : lst) {
            if (!word.isEmpty()) {
                for (int i = 0; i <= s.length() - word.length(); i++) {
                    if (s.startsWith(word, i)) {
                        intervals.add(new int[]{i, i + word.length()});
                    }
                }
            }
        }
        intervals.sort((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));
        List<int[]> merged = new ArrayList<>();
        for (int[] interval : intervals) {
            if (!merged.isEmpty() && interval[0] <= merged.get(merged.size() - 1)[1]) {
                int[] last = merged.get(merged.size() - 1);
                last[1] = Math.max(last[1], interval[1]);
            } else {
                merged.add(new int[]{interval[0], interval[1]});
            }
        }
        StringBuilder result = new StringBuilder();
        int position = 0;
        for (int[] interval : merged) {
            result.append(s, position, interval[0]).append("<b>").append(s, interval[0], interval[1]).append("</b>");
            position = interval[1];
        }
        return result.append(s.substring(position)).toString();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String randomString(Random rng, String letters, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append(letters.charAt(rng.nextInt(letters.length())));
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String[] strings = {"abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "aaa", "abab", "",
            "Hello hello", "abcabc"};
        List<List<String>> lists = List.of(
                List.of("bc", "ef"),
                List.of("bcd", "def"),
                List.of("bc", "de"),                 // contiguous: merged
                List.of(),
                List.of("xyz"),
                List.of(""),
                List.of("abcdefg"),
                List.of("aa"),                       // overlapping occurrences of one substring
                List.of("ab"),
                List.of("a"),
                List.of("hello"),
                List.of("c", "a"));
        String[] expecteds = {"a<b>bc</b>d<b>ef</b>g", "a<b>bcdef</b>g", "a<b>bcde</b>fg", "abcdefg", "abcdefg", "abcdefg",
            "<b>abcdefg</b>", "<b>aaa</b>", "<b>abab</b>", "", "Hello <b>hello</b>", "<b>a</b>b<b>ca</b>b<b>c</b>"};
        int number = 0;
        for (int i = 0; i < strings.length; i++) {
            number++;
            String result = embolden(strings[i], lists.get(i));
            check(number, result.equals(expecteds[i]) && result.equals(emboldenByIntervals(strings[i], lists.get(i))),
                    "s='" + strings[i] + "', lst=" + lists.get(i) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(187);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            String s = randomString(rng, "abc", rng.nextInt(15));
            List<String> lst = new ArrayList<>();
            int count = rng.nextInt(5);
            for (int i = 0; i < count; i++) {
                lst.add(randomString(rng, "abc", rng.nextInt(4)));
            }
            String result = embolden(s, lst);
            String stripped = result.replace("<b>", "").replace("</b>", "");
            if (!result.equals(emboldenByIntervals(s, lst)) || !stripped.equals(s) || result.contains("</b><b>")) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random strings: equals the interval-merge method, the text itself is "
                + "unchanged, and no </b><b> seam is ever left | Bad: " + bad);

        number++;
        String s = String.join("", Collections.nCopies(50_000, "ab"));
        String result = embolden(s, Arrays.asList("ab", "ba"));
        check(number, result.equals("<b>" + s + "</b>"),
                "100000 characters, overlapping substrings merge into one tag pair");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
