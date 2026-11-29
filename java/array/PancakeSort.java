/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a list, sort it using this method: reverse(lst, i, j), which
 * reverses lst from i to j
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class PancakeSort {

    private PancakeSort() {
    }

    /** The reversal primitive, as a pluggable operation so callers can count or inspect the calls. */
    @FunctionalInterface
    public interface Reverser {
        void reverse(int[] lst, int i, int j);
    }

    /**
     * The one allowed primitive: reverses lst[i..j] (inclusive) in place.
     */
    public static void reverse(int[] lst, int i, int j) {
        while (i < j) {
            int tmp = lst[i];
            lst[i] = lst[j];
            lst[j] = tmp;
            i++;
            j--;
        }
    }

    /** Sorts using the default {@link #reverse} primitive; see {@link #sortWithReverse(int[], Reverser)}. */
    public static int[] sortWithReverse(int[] lst) {
        return sortWithReverse(lst, PancakeSort::reverse);
    }

    /**
     * Selection sort driven only by reversals (pancake sorting). For each position {@code end} from the back of the
     * array down to 1: find the index of the largest element in lst[0..end], reverse lst[0..index] to bring it to the
     * front, then reverse lst[0..end] to drop it into its final place at {@code end}. All mutation goes through
     * {@code reverseFn}, so a caller can count or inspect the operations. If the maximum is already in place no
     * reversals are made for that position.
     *
     * <p>Mutates {@code lst} in place and returns it. Uses at most 2(n - 1) reversals.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(1)
     */
    public static int[] sortWithReverse(int[] lst, Reverser reverseFn) {
        for (int end = lst.length - 1; end > 0; end--) {
            int maxIndex = 0;
            for (int k = 1; k <= end; k++) {
                if (lst[k] > lst[maxIndex]) {
                    maxIndex = k;
                }
            }
            if (maxIndex == end) {
                continue;
            }
            if (maxIndex != 0) {
                reverseFn.reverse(lst, 0, maxIndex);
            }
            reverseFn.reverse(lst, 0, end);
        }
        return lst;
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
        int[][] testCases = {
                {3, 1, 2},
                {5, 4, 3, 2, 1},
                {1, 2, 3, 4, 5},
                {},
                {7},
                {2, 2, 1, 1},
                {9, -3, 5, 0, -3, 12},
                {4, 3, 5, 1, 2},
        };

        int number = 0;
        for (int[] lst : testCases) {
            number++;
            int[] original = lst.clone();
            int[] sortedCopy = lst.clone();
            Arrays.sort(sortedCopy);
            int[] result = sortWithReverse(lst);
            boolean ok = result == lst && Arrays.equals(result, sortedCopy);
            check(number, ok, Arrays.toString(original) + " | Expected: " + Arrays.toString(sortedCopy) + ", Got: "
                    + Arrays.toString(result));
        }

        // Every mutation must route through reverse(): a spy that records the
        // calls and applies them to a shadow array must reproduce the result.
        number++;
        List<int[]> calls = new ArrayList<>();
        Reverser spy = (lst, i, j) -> {
            calls.add(new int[]{i, j});
            reverse(lst, i, j);
        };

        int[] data = {4, 3, 5, 1, 2};
        sortWithReverse(data, spy);
        int[] replay = {4, 3, 5, 1, 2};
        for (int[] call : calls) {
            reverse(replay, call[0], call[1]);
        }
        boolean ok = Arrays.equals(replay, data) && Arrays.equals(data, new int[]{1, 2, 3, 4, 5})
                && calls.size() > 0 && calls.size() <= 2 * (data.length - 1);
        check(number, ok, "replaying only the recorded reverse() calls reproduces the sort (" + calls.size()
                + " calls, limit 2(n-1)=" + 2 * (data.length - 1) + ")");

        number++;
        calls.clear();
        sortWithReverse(new int[]{1, 2, 3}, spy);
        check(number, calls.isEmpty(), "already-sorted input makes no reversals | Got: " + calls.size() + " calls");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
