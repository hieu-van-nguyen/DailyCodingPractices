/*
 * This problem was asked by Google.
 *
 * Given a list of integers S and a target number k, write a function that
 * returns a subset of S that adds up to k. If such a subset cannot be
 * made, then return null.
 *
 * Integers can appear more than once in the list. You may assume all
 * numbers in the list are positive.
 *
 * For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
 * [12, 9, 2, 1] since it sums up to 24.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class SubsetSum {

    private SubsetSum() {
    }

    /**
     * Backtracking over "include this element or don't" for each index in turn, pruning as soon as the running
     * remainder goes negative (valid since every number is positive, so remaining choices can only add more).
     * Returns the first valid subset found (in input order); any correct subset is acceptable per the problem
     * statement. Returns {@code null} when no subset adds up to k. The empty list is returned when k is 0.
     *
     * <p>Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
     * <p>Space Complexity: O(n) recursion stack / current subset
     */
    public static List<Integer> subsetSum(int[] nums, int k) {
        List<Integer> result = new ArrayList<>();
        if (backtrack(nums, 0, k, result)) {
            return result;
        }
        return null;
    }

    private static boolean backtrack(int[] nums, int index, long remaining, List<Integer> result) {
        if (remaining == 0) {
            return true;
        }
        if (remaining < 0 || index == nums.length) {
            return false;
        }

        result.add(nums[index]);
        if (backtrack(nums, index + 1, remaining - nums[index], result)) {
            return true;
        }
        result.remove(result.size() - 1);

        return backtrack(nums, index + 1, remaining, result);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean isValidSubset(int[] nums, int k, List<Integer> result) {
        if (result == null) {
            return false;
        }
        long sum = 0;
        for (int val : result) {
            sum += val;
        }
        if (sum != k) {
            return false;
        }
        List<Integer> remaining = new ArrayList<>();
        for (int num : nums) {
            remaining.add(num);
        }
        for (Integer val : result) {
            if (!remaining.remove(val)) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        int[][] inputs = {{12, 1, 61, 5, 9, 2}, {1, 2, 3}, {5, 5, 5}, {}, {}, {7}};
        int[] targets = {24, 100, 10, 0, 5, 7};
        boolean[] shouldExist = {true, false, true, true, false, true};
        for (int i = 0; i < inputs.length; i++) {
            List<Integer> result = subsetSum(inputs[i], targets[i]);
            boolean ok = shouldExist[i] ? isValidSubset(inputs[i], targets[i], result) : result == null;
            check(i + 1, ok, "nums=" + Arrays.toString(inputs[i]) + ", k=" + targets[i] + " | Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
