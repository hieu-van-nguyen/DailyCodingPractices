/*
 * This problem was asked by Sumo Logic.
 *
 * Given an unsorted array, in which all elements are distinct, find a "peak"
 * element in O(log N) time.
 *
 * An element is considered a peak if it is greater than both its left and
 * right neighbors. It is guaranteed that the first and last elements are
 * lower than all others
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.function.IntUnaryOperator;

public final class FindPeakElement {

    private FindPeakElement() {
    }

    /**
     * Binary search on the slope. Look at the middle element:
     * <ul>
     * <li>if it is greater than both neighbours, it is a peak;</li>
     * <li>if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
     * lower than everything else, it must come back down somewhere to the right, so a peak exists in the right
     * half;</li>
     * <li>otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
     * element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
     * half.</li>
     * </ul>
     * Each step discards half of the candidates. The first and last elements are never candidates (they cannot
     * exceed a neighbour they lack).
     *
     * <p>Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
     * ({@link IllegalArgumentException} otherwise). If the promised guarantees do not hold and the search runs
     * out of candidates, {@link IllegalArgumentException} is thrown.
     *
     * <p>Time Complexity: O(log N)
     * <p>Space Complexity: O(1)
     */
    public static int findPeakIndex(int[] values) {
        return findPeakIndex(values.length, i -> values[i]);
    }

    /**
     * Same search over a read-only view: {@code at} returns the element at an index in [0, length). It lets the
     * tests count how many elements are read.
     */
    public static int findPeakIndex(int length, IntUnaryOperator at) {
        if (length < 3) {
            throw new IllegalArgumentException("need at least three elements");
        }
        int low = 1;
        int high = length - 2;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int left = at.applyAsInt(mid - 1);
            int middle = at.applyAsInt(mid);
            int right = at.applyAsInt(mid + 1);
            if (left < middle && middle > right) {
                return mid;
            }
            if (middle < right) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        throw new IllegalArgumentException("no peak found: the array breaks the stated guarantees");
    }

    /** The peak element itself rather than its index. */
    public static int findPeak(int[] values) {
        return values[findPeakIndex(values)];
    }

    /** Independent oracle: every index that beats both neighbours, by a plain scan. */
    public static List<Integer> allPeakIndices(int[] values) {
        List<Integer> peaks = new ArrayList<>();
        for (int i = 1; i < values.length - 1; i++) {
            if (values[i - 1] < values[i] && values[i] > values[i + 1]) {
                peaks.add(i);
            }
        }
        return peaks;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean throwsIllegalArgument(int[] values) {
        try {
            findPeakIndex(values);
            return false;
        } catch (IllegalArgumentException expected) {
            return true;
        }
    }

    private static int permutationBad = 0;
    private static int permutationChecked = 0;

    /** Fills middle[position..] with every ordering of the unused values from [2, n), testing each full array. */
    private static void permute(int[] values, boolean[] used, int position, int n, int end0, int end1) {
        if (position == n - 1) {
            values[0] = end0;
            values[n - 1] = end1;
            permutationChecked++;
            if (!allPeakIndices(values).contains(findPeakIndex(values))) {
                permutationBad++;
            }
            return;
        }
        for (int v = 2; v < n; v++) {
            if (!used[v]) {
                used[v] = true;
                values[position] = v;
                permute(values, used, position + 1, n, end0, end1);
                used[v] = false;
            }
        }
    }

    public static void main(String[] args) {
        int[] values = {1, 3, 5, 4, 2, 0};
        int result = findPeakIndex(values);
        check(1, result == 2 && findPeak(values) == 5, "a single mountain | Expected index 2 (value 5), Got: " + result);

        values = new int[]{0, 5, 2, 8, 3, 1};
        result = findPeakIndex(values);
        check(2, result == 1 || result == 3, "two peaks: either is acceptable | Got index " + result + ", value "
                + values[result]);

        check(3, findPeakIndex(new int[]{0, 9, 1}) == 1, "the smallest valid array");
        check(4, findPeak(new int[]{0, 1, 2, 3, 4, 5, 6, 2, 1}) == 6, "strictly rising then falling");

        int accepted = 0;
        int[][] invalid = {{}, {1}, {1, 2}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}};
        for (int[] bad : invalid) {
            if (!throwsIllegalArgument(bad)) {
                accepted++;
            }
        }
        check(5, accepted == 0, "too short, or breaking the end-point guarantee (monotone), throws "
                + "IllegalArgumentException | Accepted: " + accepted);

        for (int n = 3; n < 8; n++) {
            permute(new int[n], new boolean[n], 1, n, 0, 1);
            permute(new int[n], new boolean[n], 1, n, 1, 0);
        }
        check(6, permutationBad == 0, "every valid array of 3 to 7 elements (" + permutationChecked
                + " of them): the index returned really is a peak | Bad: " + permutationBad);

        Random rng = new Random(125);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int n = 3 + rng.nextInt(58);
            Set<Integer> chosen = new HashSet<>();
            int[] arr = new int[n];
            arr[0] = rng.nextInt(2);
            for (int i = 1; i < n - 1; i++) {
                int v;
                do {
                    v = 10 + rng.nextInt(5 * n);                       // distinct, values spread out
                } while (!chosen.add(v));
                arr[i] = v;
            }
            arr[n - 1] = 1 - arr[0];
            if (!allPeakIndices(arr).contains(findPeakIndex(arr))) {
                bad++;
            }
        }
        check(7, bad == 0, "1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: " + bad);

        int n = 1_000_000;
        int[] big = new int[n];
        Set<Integer> chosen = new HashSet<>();
        big[0] = 0;
        for (int i = 1; i < n - 1; i++) {
            int v;
            do {
                v = 2 + rng.nextInt(10 * n - 2);
            } while (!chosen.add(v));
            big[i] = v;
        }
        big[n - 1] = 1;
        int[] reads = {0};
        int index = findPeakIndex(n, i -> {
            reads[0]++;
            return big[i];
        });
        int limit = 3 * (int) Math.ceil(Math.log(n) / Math.log(2)) + 6;
        boolean ok = allPeakIndices(big).contains(index) && reads[0] <= limit;
        check(8, ok, "a random array of a million elements: only " + reads[0] + " reads (limit " + limit
                + ", a scan would need " + n + ")");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
