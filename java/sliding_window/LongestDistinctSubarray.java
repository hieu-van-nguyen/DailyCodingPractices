/*
 * This problem was asked by Google.
 *
 * Given an array of elements, return the length of the longest subarray
 * where all its elements are distinct.
 *
 * For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
 * longest subarray of distinct elements is [5, 2, 3, 4, 1]
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class LongestDistinctSubarray {

    private LongestDistinctSubarray() {
    }

    /**
     * Sliding window [left, right] that always holds distinct elements. {@code lastSeen} maps each value to the
     * index where it most recently appeared. When nums[right] was seen at an index inside the current window,
     * jump {@code left} just past that earlier occurrence; the window is distinct again without ever moving
     * {@code left} backwards. Works for any element type with equals/hashCode.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), k = distinct values
     */
    public static <T> int longestDistinctSubarray(List<T> nums) {
        Map<T, Integer> lastSeen = new HashMap<>();
        int left = 0;
        int best = 0;
        for (int right = 0; right < nums.size(); right++) {
            T value = nums.get(right);
            Integer previous = lastSeen.get(value);
            if (previous != null && previous >= left) {
                left = previous + 1;
            }
            lastSeen.put(value, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }

    /** Convenience overload for int arrays. */
    public static int longestDistinctSubarray(int[] nums) {
        List<Integer> boxed = new ArrayList<>(nums.length);
        for (int value : nums) {
            boxed.add(value);
        }
        return longestDistinctSubarray(boxed);
    }

    /** Independent oracle: try every start and extend while elements stay distinct. */
    public static <T> int longestDistinctSubarrayBruteForce(List<T> nums) {
        int best = 0;
        for (int start = 0; start < nums.size(); start++) {
            Set<T> seen = new HashSet<>();
            for (int i = start; i < nums.size(); i++) {
                if (!seen.add(nums.get(i))) {
                    break;
                }
            }
            best = Math.max(best, seen.size());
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
        List<List<?>> inputs = List.of(
                List.of(5, 1, 3, 5, 2, 3, 4, 1),
                List.of(),
                List.of(7),
                List.of(1, 1, 1, 1),
                List.of(1, 2, 3, 4),                  // already all distinct
                List.of(1, 2, 1, 3, 4, 2, 3),         // [1, 3, 4, 2]
                List.of(2, 1, 2, 1, 2),
                List.of(1, 2, 3, 1, 2, 3),
                List.of("a", "b", "a", "c"));         // not limited to numbers
        int[] expecteds = {5, 0, 1, 1, 4, 4, 2, 3, 3};

        int number = 0;
        for (int i = 0; i < inputs.size(); i++) {
            number++;
            int result = longestDistinctSubarray(inputs.get(i));
            check(number, result == expecteds[i], "nums=" + inputs.get(i) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(9);
        List<List<Integer>> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            List<Integer> nums = new ArrayList<>();
            int length = rng.nextInt(15);
            for (int i = 0; i < length; i++) {
                nums.add(rng.nextInt(6));
            }
            if (longestDistinctSubarray(nums) != longestDistinctSubarrayBruteForce(nums)) {
                bad.add(nums);
            }
        }
        check(number, bad.isEmpty(), "500 seeded random arrays match the oracle | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        check(number, longestDistinctSubarray(new int[]{5, 1, 3, 5, 2, 3, 4, 1}) == 5 && longestDistinctSubarray(new int[0]) == 0,
                "the int[] overload agrees with the list version");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
