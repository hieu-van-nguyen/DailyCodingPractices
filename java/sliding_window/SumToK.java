/*
 * This problem was asked by Lyft.
 *
 * Given a list of integers and a number K, return which contiguous elements of
 * the list sum to K.
 *
 * For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
 * [2, 3, 4], since 2 + 3 + 4 = 9
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class SumToK {

    private SumToK() {
    }

    /**
     * Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
     * k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
     * earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
     * up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
     * negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
     *
     * <p>Returns the slice (a new array) that ends earliest, and among slices ending at the same place the
     * longest one; null if no non-empty contiguous run sums to k. Prefix sums are kept in a long, so they cannot
     * overflow for arrays of up to about 2^31 ints.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int[] findContiguousSum(int[] arr, long k) {
        Map<Long, Integer> firstSeen = new HashMap<>();
        firstSeen.put(0L, 0);
        long total = 0;
        for (int end = 1; end <= arr.length; end++) {
            total += arr[end - 1];
            Integer start = firstSeen.get(total - k);
            if (start != null) {
                return Arrays.copyOfRange(arr, start, end);
            }
            firstSeen.putIfAbsent(total, end);
        }
        return null;
    }

    /** Independent oracle: whether any non-empty slice sums to k. */
    public static boolean findContiguousSumByBruteForce(int[] arr, long k) {
        for (int a = 0; a < arr.length; a++) {
            long sum = 0;
            for (int b = a; b < arr.length; b++) {
                sum += arr[b];
                if (sum == k) {
                    return true;
                }
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static long sum(int[] values) {
        long total = 0;
        for (int v : values) {
            total += v;
        }
        return total;
    }

    public static void main(String[] args) {
        int[][] lists = {
            {1, 2, 3, 4, 5},        // prompt example
            {10, 2, -2, -20, 10},   // negatives: this slice ends before [-20, 10] does
            {1, 4, 20, 3, 10, 5},
            {1, 2, 3},
            {5},
            {},
            {0, 0},                 // zeros: earliest-ending slice
            {3, -3, 4},             // the longest slice ending at the same place
            {-1, -2, -3},
            {1, -1, 1, -1},
        };
        long[] ks = {9, -10, 33, 10, 5, 0, 0, 4, -5, 0};
        int[][] expecteds = {
            {2, 3, 4}, {10, 2, -2, -20}, {20, 3, 10}, null, {5}, null, {0}, {3, -3, 4}, {-2, -3}, {1, -1},
        };
        int number = 0;
        for (int i = 0; i < lists.length; i++) {
            number++;
            int[] result = findContiguousSum(lists[i], ks[i]);
            boolean valid = result == null || (sum(result) == ks[i] && result.length > 0);
            check(number, Arrays.equals(result, expecteds[i]) && valid, "list=" + Arrays.toString(lists[i]) + ", K="
                    + ks[i] + " | Expected: " + Arrays.toString(expecteds[i]) + ", Got: " + Arrays.toString(result));
        }

        number++;
        java.util.Random rng = new java.util.Random(513);
        List<String> bad = new ArrayList<>();
        int found = 0;
        for (int round = 0; round < 3000; round++) {
            int[] arr = new int[rng.nextInt(13)];
            for (int i = 0; i < arr.length; i++) {
                arr[i] = rng.nextInt(13) - 6;
            }
            long k = rng.nextInt(25) - 12;
            int[] result = findContiguousSum(arr, k);
            boolean exists = findContiguousSumByBruteForce(arr, k);
            if (result != null) {
                found++;
            }
            boolean contiguous = result == null;
            if (result != null) {
                for (int a = 0; a + result.length <= arr.length && !contiguous; a++) {
                    contiguous = Arrays.equals(Arrays.copyOfRange(arr, a, a + result.length), result);
                }
            }
            if ((result != null) != exists
                    || (result != null && (sum(result) != k || result.length == 0 || !contiguous))) {
                bad.add(Arrays.toString(arr) + " K=" + k);
            }
        }
        check(number, bad.isEmpty() && found > 300, "3000 seeded random lists with negatives (" + found
                + " with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums "
                + "to K | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        int n = 200_000;
        int[] ascending = new int[n];
        for (int i = 0; i < n; i++) {
            ascending[i] = i + 1;
        }
        int[] result = findContiguousSum(ascending, (long) n * (n + 1) / 2);
        check(number, result != null && result.length == n, n + " elements in one pass");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
