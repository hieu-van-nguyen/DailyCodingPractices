/*
 * This problem was asked by Amazon.
 *
 * Given a pivot x, and a list lst, partition the list into three parts.
 *
 * The first part contains all elements in lst that are less than x
 * The second part contains all elements in lst that are equal to x
 * The third part contains all elements in lst that are larger than x
 * Ordering within a part can be arbitrary.
 *
 * For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
 * partition may be [9, 3, 5, 10, 10, 12, 14]
 *
 * (This is the same three-way partition as `SortColors`, generalized
 * from the fixed values 0/1/2 to an arbitrary pivot.)
 */

import java.util.Arrays;
import java.util.Random;

public final class PartitionThreeWay {

    private PartitionThreeWay() {
    }

    /**
     * Dutch national flag with three pointers: {@code lo} is the end of the "less than x" region, {@code hi} is the
     * start of the "greater than x" region, and {@code i} scans the unclassified middle. A smaller element is
     * swapped into the low region, a larger one into the high region (and NOT advanced past, since the swapped-in
     * element is still unclassified), and an equal one is left in place.
     *
     * <p>Mutates {@code lst} in place and returns it.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] partitionAround(int[] lst, int x) {
        int lo = 0;
        int i = 0;
        int hi = lst.length - 1;
        while (i <= hi) {
            if (lst[i] < x) {
                swap(lst, lo, i);
                lo++;
                i++;
            } else if (lst[i] > x) {
                swap(lst, i, hi);
                hi--;
            } else {
                i++;
            }
        }
        return lst;
    }

    private static void swap(int[] a, int i, int j) {
        int tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
    }

    /** Independent check: same multiset, and the three regions are in order. */
    public static boolean isValidPartition(int[] result, int[] original, int x) {
        int[] sortedResult = result.clone();
        int[] sortedOriginal = original.clone();
        Arrays.sort(sortedResult);
        Arrays.sort(sortedOriginal);
        if (!Arrays.equals(sortedResult, sortedOriginal)) {
            return false;
        }
        int stage = 0;   // 0: expecting < x, 1: expecting == x, 2: expecting > x
        for (int value : result) {
            int kind = value < x ? 0 : (value == x ? 1 : 2);
            if (kind < stage) {
                return false;
            }
            stage = kind;
        }
        return true;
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
        int[] pivots = {10, 5, 5, 5, 5, 0, 4, 7};
        int[][] lists = {
            {9, 12, 3, 5, 14, 10, 10},
            {},
            {5, 5, 5},
            {1, 2, 3},                    // nothing equal or larger
            {9, 8, 7},                    // nothing smaller or equal
            {3, -1, 0, 2, -5, 0, 1},      // negatives and zero pivot
            {4, 9, 1, 4, 9, 1, 4},
            {7},
        };

        int number = 0;
        for (int i = 0; i < lists.length; i++) {
            number++;
            int[] lst = lists[i];
            int[] original = lst.clone();
            int[] result = partitionAround(lst, pivots[i]);
            boolean ok = result == lst && isValidPartition(result, original, pivots[i]);
            check(number, ok, "x=" + pivots[i] + ", lst=" + Arrays.toString(original) + " | Got: "
                    + Arrays.toString(result));
        }

        // Extra (Java): random arrays, including extreme values.
        number++;
        Random rng = new Random(19);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int[] lst = new int[rng.nextInt(20)];
            for (int i = 0; i < lst.length; i++) {
                lst[i] = rng.nextInt(9) - 4;
            }
            int x = rng.nextInt(9) - 4;
            int[] original = lst.clone();
            if (!isValidPartition(partitionAround(lst, x), original, x)) {
                bad++;
            }
        }
        int[] extremes = {Integer.MAX_VALUE, Integer.MIN_VALUE, 0, Integer.MAX_VALUE, Integer.MIN_VALUE};
        int[] extremesOriginal = extremes.clone();
        boolean extremesOk = isValidPartition(partitionAround(extremes, 0), extremesOriginal, 0);
        check(number, bad == 0 && extremesOk, "1000 seeded random arrays and extreme int values partition "
                + "correctly | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
