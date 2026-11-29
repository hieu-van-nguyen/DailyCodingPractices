/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers in which two elements appear exactly once and
 * all other elements appear exactly twice, find the two elements that
 * appear only once.
 *
 * For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
 * The order does not matter.
 *
 * Follow-up: Can you do this in linear time and constant space?
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class TwoSingleNumbers {

    private TwoSingleNumbers() {
    }

    /**
     * Finds the two elements that appear only once (every other element appears exactly twice).
     *
     * <p>Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
     * and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
     * a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
     * with the bit set and those without. a and b land in different groups, and every duplicate pair stays
     * together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
     * group.
     *
     * <p>Returns the two numbers as a 2-element array sorted ascending (the order is arbitrary in the prompt;
     * sorting makes the result deterministic). Works for any {@code int} values, negatives included. If the input
     * does not follow the rule the result is unspecified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] findTwoSingles(int[] nums) {
        int xorAll = 0;
        for (int num : nums) {
            xorAll ^= num;
        }

        int lowestBit = xorAll & -xorAll;

        int a = 0;
        int b = 0;
        for (int num : nums) {
            if ((num & lowestBit) != 0) {
                a ^= num;
            } else {
                b ^= num;
            }
        }
        return new int[] {Math.min(a, b), Math.max(a, b)};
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
            {2, 4, 6, 8, 10, 2, 6, 10},
            {1, 2},
            {0, 1},                         // one single is 0
            {5, 5, 3, 9, 3, 7},
            {-1, 2, -1, 3},                 // negative duplicates
            {-4, 6, 6, 8},                  // negative single
            {1, 1, 2, 2, 3, 4, 3, 5},
        };
        int[][] expected = {{4, 8}, {1, 2}, {0, 1}, {7, 9}, {2, 3}, {-4, 8}, {4, 5}};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] result = findTwoSingles(inputs[i]);
            check(number, Arrays.equals(result, expected[i]), "nums=" + Arrays.toString(inputs[i])
                    + " | Expected: " + Arrays.toString(expected[i]) + ", Got: " + Arrays.toString(result));
        }

        number++;
        check(number, Arrays.equals(findTwoSingles(new int[] {Integer.MIN_VALUE, 7, 7, Integer.MAX_VALUE}),
                        new int[] {Integer.MIN_VALUE, Integer.MAX_VALUE})
                        && Arrays.equals(findTwoSingles(new int[] {-5, Integer.MIN_VALUE, -5, 3}), new int[] {Integer.MIN_VALUE, 3}),
                "Integer.MIN_VALUE and MAX_VALUE as singles (lowest set bit may be the sign bit)");

        number++;
        Random rng = new Random(34);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            Set<Integer> used = new HashSet<>();
            List<Integer> list = new ArrayList<>();
            int[] singles = new int[2];
            for (int s = 0; s < 2; ) {
                int v = rng.nextInt(3) == 0 ? rng.nextInt(21) - 10 : rng.nextInt();
                if (used.add(v)) {
                    singles[s++] = v;
                    list.add(v);
                }
            }
            int pairs = rng.nextInt(10);
            for (int p = 0; p < pairs; p++) {
                int v = rng.nextInt(3) == 0 ? rng.nextInt(21) - 10 : rng.nextInt();
                if (used.add(v)) {
                    list.add(v);
                    list.add(v);
                }
            }
            Collections.shuffle(list, rng);
            int[] nums = new int[list.size()];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = list.get(i);
            }
            Arrays.sort(singles);
            if (!Arrays.equals(findTwoSingles(nums), singles)) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random shuffled arrays match the planted singles | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
