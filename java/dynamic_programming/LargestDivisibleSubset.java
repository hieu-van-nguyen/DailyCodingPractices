/*
 * This problem was asked by Google.
 *
 * Given a set of distinct positive integers, find the largest subset such
 * that every pair of elements in the subset (i, j) satisfies either
 * i % j = 0 or j % i = 0.
 *
 * For example, given the set [3, 5, 10, 20, 21], you should return
 * [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class LargestDivisibleSubset {

    private LargestDivisibleSubset() {
    }

    /**
     * Sort ascending. If a &lt; b &lt; c with a | b and b | c then a | c, so divisibility is transitive along a
     * sorted chain, and it is enough to check each new element only against the last one chosen. That makes
     * this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
     * j &lt; i with sorted[i] % sorted[j] == 0, with {@code parent} links to rebuild the subset.
     *
     * <p>Returns the subset in ascending order; if several subsets are tied for largest, one of them is
     * returned. An empty input gives an empty list. Elements must be distinct positive integers
     * ({@link IllegalArgumentException} if any element is not positive). The input array is not modified.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n)
     */
    public static List<Integer> largestDivisibleSubset(int[] nums) {
        for (int x : nums) {
            if (x <= 0) {
                throw new IllegalArgumentException("all elements must be positive integers");
            }
        }

        int[] ordered = nums.clone();
        Arrays.sort(ordered);
        int n = ordered.length;
        if (n == 0) {
            return new ArrayList<>();
        }

        int[] size = new int[n];
        int[] parent = new int[n];
        Arrays.fill(size, 1);
        Arrays.fill(parent, -1);
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < i; j++) {
                if (ordered[i] % ordered[j] == 0 && size[j] + 1 > size[i]) {
                    size[i] = size[j] + 1;
                    parent[i] = j;
                }
            }
        }

        int end = 0;
        for (int i = 1; i < n; i++) {
            if (size[i] > size[end]) {
                end = i;
            }
        }
        List<Integer> subset = new ArrayList<>();
        while (end != -1) {
            subset.add(ordered[end]);
            end = parent[end];
        }
        Collections.reverse(subset);
        return subset;
    }

    /** Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another. */
    public static int largestDivisibleSubsetSizeBruteForce(int[] nums) {
        int n = nums.length;
        int best = 0;
        for (int mask = 0; mask < (1 << n); mask++) {
            List<Integer> chosen = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                if ((mask >> i & 1) == 1) {
                    chosen.add(nums[i]);
                }
            }
            if (pairwiseDivisible(chosen)) {
                best = Math.max(best, chosen.size());
            }
        }
        return best;
    }

    private static boolean pairwiseDivisible(List<Integer> values) {
        for (int i = 0; i < values.size(); i++) {
            for (int j = i + 1; j < values.size(); j++) {
                int a = values.get(i);
                int b = values.get(j);
                if (a % b != 0 && b % a != 0) {
                    return false;
                }
            }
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

    private static boolean valid(List<Integer> subset, int[] nums) {
        Set<Integer> source = new HashSet<>();
        for (int x : nums) {
            source.add(x);
        }
        return source.containsAll(subset) && new HashSet<>(subset).size() == subset.size() && pairwiseDivisible(subset);
    }

    public static void main(String[] args) {
        List<Integer> result = largestDivisibleSubset(new int[]{3, 5, 10, 20, 21});
        check(1, result.equals(List.of(5, 10, 20)), "prompt example | Expected: [5, 10, 20], Got: " + result);

        result = largestDivisibleSubset(new int[]{1, 3, 6, 24});
        check(2, result.equals(List.of(1, 3, 6, 24)), "prompt example, every element | Expected: [1, 3, 6, 24], Got: " + result);

        check(3, largestDivisibleSubset(new int[]{}).isEmpty(), "empty input");
        check(4, largestDivisibleSubset(new int[]{7}).equals(List.of(7)), "single element");

        result = largestDivisibleSubset(new int[]{24, 6, 1, 3});
        check(5, result.equals(List.of(1, 3, 6, 24)), "unsorted input | Got: " + result);

        result = largestDivisibleSubset(new int[]{4, 6, 9, 14});
        check(6, result.size() == 1 && List.of(4, 6, 9, 14).contains(result.get(0)),
                "no pair divides: any single element | Got: " + result);

        result = largestDivisibleSubset(new int[]{2, 3, 4, 8, 9, 27});
        check(7, (result.equals(List.of(2, 4, 8)) || result.equals(List.of(3, 9, 27))) && result.size() == 3,
                "two tied chains: one of them | Got: " + result);

        try {
            largestDivisibleSubset(new int[]{0, 2});
            check(8, false, "zero | Expected: IllegalArgumentException, Got: no exception");
        } catch (IllegalArgumentException e) {
            check(8, true, "non-positive element raises IllegalArgumentException");
        }

        Random rng = new Random(24);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            List<Integer> pool = new ArrayList<>();
            for (int v = 1; v <= 30; v++) {
                pool.add(v);
            }
            Collections.shuffle(pool, rng);
            int[] nums = new int[rng.nextInt(10)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = pool.get(i);
            }
            List<Integer> subset = largestDivisibleSubset(nums);
            if (!valid(subset, nums) || subset.size() != largestDivisibleSubsetSizeBruteForce(nums)) {
                bad.add(Arrays.toString(nums) + " -> " + subset);
            }
        }
        check(9, bad.isEmpty(), "300 seeded random sets: valid subset of the maximum size | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        int[] unchanged = {24, 6, 1, 3};
        largestDivisibleSubset(unchanged);
        check(10, Arrays.equals(unchanged, new int[]{24, 6, 1, 3}), "the input array is not modified");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
