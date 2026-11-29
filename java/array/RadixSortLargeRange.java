/*
 * This problem was asked by Amazon.
 *
 * Given an array of a million integers between zero and a billion, out of
 * order, how can you efficiently sort it? Assume that you cannot store an
 * array of a billion elements in memory.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class RadixSortLargeRange {

    private RadixSortLargeRange() {
    }

    /** Sorts with the default digit size of 15 bits; see {@link #radixSort(int[], int)}. */
    public static int[] radixSort(int[] nums) {
        return radixSort(nums, 15);
    }

    /**
     * LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
     * value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
     * of {@code bitsPerPass} bits and sort by one digit at a time, least significant first, each pass with a small
     * bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what makes
     * the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits suffice;
     * the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket counts,
     * prefix offsets, then a stable scatter into a second array).
     *
     * <p>Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of O(n + 2^bitsPerPass), i.e. O(n) for a
     * fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
     * (A comparison sort such as Arrays.sort is also fine at a million elements; radix sort shows how to exploit the
     * bounded range. For data too big for memory one would sort chunks and merge them.)
     *
     * <p>Returns a new sorted array; the input is not modified. Negative numbers throw IllegalArgumentException, as
     * does bitsPerPass &lt; 1. Because the table has 2^bitsPerPass slots, bitsPerPass above 30 is also rejected with
     * IllegalArgumentException (in Python the value is unbounded; here ints keep it within a sane table size).
     *
     * <p>Time Complexity: O(passes * (n + 2^bitsPerPass))
     * <p>Space Complexity: O(n + 2^bitsPerPass)
     */
    public static int[] radixSort(int[] nums, int bitsPerPass) {
        for (int x : nums) {
            if (x < 0) {
                throw new IllegalArgumentException("numbers must be non-negative");
            }
        }
        if (bitsPerPass < 1) {
            throw new IllegalArgumentException("bitsPerPass must be at least 1");
        }
        if (bitsPerPass > 30) {
            throw new IllegalArgumentException("bitsPerPass must be at most 30");
        }

        int[] result = nums.clone();
        if (result.length < 2) {
            return result;
        }

        int mask = (1 << bitsPerPass) - 1;
        long largest = 0;
        for (int x : result) {
            largest = Math.max(largest, x);
        }
        int[] scratch = new int[result.length];
        int shift = 0;
        while ((largest >> shift) != 0) {
            int[] offsets = new int[mask + 2];
            for (int x : result) {
                offsets[((x >> shift) & mask) + 1]++;
            }
            for (int b = 0; b <= mask; b++) {
                offsets[b + 1] += offsets[b];
            }
            for (int x : result) {
                scratch[offsets[(x >> shift) & mask]++] = x;
            }
            int[] tmp = result;
            result = scratch;
            scratch = tmp;
            shift += bitsPerPass;
        }
        return result;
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
                {},
                {5},
                {3, 1, 2},
                {0, 0, 0},
                {1000000000, 0, 999999999, 1},
                {2, 2, 1, 1, 3, 3},
                {32768, 1, 32767, 65536, 32769},    // digit boundaries at 2^15
        };
        int[][] expected = {
                {},
                {5},
                {1, 2, 3},
                {0, 0, 0},
                {0, 1, 999999999, 1000000000},
                {1, 1, 2, 2, 3, 3},
                {1, 32767, 32768, 32769, 65536},
        };

        int number = 0;
        for (int c = 0; c < inputs.length; c++) {
            number++;
            int[] snapshot = inputs[c].clone();
            int[] result = radixSort(inputs[c]);
            check(number, Arrays.equals(result, expected[c]) && Arrays.equals(inputs[c], snapshot),
                    "nums=" + Arrays.toString(inputs[c]) + " | Expected: " + Arrays.toString(expected[c]) + ", Got: "
                            + Arrays.toString(result));
        }

        Random rng = new Random(71);

        number++;
        List<Integer> bad = new ArrayList<>();
        for (int bits : new int[]{1, 3, 8, 15, 16}) {
            int[] data = new int[3000];
            for (int i = 0; i < data.length; i++) {
                data[i] = rng.nextInt(1_000_000_001);
            }
            int[] sorted = data.clone();
            Arrays.sort(sorted);
            if (!Arrays.equals(radixSort(data, bits), sorted)) {
                bad.add(bits);
            }
        }
        check(number, bad.isEmpty(), "the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: "
                + bad);

        number++;
        int[] data = new int[1_000_000];
        for (int i = 0; i < data.length; i++) {
            data[i] = rng.nextInt(1_000_000_001);
        }
        long started = System.nanoTime();
        int[] result = radixSort(data);
        double elapsed = (System.nanoTime() - started) / 1e9;
        int[] sorted = data.clone();
        Arrays.sort(sorted);
        boolean ok = Arrays.equals(result, sorted) && elapsed < 10;
        check(number, ok, "one million integers up to a billion, equal to the built-in sort | Radix took "
                + String.format("%.2f", elapsed) + "s");

        number++;
        boolean threw = false;
        try {
            radixSort(new int[]{3, -1});
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "negative number raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
