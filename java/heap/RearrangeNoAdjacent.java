/*
 * This problem was asked by IBM.
 *
 * Given a string with repeated characters, rearrange the string so that no
 * two adjacent characters are the same. If this is not possible, return
 * null.
 *
 * For example, given "aaabbc", you could return "ababac". Given "aaab",
 * return null
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;

public final class RearrangeNoAdjacent {

    private RearrangeNoAdjacent() {
    }

    /**
     * Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
     * not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
     * chosen twice in a row; the character held from the previous step goes back in. Always spending the most
     * frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
     * exactly when one exists. If the heap is empty while a held character still has copies left, only that
     * character remains and it would have to sit next to itself, so the answer is null.
     *
     * <p>Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
     * Characters are UTF-16 units (char); the null input is not allowed.
     *
     * <p>Time Complexity: O(n log k) for k distinct characters
     * <p>Space Complexity: O(k)
     */
    public static String rearrangeNoAdjacent(String s) {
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
        int[] held = null;                       // {count, char} skipped this step
        while (!heap.isEmpty() || held != null) {
            if (heap.isEmpty()) {
                return null;                     // only the held character is left
            }
            int[] top = heap.poll();
            result.append((char) top[1]);
            if (held != null) {
                heap.add(held);
            }
            held = top[0] - 1 > 0 ? new int[]{top[0] - 1, top[1]} : null;
        }
        return result.toString();
    }

    /** Independent feasibility rule: the most common character may fill at most every other slot. */
    public static boolean canRearrange(String s) {
        if (s.isEmpty()) {
            return true;
        }
        Map<Character, Integer> counts = new HashMap<>();
        int max = 0;
        for (char c : s.toCharArray()) {
            max = Math.max(max, counts.merge(c, 1, Integer::sum));
        }
        return max <= (s.length() + 1) / 2;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean noEqualNeighbours(String text) {
        for (int i = 1; i < text.length(); i++) {
            if (text.charAt(i) == text.charAt(i - 1)) {
                return false;
            }
        }
        return true;
    }

    private static String sorted(String text) {
        char[] chars = text.toCharArray();
        Arrays.sort(chars);
        return new String(chars);
    }

    private static boolean valid(String original, String result) {
        return sorted(result).equals(sorted(original)) && noEqualNeighbours(result);
    }

    /** Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built). */
    private static boolean existsByPermutations(String s) {
        int[] counts = new int[128];
        for (char c : s.toCharArray()) {
            counts[c]++;
        }
        return search(counts, s.length(), -1);
    }

    private static boolean search(int[] counts, int remaining, int last) {
        if (remaining == 0) {
            return true;
        }
        for (int c = 0; c < counts.length; c++) {
            if (counts[c] > 0 && c != last) {
                counts[c]--;
                boolean found = search(counts, remaining - 1, c);
                counts[c]++;
                if (found) {
                    return true;
                }
            }
        }
        return false;
    }

    public static void main(String[] args) {
        String result = rearrangeNoAdjacent("aaabbc");
        check(1, "ababac".equals(result), "prompt example | Expected: ababac, Got: " + result);

        result = rearrangeNoAdjacent("aaab");
        check(2, result == null, "prompt example, impossible | Expected: null, Got: " + result);

        check(3, "".equals(rearrangeNoAdjacent("")), "empty string");
        check(4, "a".equals(rearrangeNoAdjacent("a")), "single character");
        check(5, rearrangeNoAdjacent("aa") == null, "two equal characters | Expected: null");

        result = rearrangeNoAdjacent("aab");
        check(6, "aba".equals(result), "the tightest possible fit | Expected: aba, Got: " + result);

        result = rearrangeNoAdjacent("abcabc");
        check(7, result != null && valid("abcabc", result), "already balanced | Got: " + result);

        List<String> bad = new ArrayList<>();
        for (String letters : new String[]{"ab", "abc"}) {
            for (int length = 0; length < 8; length++) {
                int total = (int) Math.pow(letters.length(), length);
                for (int code = 0; code < total; code++) {
                    StringBuilder sb = new StringBuilder();
                    int rest = code;
                    for (int i = 0; i < length; i++) {
                        sb.append(letters.charAt(rest % letters.length()));
                        rest /= letters.length();
                    }
                    String s = sb.toString();
                    String r = rearrangeNoAdjacent(s);
                    boolean exists = existsByPermutations(s);
                    if (exists != (r != null) || (r != null && !valid(s, r))) {
                        bad.add(s);
                    }
                }
            }
        }
        check(8, bad.isEmpty(), "every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over "
                + "permutations | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        Random rng = new Random(51);
        bad = new ArrayList<>();
        int possible = 0;
        for (int round = 0; round < 500; round++) {
            StringBuilder sb = new StringBuilder();
            int length = rng.nextInt(31);
            for (int i = 0; i < length; i++) {
                sb.append("abcde".charAt(rng.nextInt(5)));
            }
            String s = sb.toString();
            String r = rearrangeNoAdjacent(s);
            if (r != null) {
                possible++;
            }
            if ((r != null) != canRearrange(s) || (r != null && !valid(s, r))) {
                bad.add(s);
            }
        }
        check(9, bad.isEmpty(), "500 seeded random strings agree with the max-count <= ceil(n/2) rule (" + possible
                + " possible) | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        // Java-specific extra: a large input on the feasibility boundary.
        StringBuilder big = new StringBuilder();
        for (int i = 0; i < 100_000; i++) {
            big.append(i % 2 == 0 ? 'a' : 'b');
        }
        big.append("c".repeat(99_999));
        String bigResult = rearrangeNoAdjacent(big.toString());
        check(10, bigResult != null && valid(big.toString(), bigResult),
                "199999 characters near the feasibility boundary are rearranged validly");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
