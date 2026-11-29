/*
 * This problem was asked by Flexport.
 *
 * Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return null.
 *
 * For example, if s = yyz then return yzy. If s = yyy then return null
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;

public final class ReorganizeString {

    private ReorganizeString() {
    }

    /**
     * Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
     * not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
     * in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
     * held back with count left, the same character would have to be adjacent to itself: return null.
     * A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
     * count <= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
     * result is deterministic (for yyz it is yzy). Characters are UTF-16 units (char).
     *
     * <p>Time Complexity: O(n log k) for k distinct characters
     * <p>Space Complexity: O(n)
     */
    public static String reorganize(String s) {
        Map<Character, Integer> counts = new HashMap<>();
        for (char c : s.toCharArray()) {
            counts.merge(c, 1, Integer::sum);
        }
        // Entries are {count, char}: larger count first, then smaller char first.
        PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] != y[0] ? Integer.compare(y[0], x[0])
                : Integer.compare(x[1], y[1]));
        for (Map.Entry<Character, Integer> e : counts.entrySet()) {
            heap.add(new int[]{e.getValue(), e.getKey()});
        }

        StringBuilder result = new StringBuilder(s.length());
        int[] held = null;                       // {count, char} of the last placed character
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            result.append((char) top[1]);
            if (held != null) {
                heap.add(held);
            }
            held = top[0] - 1 > 0 ? new int[]{top[0] - 1, top[1]} : null;
        }
        if (held != null) {
            return null;
        }
        return result.toString();
    }

    public static boolean hasNoEqualNeighbours(String text) {
        for (int i = 1; i < text.length(); i++) {
            if (text.charAt(i) == text.charAt(i - 1)) {
                return false;
            }
        }
        return true;
    }

    /** Independent oracle: try every distinct permutation. */
    public static boolean canReorganizeByBruteForce(String s) {
        int[] counts = new int[128];
        for (char c : s.toCharArray()) {
            counts[c]++;
        }
        return anyPermutationValid(counts, s.length(), -1);
    }

    // Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
    // letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
    private static boolean anyPermutationValid(int[] counts, int remaining, int last) {
        if (remaining == 0) {
            return true;
        }
        for (int c = 0; c < counts.length; c++) {
            if (counts[c] > 0 && c != last) {
                counts[c]--;
                boolean found = anyPermutationValid(counts, remaining - 1, c);
                counts[c]++;
                if (found) {
                    return true;
                }
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String sorted(String text) {
        char[] chars = text.toCharArray();
        Arrays.sort(chars);
        return new String(chars);
    }

    private static String quote(String s) {
        return s == null ? "null" : "'" + s + "'";
    }

    public static void main(String[] args) {
        String result = reorganize("yyz");
        check(1, "yzy".equals(result), "prompt example: yyz -> yzy | Got: " + result);

        result = reorganize("yyy");
        check(2, result == null, "prompt example: yyy -> null | Got: " + result);

        String[][] testCases = {{"", ""}, {"a", "a"}, {"ab", "ab"}, {"aab", "aba"}, {"aaab", null}, {"aabb", "abab"},
            {"aaabb", "ababa"}, {"aaaaabbc", null}, {"aaaabbc", "ababaca"}};
        int number = 2;
        for (String[] testCase : testCases) {
            number++;
            result = reorganize(testCase[0]);
            check(number, java.util.Objects.equals(result, testCase[1]), quote(testCase[0]) + " | Expected: "
                    + quote(testCase[1]) + ", Got: " + quote(result));
        }

        number++;
        Random rng = new Random(171);
        List<String> bad = new ArrayList<>();
        int solvable = 0;
        for (int round = 0; round < 1500; round++) {
            int alphabet = 1 + rng.nextInt(4);
            int length = rng.nextInt(8);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < length; i++) {
                sb.append("abcd".charAt(rng.nextInt(alphabet)));
            }
            String text = sb.toString();
            result = reorganize(text);
            boolean expected = canReorganizeByBruteForce(text);
            if (expected) {
                solvable++;
            }
            if ((result != null) != expected
                    || (result != null && (!sorted(result).equals(sorted(text)) || !hasNoEqualNeighbours(result)))) {
                bad.add(text);
            }
        }
        check(number, bad.isEmpty() && solvable > 300, "1500 seeded random strings: possible/impossible matches brute "
                + "force (" + solvable + " possible) and every answer is a valid rearrangement | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        String text = "ab".repeat(50_000) + "c".repeat(49_999);
        result = reorganize(text);
        boolean ok = result != null && sorted(result).equals(sorted(text)) && hasNoEqualNeighbours(result);
        check(number, ok, "150000 characters on the feasibility boundary (a character filling every other slot) in "
                + "n log k");

        number++;
        check(number, reorganize("c".repeat(50_002) + "ab".repeat(25_000)) == null,
                "one character just over the limit (50002 of 100002) is impossible");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
