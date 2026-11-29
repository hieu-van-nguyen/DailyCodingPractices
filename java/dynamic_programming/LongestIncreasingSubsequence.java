/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers, find the length of the longest increasing
 * subsequence in the array. The subsequence does not necessarily have to
 * be contiguous.
 *
 * For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
 * 11, 7, 15], the longest increasing subsequence has length 6: it is
 * 0, 2, 6, 9, 11, 15.
 *
 * This problem was asked by Facebook.
 *
 * Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.
 */

import java.util.Arrays;
import java.util.Random;

public final class LongestIncreasingSubsequence {

    private LongestIncreasingSubsequence() {
    }

    /** First index in tails[0..size) whose value is >= num (Python's bisect_left), or size if there is none. */
    private static int bisectLeft(int[] tails, int size, int num) {
        int low = 0;
        int high = size;
        while (low < high) {
            int mid = (low + high) >>> 1;
            if (tails[mid] < num) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    /**
     * Patience-sorting approach: maintain {@code tails}, where tails[k] is the smallest possible tail value of any
     * increasing subsequence of length k + 1 found so far. For each new number, binary search for the first tail
     * >= num and overwrite it (extending that subsequence length's best tail downward, which keeps future
     * extensions easier); if num is larger than every tail, it extends the longest subsequence found so far by
     * one. The final length of {@code tails} is the answer.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static int longestIncreasingSubsequence(int[] nums) {
        int[] tails = new int[nums.length];
        int size = 0;
        for (int num : nums) {
            int index = bisectLeft(tails, size, num);
            tails[index] = num;
            if (index == size) {
                size++;
            }
        }
        return size;
    }

    /**
     * The O(n log n) algorithm above, extended to return an actual longest strictly increasing subsequence rather
     * than only its length. Besides {@code tails} (the smallest tail value for each length) it keeps
     * <ul>
     * <li>tailIndex[k]: the position in nums of the element currently ending the best subsequence of length k + 1;</li>
     * <li>previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
     * (-1 when there is none).</li>
     * </ul>
     * Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
     * predecessor is the tail of the next shorter length. Following the previous links back from the last tail
     * yields the subsequence.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static int[] longestIncreasingSubsequenceItems(int[] nums) {
        int n = nums.length;
        int[] tails = new int[n];
        int[] tailIndex = new int[n];
        int[] previous = new int[n];
        int size = 0;
        for (int i = 0; i < n; i++) {
            int k = bisectLeft(tails, size, nums[i]);
            tails[k] = nums[i];
            tailIndex[k] = i;
            if (k == size) {
                size++;
            }
            previous[i] = k > 0 ? tailIndex[k - 1] : -1;
        }
        int[] result = new int[size];
        int i = size > 0 ? tailIndex[size - 1] : -1;
        for (int pos = size - 1; pos >= 0; pos--) {
            result[pos] = nums[i];
            i = previous[i];
        }
        return result;
    }

    /** Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position). */
    public static int longestIncreasingSubsequenceQuadratic(int[] nums) {
        int[] best = new int[nums.length];
        Arrays.fill(best, 1);
        int answer = 0;
        for (int i = 0; i < nums.length; i++) {
            for (int j = 0; j < i; j++) {
                if (nums[j] < nums[i]) {
                    best[i] = Math.max(best[i], best[j] + 1);
                }
            }
            answer = Math.max(answer, best[i]);
        }
        return answer;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean strictlyIncreasing(int[] items) {
        for (int i = 1; i < items.length; i++) {
            if (items[i - 1] >= items[i]) {
                return false;
            }
        }
        return true;
    }

    private static boolean isSubsequence(int[] items, int[] nums) {
        int pos = 0;
        for (int num : nums) {
            if (pos < items.length && items[pos] == num) {
                pos++;
            }
        }
        return pos == items.length;
    }

    public static void main(String[] args) {
        int[][] inputs = {
            {0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15},
            {},
            {5},
            {5, 4, 3, 2, 1},          // strictly decreasing
            {1, 2, 3, 4, 5},          // strictly increasing
            {10, 9, 2, 5, 3, 7, 101, 18},  // classic example -> [2,3,7,101] or [2,3,7,18]
        };
        int[] expecteds = {6, 0, 1, 1, 5, 4};
        for (int i = 0; i < inputs.length; i++) {
            int result = longestIncreasingSubsequence(inputs[i]);
            check(i + 1, result == expecteds[i], "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        // --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
        int[] sequence = {0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15};
        int[] items = longestIncreasingSubsequenceItems(sequence);
        boolean ok = items.length == 6 && strictlyIncreasing(items) && isSubsequence(items, sequence);
        check(7, ok, "second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: "
                + Arrays.toString(items));

        int[] decreasing = longestIncreasingSubsequenceItems(new int[]{3, 2, 1});
        ok = longestIncreasingSubsequenceItems(new int[]{}).length == 0
                && Arrays.equals(longestIncreasingSubsequenceItems(new int[]{7}), new int[]{7})
                && (Arrays.equals(decreasing, new int[]{3}) || Arrays.equals(decreasing, new int[]{2})
                        || Arrays.equals(decreasing, new int[]{1}))
                && Arrays.equals(longestIncreasingSubsequenceItems(new int[]{2, 2, 2}), new int[]{2})
                && Arrays.equals(longestIncreasingSubsequenceItems(new int[]{1, 2, 3}), new int[]{1, 2, 3});
        check(8, ok, "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)");

        Random rng = new Random(364);
        int bad = 0;
        String firstBad = "[]";
        for (int round = 0; round < 2000; round++) {
            int[] nums = new int[rng.nextInt(15)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(17) - 8;
            }
            int[] found = longestIncreasingSubsequenceItems(nums);
            int expected = longestIncreasingSubsequenceQuadratic(nums);
            if (found.length != expected || found.length != longestIncreasingSubsequence(nums)
                    || !strictlyIncreasing(found) || !isSubsequence(found, nums)) {
                if (bad == 0) {
                    firstBad = Arrays.toString(nums);
                }
                bad++;
            }
        }
        check(9, bad == 0, "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the "
                + "array, and has the optimal length from the O(n^2) oracle | Bad: " + firstBad);

        int[] big = new int[200_000];
        for (int i = 0; i < big.length; i++) {
            big[i] = (int) ((i * 7919L) % 100_003);
        }
        items = longestIncreasingSubsequenceItems(big);
        check(10, items.length == longestIncreasingSubsequence(big) && strictlyIncreasing(items)
                && isSubsequence(items, big), "200000 elements in O(n log n) | Length " + items.length);

        // Extreme values must order correctly (no subtraction-based comparison that could overflow).
        int[] extremes = {Integer.MAX_VALUE, Integer.MIN_VALUE, 0, Integer.MAX_VALUE, Integer.MIN_VALUE};
        check(11, longestIncreasingSubsequence(extremes) == 3
                && Arrays.equals(longestIncreasingSubsequenceItems(extremes),
                        new int[]{Integer.MIN_VALUE, 0, Integer.MAX_VALUE}),
                "extreme int values compare correctly | Got: " + Arrays.toString(longestIncreasingSubsequenceItems(extremes)));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
