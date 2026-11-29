/*
 * This problem was asked by Uber.
 *
 * Suppose an array sorted in ascending order is rotated at some pivot
 * unknown to you beforehand. Find the minimum element in O(log N) time. You
 * may assume the array does not contain duplicates.
 *
 * For example, given [5, 7, 10, 3, 4], return 3
 */

import java.util.ArrayList;
import java.util.List;
import java.util.function.IntUnaryOperator;

public final class RotatedArrayMinimum {

    private RotatedArrayMinimum() {
    }

    /**
     * Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] >
     * nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
     * or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
     * decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
     *
     * <p>An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
     * throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(log n)
     * <p>Space Complexity: O(1)
     */
    public static int findMinimum(int[] nums) {
        return findMinimum(nums.length, i -> nums[i]);
    }

    /**
     * Same search over any random-access source: {@code read.applyAsInt(i)} returns the i-th element of an
     * array of the given size. It lets the tests count how many elements are read.
     */
    public static int findMinimum(int size, IntUnaryOperator read) {
        if (size == 0) {
            throw new IllegalArgumentException("array is empty");
        }
        int lo = 0;
        int hi = size - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (read.applyAsInt(mid) > read.applyAsInt(hi)) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return read.applyAsInt(lo);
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
            {5, 7, 10, 3, 4},
            {1, 2, 3, 4, 5},            // not rotated
            {2, 1},
            {9},
            {3, 4, 5, 1, 2},
            {4, 5, 6, 7, 0, 1, 2},
            {2, 3, 4, 5, 1},            // pivot at the very end
            {5, 1, 2, 3, 4},            // pivot right after the first element
            {-3, -2, -9, -8, -5},
        };
        int[] expecteds = {3, 1, 1, 9, 1, 0, 1, 1, -9};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int result = findMinimum(inputs[i]);
            check(number, result == expecteds[i], "nums=" + java.util.Arrays.toString(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        number++;
        List<String> bad = new ArrayList<>();
        for (int n = 1; n < 40; n++) {
            int[] base = new int[n];
            for (int i = 0; i < n; i++) {
                base[i] = 10 + 3 * i;
            }
            for (int r = 0; r < n; r++) {
                int[] rotated = new int[n];
                for (int i = 0; i < n; i++) {
                    rotated[i] = base[(i + r) % n];
                }
                if (findMinimum(rotated) != base[0]) {
                    bad.add(java.util.Arrays.toString(rotated));
                }
            }
        }
        check(number, bad.isEmpty(), "every rotation of sorted arrays of length 1..39 | Bad: "
                + (bad.isEmpty() ? "[]" : bad.get(0)));

        number++;
        // Count element reads through a wrapper to confirm logarithmic behaviour.
        int[] big = new int[1_000_000];
        for (int i = 0; i < 500_000; i++) {
            big[i] = 500_000 + i;
            big[500_000 + i] = i;
        }
        int[] reads = {0};
        int result = findMinimum(big.length, i -> {
            reads[0]++;
            return big[i];
        });
        check(number, result == 0 && reads[0] < 100, "1,000,000 elements read in O(log n) | Reads: " + reads[0]);

        number++;
        boolean threw = false;
        try {
            findMinimum(new int[0]);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "empty array raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
