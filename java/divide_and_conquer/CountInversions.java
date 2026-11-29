/*
 * This problem was asked by Google.
 *
 * We can determine how "out of order" an array A is by counting the number
 * of inversions it has. Two elements A[i] and A[j] form an inversion if
 * A[i] > A[j] but i < j. That is, a smaller element appears after a larger
 * element.
 *
 * Given an array, count the number of inversions it has. Do this faster
 * than O(N^2) time.
 *
 * You may assume each element in the array is distinct.
 *
 * For example, a sorted list has zero inversions. The array
 * [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
 * array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
 * inversion.
 */

import java.util.Random;

public final class CountInversions {

    private CountInversions() {
    }

    /**
     * Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
     * that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
     * half is exhausted, that right-half element is smaller than every remaining left-half element, so it
     * contributes one inversion per remaining left-half element. The input array is not modified. The count is a
     * long (up to n(n-1)/2 pairs). Equal elements are not counted as inversions.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long countInversions(int[] arr) {
        int[] work = arr.clone();
        int[] buffer = new int[arr.length];
        return sortAndCount(work, buffer, 0, work.length);
    }

    private static long sortAndCount(int[] a, int[] buffer, int lo, int hi) {
        if (hi - lo <= 1) {
            return 0;
        }
        int mid = (lo + hi) >>> 1;
        long total = sortAndCount(a, buffer, lo, mid) + sortAndCount(a, buffer, mid, hi);
        int i = lo;
        int j = mid;
        int k = lo;
        while (i < mid && j < hi) {
            if (a[i] <= a[j]) {
                buffer[k++] = a[i++];
            } else {
                buffer[k++] = a[j++];
                total += mid - i;
            }
        }
        while (i < mid) {
            buffer[k++] = a[i++];
        }
        while (j < hi) {
            buffer[k++] = a[j++];
        }
        System.arraycopy(buffer, lo, a, lo, hi - lo);
        return total;
    }

    /** Independent O(n^2) oracle used only to cross-check small inputs. */
    public static long countInversionsByBruteForce(int[] arr) {
        long count = 0;
        for (int i = 0; i < arr.length; i++) {
            for (int j = i + 1; j < arr.length; j++) {
                if (arr[i] > arr[j]) {
                    count++;
                }
            }
        }
        return count;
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
        int[][] inputs = {{2, 4, 1, 3, 5}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}, {}, {1}, {2, 1}};
        long[] expecteds = {3, 10, 0, 0, 0, 1};
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            long result = countInversions(inputs[i]);
            check(number, result == expecteds[i], "Input: " + java.util.Arrays.toString(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        number++;
        int[] original = {9, 3, 7, 1};
        int[] snapshot = original.clone();
        countInversions(original);
        check(number, java.util.Arrays.equals(original, snapshot), "the input array is not reordered");

        number++;
        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int[] arr = new int[rng.nextInt(30)];
            for (int i = 0; i < arr.length; i++) {
                arr[i] = rng.nextInt(41) - 20;
            }
            if (countInversions(arr) != countInversionsByBruteForce(arr)) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random arrays match the O(n^2) oracle | Mismatches: " + bad);

        number++;
        int n = 200_000;
        int[] reversed = new int[n];
        for (int i = 0; i < n; i++) {
            reversed[i] = n - i;
        }
        long pairs = (long) n * (n - 1) / 2;
        check(number, countInversions(reversed) == pairs, "200000 reversed elements have n(n-1)/2 = " + pairs
                + " inversions (needs a long)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
