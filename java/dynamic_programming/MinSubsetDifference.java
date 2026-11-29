/*
 * This problem was asked by Microsoft.
 *
 * Given an array of positive integers, divide the array into two subsets
 * such that the difference between the sum of the subsets is as small as
 * possible.
 *
 * For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
 * {5, 15, 20}, which has a difference of 5, which is the smallest possible
 * difference.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class MinSubsetDifference {

    private MinSubsetDifference() {
    }

    /** The two subsets (each in the original order) and the difference of their sums. */
    public record Split(List<Integer> smaller, List<Integer> larger, long difference) {
    }

    /**
     * Subset-sum DP. If one subset has sum s, the other has total - s, and
     * the difference is total - 2s; so find the reachable s &lt;= total / 2
     * that is largest. {@code how.get(s)} stores the index of the item whose
     * processing first made sum s reachable; the previous sum s - nums[i]
     * was reachable <em>before</em> item i, so walking back through {@code how}
     * uses each item at most once and recovers an actual subset.
     *
     * <p>Returns (smaller subset, larger subset, difference), each subset
     * listed in the original order. The split is one optimal answer; when
     * several exist, which one is returned is not specified. Elements must
     * be positive integers, otherwise {@link IllegalArgumentException}. Sums are held in longs.
     *
     * <p>Time Complexity: O(n * total)
     * <p>Space Complexity: O(total)
     */
    public static Split minSubsetDifference(int[] nums) {
        for (int x : nums) {
            if (x <= 0) {
                throw new IllegalArgumentException("all elements must be positive integers");
            }
        }

        long total = 0;
        for (int x : nums) {
            total += x;
        }
        long half = total / 2;
        Map<Long, Integer> how = new HashMap<>();
        how.put(0L, -1);
        for (int i = 0; i < nums.length; i++) {
            List<Long> snapshot = new ArrayList<>(how.keySet());   // sums reachable before item i
            for (long s : snapshot) {
                long newSum = s + nums[i];
                if (newSum <= half && !how.containsKey(newSum)) {
                    how.put(newSum, i);
                }
            }
        }

        long best = 0;
        for (long s : how.keySet()) {
            best = Math.max(best, s);
        }
        boolean[] chosen = new boolean[nums.length];
        long s = best;
        while (s > 0) {
            int i = how.get(s);
            chosen[i] = true;
            s -= nums[i];
        }

        List<Integer> smaller = new ArrayList<>();
        List<Integer> larger = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            (chosen[i] ? smaller : larger).add(nums[i]);
        }
        return new Split(smaller, larger, total - 2 * best);
    }

    /** Independent oracle: try every subset. */
    public static long minSubsetDifferenceBruteForce(int[] nums) {
        long total = 0;
        for (int x : nums) {
            total += x;
        }
        long best = Long.MAX_VALUE;
        for (int mask = 0; mask < (1 << nums.length); mask++) {
            long sum = 0;
            for (int k = 0; k < nums.length; k++) {
                if ((mask >> k & 1) == 1) {
                    sum += nums[k];
                }
            }
            best = Math.min(best, Math.abs(total - 2 * sum));
        }
        return best;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static long sum(List<Integer> list) {
        long total = 0;
        for (int x : list) {
            total += x;
        }
        return total;
    }

    private static boolean isPartition(int[] nums, List<Integer> a, List<Integer> b) {
        List<Integer> all = new ArrayList<>(a);
        all.addAll(b);
        int[] merged = all.stream().mapToInt(Integer::intValue).sorted().toArray();
        int[] expected = nums.clone();
        Arrays.sort(expected);
        return Arrays.equals(merged, expected);
    }

    private static String show(Split r) {
        return r.smaller() + ", " + r.larger() + ", " + r.difference();
    }

    public static void main(String[] args) {
        int[] nums = {5, 10, 15, 20, 25};
        Split r = minSubsetDifference(nums);
        long sa = sum(r.smaller());
        long sb = sum(r.larger());
        boolean ok = r.difference() == 5 && isPartition(nums, r.smaller(), r.larger())
                && Math.min(sa, sb) == 35 && Math.max(sa, sb) == 40 && sb - sa == r.difference();
        check(1, ok, "prompt example: sums 35 and 40, difference 5 | Got: " + show(r));

        r = minSubsetDifference(new int[]{});
        check(2, r.smaller().isEmpty() && r.larger().isEmpty() && r.difference() == 0, "empty array | Got: " + show(r));

        r = minSubsetDifference(new int[]{7});
        check(3, r.smaller().isEmpty() && r.larger().equals(List.of(7)) && r.difference() == 7, "single element | Got: " + show(r));

        r = minSubsetDifference(new int[]{4, 4});
        check(4, r.difference() == 0 && r.smaller().equals(List.of(4)) && r.larger().equals(List.of(4)),
                "perfect split | Got: " + show(r));

        nums = new int[]{1, 2, 3, 9};
        r = minSubsetDifference(nums);
        ok = r.difference() == 3 && isPartition(nums, r.smaller(), r.larger()) && r.larger().equals(List.of(9));
        check(5, ok, "one huge element dominates | Got: " + show(r));

        nums = new int[]{3, 1, 4, 2, 2};
        r = minSubsetDifference(nums);
        ok = r.difference() == 0 && isPartition(nums, r.smaller(), r.larger()) && sum(r.smaller()) == 6 && sum(r.larger()) == 6;
        check(6, ok, "duplicates, perfect split to 6 and 6 | Got: " + show(r));

        int[][] invalid = {{1, -2}, {0, 3}};
        for (int i = 0; i < invalid.length; i++) {
            boolean raised = false;
            try {
                minSubsetDifference(invalid[i]);
            } catch (IllegalArgumentException e) {
                raised = true;
            }
            check(7 + i, raised, "non-positive element " + Arrays.toString(invalid[i]) + " raises IllegalArgumentException");
        }

        Random rng = new Random(6);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[] arr = new int[rng.nextInt(10)];
            for (int i = 0; i < arr.length; i++) {
                arr[i] = 1 + rng.nextInt(12);
            }
            Split s = minSubsetDifference(arr);
            if (s.difference() != minSubsetDifferenceBruteForce(arr) || !isPartition(arr, s.smaller(), s.larger())
                    || sum(s.larger()) - sum(s.smaller()) != s.difference() || s.difference() < 0) {
                bad.add(Arrays.toString(arr));
            }
        }
        check(9, bad.isEmpty(), "300 seeded random arrays: optimal difference, valid partition | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
