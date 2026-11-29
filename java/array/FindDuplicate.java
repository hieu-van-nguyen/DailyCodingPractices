/*
 * This problem was asked by Google.
 *
 * You are given an array of length n + 1 whose elements belong to the set
 * {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
 * Find it in linear time and space.
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class FindDuplicate {

    private FindDuplicate() {
    }

    /**
     * Returns a duplicated value, or null if no value repeats.
     *
     * <p>The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
     * duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static Integer findDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        for (int num : nums) {
            if (!seen.add(num)) {
                return num;
            }
        }
        return null;
    }

    /**
     * Bonus beyond what the prompt requires: O(1) space, without modifying the array. Because every value is
     * in 1..n and the array has n + 1 slots, treating nums[i] as a "next pointer" from index i gives a
     * functional graph that must contain a cycle, and the cycle's entry point is a duplicated value (two
     * different indices point into it). Floyd's tortoise-and-hare finds that entry point.
     *
     * <p>The array must be non-empty with every value in 1..n (an ArrayIndexOutOfBoundsException, a subclass
     * of IndexOutOfBoundsException, is thrown for an empty array or an out-of-range value).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int findDuplicateConstantSpace(int[] nums) {
        int slow = nums[0];
        int fast = nums[0];
        while (true) {
            slow = nums[slow];
            fast = nums[nums[fast]];
            if (slow == fast) {
                break;
            }
        }

        slow = nums[0];
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int count(int[] nums, int value) {
        int c = 0;
        for (int num : nums) {
            if (num == value) {
                c++;
            }
        }
        return c;
    }

    public static void main(String[] args) {
        int[][] testCases = {
                {1, 3, 4, 2, 2},
                {3, 1, 3, 4, 2},
                {1, 1},
                {2, 2, 2, 2, 2},
                {1, 2, 3, 4, 5, 6, 6},
                {4, 3, 1, 4, 2},
                {1, 4, 4, 2, 4},        // a value repeated more than twice
                {2, 1, 2},
        };

        int testNumber = 0;
        for (int[] nums : testCases) {
            testNumber++;
            int[] snapshot = nums.clone();
            Integer found = findDuplicate(nums);
            int foundConstant = findDuplicateConstantSpace(nums);
            boolean ok = found != null && count(nums, found) > 1 && count(nums, foundConstant) > 1
                    && Arrays.equals(nums, snapshot);
            check(testNumber, ok, "nums=" + Arrays.toString(nums) + " | set: " + found + ", Floyd: " + foundConstant
                    + " (each must occur at least twice)");
        }

        testNumber++;
        int[] nums = {5, 3, 1, 4, 2, 3};
        Integer viaSet = findDuplicate(nums);
        check(testNumber, viaSet != null && viaSet == 3 && findDuplicateConstantSpace(nums) == 3,
                "single duplicate: both methods return 3");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
