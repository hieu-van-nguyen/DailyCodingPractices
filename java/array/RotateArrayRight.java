/*
 * This problem was asked by Amazon.
 *
 * Given an array and a number k that's smaller than the length of the
 * array, rotate the array to the right k elements in-place
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public final class RotateArrayRight {

    private RotateArrayRight() {
    }

    /**
     * Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
     * remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
     *
     * <p>The same array object is modified and returned. Though the prompt promises k &lt; n, k is reduced
     * modulo n (floor modulo, so a negative k rotates left); an empty array is returned unchanged.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] rotateRight(int[] nums, int k) {
        int n = nums.length;
        if (n == 0) {
            return nums;
        }
        int shift = Math.floorMod(k, n);

        reverse(nums, 0, n - 1);
        reverse(nums, 0, shift - 1);
        reverse(nums, shift, n - 1);
        return nums;
    }

    /**
     * Same three-reversal rotation for a generic mutable list (the Python version accepts any list, e.g. of
     * strings). The same list object is modified and returned.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static <T> List<T> rotateRight(List<T> nums, int k) {
        int n = nums.size();
        if (n == 0) {
            return nums;
        }
        int shift = Math.floorMod(k, n);

        reverse(nums, 0, n - 1);
        reverse(nums, 0, shift - 1);
        reverse(nums, shift, n - 1);
        return nums;
    }

    private static void reverse(int[] nums, int left, int right) {
        int l = left;
        int r = right;
        while (l < r) {
            int tmp = nums[l];
            nums[l] = nums[r];
            nums[r] = tmp;
            l++;
            r--;
        }
    }

    private static void reverse(List<?> nums, int left, int right) {
        int l = left;
        int r = right;
        while (l < r) {
            Collections.swap(nums, l, r);
            l++;
            r--;
        }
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
            {1, 2, 3, 4, 5},
            {1, 2, 3, 4, 5, 6},
            {1, 2, 3, 4, 5},
            {1, 2, 3, 4, 5},
            {1, 2, 3, 4, 5},     // a full turn
            {1, 2, 3, 4, 5},     // wraps past the length
            {1, 2, 3, 4, 5},     // negative rotates left
            {1},
            {},
        };
        int[] ks = {2, 1, 0, 4, 5, 7, -1, 3, 2};
        int[][] expecteds = {
            {4, 5, 1, 2, 3},
            {6, 1, 2, 3, 4, 5},
            {1, 2, 3, 4, 5},
            {2, 3, 4, 5, 1},
            {1, 2, 3, 4, 5},
            {4, 5, 1, 2, 3},
            {2, 3, 4, 5, 1},
            {1},
            {},
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] nums = inputs[i];
            int[] result = rotateRight(nums, ks[i]);
            boolean ok = Arrays.equals(result, expecteds[i]) && result == nums;
            check(number, ok, "k=" + ks[i] + ", expected " + Arrays.toString(expecteds[i]) + " in place | Got: "
                    + Arrays.toString(result));
        }

        // The Python test rotates a list of strings; the generic List overload covers the same case.
        number++;
        List<String> letters = new ArrayList<>(Arrays.asList("a", "b", "c"));
        List<String> rotated = rotateRight(letters, 1);
        check(number, rotated.equals(Arrays.asList("c", "a", "b")) && rotated == letters,
                "k=1, expected [c, a, b] in place (list of strings) | Got: " + rotated);

        number++;
        java.util.Random rng = new java.util.Random(23);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            int[] nums = new int[1 + rng.nextInt(10)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(10);
            }
            int n = nums.length;
            int k = rng.nextInt(n);
            int[] expected = new int[n];                                // slicing oracle: nums[n-k:] + nums[:n-k]
            System.arraycopy(nums, n - k, expected, 0, k);
            System.arraycopy(nums, 0, expected, k, n - k);
            int[] working = nums.clone();
            if (!Arrays.equals(rotateRight(working, k), expected)) {
                bad++;
            }
        }
        check(number, bad == 0, "300 seeded random arrays match the slicing oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
