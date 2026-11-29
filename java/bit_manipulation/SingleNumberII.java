/*
 * This problem was asked by Google.
 *
 * Given an array of integers where every integer occurs three times except
 * for one integer, which only occurs once, find and return the
 * non-duplicated integer.
 *
 * For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
 * [13, 19, 13, 13], return 19.
 *
 * Do this in O(N) time and O(1) space.
 *
 * Note: the Python implementation assumes non-negative integers, because Python integers are
 * arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
 * Java port uses 32-bit int, which is exactly that fixed-width representation, so it also handles negative
 * numbers.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class SingleNumberII {

    private SingleNumberII() {
    }

    /**
     * Finds the integer that occurs once when every other integer occurs three times.
     *
     * <p>Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
     * accumulators instead of 32 separate counters. {@code ones} holds bits that have appeared exactly once
     * (mod 3) since being last cleared; {@code twos} holds bits that have appeared exactly twice (mod 3). A bit
     * cycles ones -&gt; twos -&gt; cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
     * {@code ones} after processing every number belongs to the singleton.
     *
     * <p>Supported range: any {@code int}, negative values included. An empty array returns 0 (as in the Python
     * version); input that does not follow the three-times rule gives an unspecified result.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int singleNumber(int[] nums) {
        int ones = 0;
        int twos = 0;

        for (int num : nums) {
            ones = (ones ^ num) & ~twos;
            twos = (twos ^ num) & ~ones;
        }

        return ones;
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
            {6, 1, 3, 3, 3, 6, 6},
            {13, 19, 13, 13},
            {0, 0, 0, 5},
            {42},
            {2, 2, 2, 7, 7, 7, 9},
        };
        int[] expected = {1, 19, 5, 42, 9};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int result = singleNumber(inputs[i]);
            check(number, result == expected[i],
                    "Input: " + java.util.Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        check(number, singleNumber(new int[] {-7, -7, 4, -7}) == 4
                        && singleNumber(new int[] {-3, 5, 5, 5, -3, -3, -2}) == -2
                        && singleNumber(new int[] {Integer.MIN_VALUE, 9, 9, 9}) == Integer.MIN_VALUE
                        && singleNumber(new int[] {Integer.MAX_VALUE, Integer.MAX_VALUE, -1, Integer.MAX_VALUE}) == -1
                        && singleNumber(new int[0]) == 0,
                "negative numbers, Integer.MIN_VALUE and the empty array (a Java extension of the non-negative Python version)");

        number++;
        Random rng = new Random(33);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            List<Integer> list = new ArrayList<>();
            Map<Integer, Integer> counts = new HashMap<>();
            int single = rng.nextInt();
            list.add(single);
            counts.put(single, 1);
            int groups = rng.nextInt(8);
            for (int g = 0; g < groups; g++) {
                int v = rng.nextInt(4) == 0 ? rng.nextInt(7) - 3 : rng.nextInt();
                if (counts.containsKey(v)) {
                    continue;
                }
                counts.put(v, 3);
                Collections.addAll(list, v, v, v);
            }
            Collections.shuffle(list, rng);
            int[] nums = new int[list.size()];
            int oracle = 0;
            for (int i = 0; i < nums.length; i++) {
                nums[i] = list.get(i);
            }
            for (Map.Entry<Integer, Integer> e : counts.entrySet()) {
                if (e.getValue() == 1) {
                    oracle = e.getKey();
                }
            }
            if (singleNumber(nums) != oracle) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: " + bad);

        number++;
        int[] big = new int[3 * 50000 + 1];
        for (int i = 0; i < 50000; i++) {
            big[3 * i] = i;
            big[3 * i + 1] = i;
            big[3 * i + 2] = i;
        }
        big[big.length - 1] = 123456789;
        check(number, singleNumber(big) == 123456789, "150001 elements in one linear pass finds the single number");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
