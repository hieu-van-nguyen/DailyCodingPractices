/*
 * This problem was asked by Facebook.
 *
 * Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.
 *
 * For example, given the following list:
 *
 * ```python
 * [3, 5, 8, 0, 8]
 * ```
 *
 * Return the following 3 partitions:
 *
 * ```python
 * [[3, 5],
 *  [8, 0],
 *  [8]]
 * ```
 *
 * Which each add up to 8.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class PartitionIntoThreeEqualSums {

    private PartitionIntoThreeEqualSums() {
    }

    private static List<Integer> slice(int[] nums, int from, int to) {
        List<Integer> out = new ArrayList<>(to - from);
        for (int i = from; i < to; i++) {
            out.add(nums[i]);
        }
        return out;
    }

    /**
     * One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
     * reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
     * LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
     * keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
     * than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
     * the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
     *
     * <p>The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
     * accepted (negative numbers throw IllegalArgumentException). When the whole array sums to zero (all zeros) any
     * three non-empty parts work; the first two elements and the rest are returned, if there are at least three
     * elements. Otherwise returns {@code null} (the Java form of the prompt's "null"), including arrays shorter than
     * three, where three non-empty partitions cannot exist. The total is accumulated in a long.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the returned slices
     */
    public static List<List<Integer>> partitionInThree(int[] nums) {
        for (int x : nums) {
            if (x < 0) {
                throw new IllegalArgumentException("nums must be non-negative integers");
            }
        }
        int n = nums.length;
        long total = 0;
        for (int x : nums) {
            total += x;
        }
        if (n < 3 || total % 3 != 0) {
            return null;
        }
        long target = total / 3;
        if (target == 0) {
            List<List<Integer>> parts = new ArrayList<>();
            parts.add(slice(nums, 0, 1));
            parts.add(slice(nums, 1, 2));
            parts.add(slice(nums, 2, n));
            return parts;
        }
        int firstCut = -1;
        int secondCut = -1;
        long running = 0;
        for (int index = 0; index < n; index++) {
            running += nums[index];
            if (running == target) {
                firstCut = index;
            } else if (running == 2 * target) {
                secondCut = index;
            }
        }
        if (firstCut == -1 || secondCut == -1) {
            return null;
        }
        List<List<Integer>> parts = new ArrayList<>();
        parts.add(slice(nums, 0, firstCut + 1));
        parts.add(slice(nums, firstCut + 1, secondCut + 1));
        parts.add(slice(nums, secondCut + 1, n));
        return parts;
    }

    private static long sum(int[] nums, int from, int to) {
        long s = 0;
        for (int i = from; i < to; i++) {
            s += nums[i];
        }
        return s;
    }

    /** Independent oracle: try every pair of cut points. */
    public static boolean canPartitionByBruteForce(int[] nums) {
        int n = nums.length;
        for (int i = 1; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                long a = sum(nums, 0, i);
                if (a == sum(nums, i, j) && a == sum(nums, j, n)) {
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

    private static List<List<Integer>> lists(int[]... parts) {
        List<List<Integer>> out = new ArrayList<>();
        for (int[] part : parts) {
            out.add(slice(part, 0, part.length));
        }
        return out;
    }

    /** Null, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums. */
    private static boolean valid(int[] nums, List<List<Integer>> result) {
        if (result == null) {
            return true;
        }
        if (result.size() != 3) {
            return false;
        }
        List<Integer> joined = new ArrayList<>();
        long[] sums = new long[3];
        for (int p = 0; p < 3; p++) {
            if (result.get(p).isEmpty()) {
                return false;
            }
            for (int x : result.get(p)) {
                sums[p] += x;
            }
            joined.addAll(result.get(p));
        }
        return sums[0] == sums[1] && sums[1] == sums[2] && joined.equals(slice(nums, 0, nums.length));
    }

    public static void main(String[] args) {
        List<List<Integer>> result = partitionInThree(new int[]{3, 5, 8, 0, 8});
        check(1, result != null && result.equals(lists(new int[]{3, 5}, new int[]{8, 0}, new int[]{8})),
                "prompt example | Got: " + result);

        int[][] inputs = {
                {1, 1, 1}, {1, 2, 3}, {2, 2, 2, 2}, {}, {9}, {3, 3},
                {1, 2, 1, 2, 1, 2}, {6, 3, 4, 5}, {6, 3, 3, 6}, {4, 4, 4}, {1, 1, 2, 0, 2},
                {0, 0, 0}, {0, 0, 0, 0, 0}, {0, 5, 0, 5, 0, 5, 0},
                {5, 5, 5, 5, 5, 5, 5, 5, 5},
        };
        int[][][] expected = {
                {{1}, {1}, {1}}, null, null, null, null, null,
                {{1, 2}, {1, 2}, {1, 2}}, null, {{6}, {3, 3}, {6}}, {{4}, {4}, {4}}, {{1, 1}, {2, 0}, {2}},
                {{0}, {0}, {0}}, {{0}, {0}, {0, 0, 0}}, {{0, 5, 0}, {5, 0}, {5, 0}},
                {{5, 5, 5}, {5, 5, 5}, {5, 5, 5}},
        };
        int number = 1;
        for (int c = 0; c < inputs.length; c++) {
            number++;
            int[] nums = inputs[c];
            List<List<Integer>> got = partitionInThree(nums);
            List<List<Integer>> want = expected[c] == null ? null : lists(expected[c]);
            boolean same = want == null ? got == null : want.equals(got);
            boolean ok = same && valid(nums, got) && (got != null) == canPartitionByBruteForce(nums);
            check(number, ok, Arrays.toString(nums) + " | Expected: " + want + ", Got: " + got);
        }

        number++;
        List<String> errors = new ArrayList<>();
        // Python also rejects floats / bools / strings; those cannot be expressed in an int[], so only negatives remain.
        int[][] badInputs = {{1, -1, 2}, {-5, 1, 1}, {1, 1, -1}, {0, 0, Integer.MIN_VALUE}};
        for (int[] bad : badInputs) {
            try {
                partitionInThree(bad);
                errors.add(Arrays.toString(bad));
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(number, errors.isEmpty(), "negative values raise IllegalArgumentException | Accepted: " + errors);

        number++;
        Random rng = new Random(198);
        List<String> badLists = new ArrayList<>();
        int found = 0;
        for (int round = 0; round < 3000; round++) {
            int[] nums = new int[rng.nextInt(12)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(5);
            }
            List<List<Integer>> got = partitionInThree(nums);
            if (got != null) {
                found++;
            }
            if (!valid(nums, got) || (got != null) != canPartitionByBruteForce(nums)) {
                badLists.add(Arrays.toString(nums));
            }
        }
        check(number, badLists.isEmpty() && found > 100, "3000 seeded random lists with zeros (" + found
                + " partitionable): possible/impossible matches brute force over all cut pairs and each answer is "
                + "three non-empty contiguous equal-sum parts | Bad: " + badLists.subList(0, Math.min(2, badLists.size())));

        number++;
        int[] big = new int[300_000];
        for (int i = 0; i < big.length; i += 2) {
            big[i] = 1;
            big[i + 1] = 2;
        }
        List<List<Integer>> bigResult = partitionInThree(big);
        check(number, bigResult != null && bigResult.get(0).size() == 100_000 && bigResult.get(1).size() == 100_000
                && bigResult.get(2).size() == 100_000, "300000 numbers in one pass");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
