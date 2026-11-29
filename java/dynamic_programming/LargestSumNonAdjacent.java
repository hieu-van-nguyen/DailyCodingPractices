/*
 * This problem was asked by Airbnb.
 *
 * Given a list of integers, write a function that returns the largest sum of
 * non-adjacent numbers. Numbers can be 0 or negative.
 *
 * For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
 * [5, 1, 1, 5] should return 10, since we pick 5 and 5.
 *
 * Follow-up: Can you do this in O(N) time and constant space?
 *
 * Design note: picking zero numbers is a valid (empty) selection, so an
 * all-negative input returns 0 rather than the least-negative element.
 */

public final class LargestSumNonAdjacent {

    private LargestSumNonAdjacent() {
    }

    /**
     * Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
     * time / O(1) space follow-up:
     * <ul>
     * <li>incl = best sum of a selection that ends by taking the current number</li>
     * <li>excl = best sum of a selection that skips the current number</li>
     * </ul>
     * Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
     * inputs). The sums are held in a long, which cannot overflow for int inputs unless the array has more than
     * about 4 billion elements.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long largestSumNonAdjacent(int[] nums) {
        long incl = 0;
        long excl = 0;

        for (int num : nums) {
            long newIncl = excl + num;
            excl = Math.max(incl, excl);
            incl = newIncl;
        }

        return Math.max(incl, excl);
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
            {2, 4, 6, 2, 5},
            {5, 1, 1, 5},
            {},
            {-1, -2, -3},           // all negative -> empty selection wins
            {0, 0, 0},
            {5},
            {3, -5, 3, -5, 3},      // negatives force skipping alternates anyway
        };
        long[] expected = {13, 10, 0, 0, 0, 5, 9};

        for (int i = 0; i < inputs.length; i++) {
            long result = largestSumNonAdjacent(inputs[i]);
            check(i + 1, result == expected[i], "Input: " + java.util.Arrays.toString(inputs[i]) + " | Expected: "
                    + expected[i] + ", Got: " + result);
        }

        long big = largestSumNonAdjacent(new int[]{Integer.MAX_VALUE, 0, Integer.MAX_VALUE});
        check(inputs.length + 1, big == 2L * Integer.MAX_VALUE,
                "sums beyond the int range are exact | Expected: " + 2L * Integer.MAX_VALUE + ", Got: " + big);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
