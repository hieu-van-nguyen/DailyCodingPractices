/*
 * This problem was asked by Amazon.
 *
 * Given an integer k and a string s, find the length of the longest substring
 * that contains at most k distinct characters.
 *
 * For example, given s = "abcba" and k = 2, the longest substring with k
 * distinct characters is "bcb".
 *
 * This problem was asked by Google.
 *
 * A girl is walking along an apple orchard with a bag in each hand. She
 * likes to pick apples from each tree as she goes along, but is meticulous
 * about not putting different kinds of apples in the same bag.
 *
 * Given an input describing the types of apples she will pass on her path,
 * in order, determine the length of the longest portion of her path that
 * consists of just two types of apple trees.
 *
 * For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
 * portion will involve types 1 and 3, with a length of four.
 *
 * (The orchard is the same problem with k = 2 and a list of tree types
 * instead of a string: the function only indexes and iterates, so any
 * list of items with equals/hashCode works.)
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class LongestSubstringKDistinct {

    private LongestSubstringKDistinct() {
    }

    /**
     * Classic variable-size sliding window: expand the right edge, and while the window holds more than k
     * distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
     * the input is empty. Works on any list of items (the orchard version); the String overload treats each
     * UTF-16 char as an item.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k) for the item-count window
     */
    public static <T> int longestSubstringKDistinct(List<T> s, int k) {
        if (k <= 0 || s.isEmpty()) {
            return 0;
        }

        Map<T, Integer> counts = new HashMap<>();
        int left = 0;
        int best = 0;

        for (int right = 0; right < s.size(); right++) {
            counts.merge(s.get(right), 1, Integer::sum);

            while (counts.size() > k) {
                T leftItem = s.get(left);
                if (counts.merge(leftItem, -1, Integer::sum) == 0) {
                    counts.remove(leftItem);
                }
                left++;
            }

            best = Math.max(best, right - left + 1);
        }

        return best;
    }

    /** The string version of the problem. */
    public static int longestSubstringKDistinct(String s, int k) {
        List<Character> chars = new ArrayList<>(s.length());
        for (int i = 0; i < s.length(); i++) {
            chars.add(s.charAt(i));
        }
        return longestSubstringKDistinct(chars, k);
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
        String[] strings = {"abcba", "aa", "", "abc", "eceba", "aaaa"};
        int[] ks = {2, 1, 2, 0, 2, 5};
        int[] expecteds = {3, 2, 0, 0, 3, 4};   // "bcb", "aa", -, -, "ece", k larger than distinct chars present

        int number = 0;
        for (int i = 0; i < strings.length; i++) {
            number++;
            int result = longestSubstringKDistinct(strings[i], ks[i]);
            check(number, result == expecteds[i], "s: \"" + strings[i] + "\", k: " + ks[i] + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        List<List<Integer>> orchards = List.of(
                List.of(2, 1, 2, 3, 3, 1, 3, 5),      // the prompt: trees 1 and 3
                List.of(1, 2, 1),
                List.of(0, 1, 2, 2),
                List.of(1, 2, 3, 2, 2),
                List.of(7),
                List.<Integer>of());
        int[] orchardExpected = {4, 3, 3, 4, 1, 0};
        for (int i = 0; i < orchards.size(); i++) {
            number++;
            int result = longestSubstringKDistinct(orchards.get(i), 2);
            check(number, result == orchardExpected[i], "orchard " + orchards.get(i) + ", k=2 | Expected: " + orchardExpected[i]
                    + ", Got: " + result);
        }

        Random rng = new Random(81);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            List<Integer> trees = new ArrayList<>();
            int length = rng.nextInt(13);
            for (int i = 0; i < length; i++) {
                trees.add(rng.nextInt(5));
            }
            int k = 1 + rng.nextInt(3);
            int expected = 0;
            for (int i = 0; i < trees.size(); i++) {
                for (int j = i; j <= trees.size(); j++) {
                    if (new HashSet<>(trees.subList(i, j)).size() <= k) {
                        expected = Math.max(expected, j - i);
                    }
                }
            }
            if (longestSubstringKDistinct(trees, k) != expected) {
                bad.add(trees + " k=" + k);
            }
        }
        number++;
        check(number, bad.isEmpty(), "500 seeded random orchards match checking every window | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
