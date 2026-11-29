/*
 * This problem was asked by Google.
 *
 * Given an array of numbers and an index i, return the index of the
 * nearest larger number of the number at index i, where distance is
 * measured in array indices.
 *
 * For example, given [4, 1, 3, 5, 6] and index 0, you should return 3.
 *
 * If two distances to larger numbers are the equal, then return any one of
 * them. If the array at i doesn't have a nearest larger integer, then
 * return null.
 *
 * Follow-up: If you can preprocess the array, can you do this in constant
 * time?
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.List;
import java.util.Objects;

public final class NearestLargerNumber {

    private NearestLargerNumber() {
    }

    /**
     * Single-query version: expand outward from i one step at a time and return the first index holding a larger
     * value. On a tie in distance the left index is returned. Returns null when no larger number exists; an index
     * outside the array throws {@link IndexOutOfBoundsException}.
     *
     * <p>Time Complexity: O(n) per query
     * <p>Space Complexity: O(1)
     */
    public static Integer nearestLargerScan(int[] nums, int i) {
        if (i < 0 || i >= nums.length) {
            throw new IndexOutOfBoundsException("index " + i + " out of range for length " + nums.length);
        }
        for (int distance = 1; distance < nums.length; distance++) {
            int left = i - distance;
            int right = i + distance;
            if (left >= 0 && nums[left] > nums[i]) {
                return left;
            }
            if (right < nums.length && nums[right] > nums[i]) {
                return right;
            }
        }
        return null;
    }

    /** Index of the nearest larger value on one side (visiting indices in the given order), via a monotonic stack. */
    private static Integer[] nearestLargerOneSide(int[] nums, boolean leftToRight) {
        int n = nums.length;
        Integer[] result = new Integer[n];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int step = 0; step < n; step++) {
            int j = leftToRight ? step : n - 1 - step;
            while (!stack.isEmpty() && nums[stack.peek()] <= nums[j]) {
                stack.pop();
            }
            result[j] = stack.isEmpty() ? null : stack.peek();
            stack.push(j);
        }
        return result;
    }

    /**
     * Follow-up: with O(n) preprocessing every query becomes an O(1) table lookup. Two monotonic-stack sweeps find,
     * for each index, the nearest larger value to its left and to its right; the closer of the two (left on a tie)
     * is stored as the answer (null where there is none).
     *
     * <p>Time Complexity: O(n) preprocessing, O(1) per query afterwards
     * <p>Space Complexity: O(n)
     */
    public static Integer[] preprocessNearestLarger(int[] nums) {
        int n = nums.length;
        Integer[] left = nearestLargerOneSide(nums, true);
        Integer[] right = nearestLargerOneSide(nums, false);

        Integer[] answers = new Integer[n];
        for (int i = 0; i < n; i++) {
            Integer l = left[i];
            Integer r = right[i];
            if (l == null) {
                answers[i] = r;
            } else if (r == null) {
                answers[i] = l;
            } else {
                answers[i] = i - l <= r - i ? l : r;
            }
        }
        return answers;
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
        int[] nums = {4, 1, 3, 5, 6};
        int[][] arrays = {nums, nums, nums, nums, {5}};
        int[] indices = {0, 1, 2, 4, 0};
        // 4 and 5 (the maximum, and the single element) have no larger element.
        Integer[] expecteds = {3, 0, 3, null, null};
        // Tie: equal distance on both sides -> either answer is acceptable.
        int[] tie = {9, 1, 9};

        int testNumber = 0;
        for (int c = 0; c < arrays.length; c++) {
            testNumber++;
            Integer scan = nearestLargerScan(arrays[c], indices[c]);
            Integer table = preprocessNearestLarger(arrays[c])[indices[c]];
            boolean ok = Objects.equals(scan, expecteds[c]) && Objects.equals(table, expecteds[c]);
            check(testNumber, ok, "nums=" + Arrays.toString(arrays[c]) + ", i=" + indices[c] + " | Expected: "
                    + expecteds[c] + ", scan: " + scan + ", preprocessed: " + table);
        }

        testNumber++;
        Integer tieScan = nearestLargerScan(tie, 1);
        Integer tieTable = preprocessNearestLarger(tie)[1];
        boolean tieOk = (tieScan == 0 || tieScan == 2) && (tieTable == 0 || tieTable == 2);
        check(testNumber, tieOk, "tie at equal distance -> either index | scan: " + tieScan + ", preprocessed: " + tieTable);

        // The two strategies must agree (up to ties) on every index of varied arrays.
        testNumber++;
        int[][] samples = {{4, 1, 3, 5, 6}, {6, 5, 4, 3}, {1, 2, 3, 4}, {3, 1, 4, 1, 5, 9, 2, 6}, {2, 2, 2}};
        List<String> mismatches = new ArrayList<>();
        for (int[] arr : samples) {
            Integer[] table = preprocessNearestLarger(arr);
            for (int i = 0; i < arr.length; i++) {
                Integer scan = nearestLargerScan(arr, i);
                if (scan == null || table[i] == null) {
                    if (!Objects.equals(scan, table[i])) {
                        mismatches.add(Arrays.toString(arr) + "@" + i);
                    }
                } else if (Math.abs(scan - i) != Math.abs(table[i] - i) || arr[table[i]] <= arr[i]) {
                    mismatches.add(Arrays.toString(arr) + "@" + i);
                }
            }
        }
        check(testNumber, mismatches.isEmpty(), "scan and preprocessed table agree on every index | Mismatches: "
                + mismatches.subList(0, Math.min(3, mismatches.size())));

        testNumber++;
        check(testNumber, preprocessNearestLarger(new int[0]).length == 0, "empty array");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
