/*
 * This problem was recently asked by Google.
 *
 * Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
 *
 * For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
 *
 * Bonus: Can you do this in one pass?
 *
 * (hasTwoSum below is the one-pass version: it checks each number against the set of numbers seen before it.)
 */

import java.util.HashSet;
import java.util.Set;

public final class TwoSum {

    private TwoSum() {
    }

    /**
     * Checks whether any two numbers (at different positions) in the array sum to k.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static boolean hasTwoSum(int[] nums, int k) {
        Set<Long> seen = new HashSet<>();
        for (int num : nums) {
            if (seen.contains((long) k - num)) {
                return true;
            }
            seen.add((long) num);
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

    public static void main(String[] args) {
        int[][] lists = {{10, 15, 3, 7}, {10, 15, 3, 7}, {1, 2, 3, 9}, {4, 4}, {-1, 5, 10}, {}, {5}};
        int[] targets = {17, 19, 8, 8, 4, 10, 5};
        boolean[] expected = {true, false, false, true, true, false, false};
        String[] notes = {"standard case (10 + 7)", "no pair exists", "no pair exists", "duplicate numbers forming the sum",
                "negative numbers", "empty list", "a single element cannot pair with itself"};
        int number = 0;
        for (int i = 0; i < lists.length; i++) {
            number++;
            boolean result = hasTwoSum(lists[i], targets[i]);
            check(number, result == expected[i], notes[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        check(number, hasTwoSum(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE}, -2) == false
                && hasTwoSum(new int[]{Integer.MAX_VALUE, 1}, Integer.MIN_VALUE) == false
                && hasTwoSum(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE}, Integer.MAX_VALUE) == false,
                "sums that would overflow an int are compared as longs, so no false positives");

        number++;
        java.util.Random rng = new java.util.Random(560);
        int bad = 0;
        for (int round = 0; round < 3000; round++) {
            int[] nums = new int[rng.nextInt(10)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(21) - 10;
            }
            int k = rng.nextInt(31) - 15;
            boolean oracle = false;
            for (int i = 0; i < nums.length && !oracle; i++) {
                for (int j = i + 1; j < nums.length; j++) {
                    if (nums[i] + nums[j] == k) {
                        oracle = true;
                        break;
                    }
                }
            }
            if (hasTwoSum(nums, k) != oracle) {
                bad++;
            }
        }
        check(number, bad == 0, "3000 seeded random arrays match the O(n^2) pair check | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
