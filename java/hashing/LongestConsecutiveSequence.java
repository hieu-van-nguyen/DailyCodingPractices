/*
 * This problem was asked by Microsoft.
 *
 * Given an unsorted array of integers, find the length of the longest
 * consecutive elements sequence.
 *
 * For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
 * element sequence is [1, 2, 3, 4]. Return its length: 4.
 *
 * Your algorithm should run in O(n) complexity.
 *
 * This problem was asked by Facebook.
 *
 * Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
 *
 * For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class LongestConsecutiveSequence {

    private LongestConsecutiveSequence() {
    }

    /**
     * Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
     * are the <em>start</em> of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
     * run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
     * fully consecutive input) despite looking like an O(n) algorithm. Values are kept as longs so the probes
     * for num - 1 and num + 1 cannot overflow at the int limits.
     *
     * <p>Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
     * <p>Space Complexity: O(n), for the set
     */
    public static int longestConsecutive(int[] nums) {
        Set<Long> numSet = new HashSet<>();
        for (int num : nums) {
            numSet.add((long) num);
        }
        int longest = 0;
        for (long num : numSet) {
            if (!numSet.contains(num - 1)) {
                int length = 1;
                long current = num;
                while (numSet.contains(current + 1)) {
                    current++;
                    length++;
                }
                longest = Math.max(longest, length);
            }
        }
        return longest;
    }

    /** Independent oracle: sort the distinct values and take the longest run of +1 steps. */
    public static int longestConsecutiveBySorting(int[] nums) {
        Set<Integer> distinct = new TreeSet<>();
        for (int num : nums) {
            distinct.add(num);
        }
        int best = distinct.isEmpty() ? 0 : 1;
        int run = best;
        Long previous = null;
        for (int current : distinct) {
            if (previous != null) {
                run = current == previous + 1 ? run + 1 : 1;
                best = Math.max(best, run);
            }
            previous = (long) current;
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
        int[][] inputs = {
            {100, 4, 200, 1, 3, 2},
            {},
            {1},
            {1, 2, 0, 1},                          // duplicates don't inflate the count
            {9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6},   // -1..1 is a 3-run; 3..9 is a 7-run
            {5, 4, 3, 2, 1},                       // already consecutive, unordered input
        };
        int[] expecteds = {4, 0, 1, 3, 7, 5};
        for (int i = 0; i < inputs.length; i++) {
            int result = longestConsecutive(inputs[i]);
            check(i + 1, result == expecteds[i], "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        // --- second prompt: the same problem (p373) ---
        int result = longestConsecutive(new int[]{5, 2, 99, 3, 4, 1, 100});
        check(7, result == 5, "second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: " + result);

        Random rng = new Random(373);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            int[] nums = new int[rng.nextInt(19)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(25) - 12;
            }
            if (longestConsecutive(nums) != longestConsecutiveBySorting(nums)) {
                bad++;
            }
        }
        check(8, bad == 0, "2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: " + bad);

        check(9, longestConsecutive(new int[]{Integer.MAX_VALUE, Integer.MIN_VALUE, Integer.MAX_VALUE - 1}) == 2
                        && longestConsecutive(new int[]{Integer.MIN_VALUE, Integer.MIN_VALUE + 1, Integer.MIN_VALUE + 2}) == 3,
                "extreme int values do not overflow when probing num - 1 and num + 1");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
