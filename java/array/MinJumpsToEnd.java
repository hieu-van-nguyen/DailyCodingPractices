/*
 * This problem was asked by Yelp.
 *
 * You are given an array of integers, where each element represents the
 * maximum number of steps that can be jumped going forward from that
 * element. Write a function to return the minimum number of jumps you must
 * take in order to get from the start to the end of the array.
 *
 * For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
 * as the optimal solution involves jumping from 6 to 5, and then from 5 to 9
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Random;

public final class MinJumpsToEnd {

    private MinJumpsToEnd() {
    }

    /**
     * Greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a contiguous
     * range. Scan once while tracking {@code currentEnd}, the last index reachable with the jumps used so far, and
     * {@code farthest}, the furthest index reachable with one more jump from anything seen. On arriving at
     * currentEnd (and not yet at the last index) one more jump is unavoidable, and the new range ends at
     * {@code farthest}. If the scan reaches an index beyond what any earlier index could reach, the end is
     * unreachable.
     *
     * <p>Returns {@code null} (the Python None) when the last index cannot be reached. Arrays of length 0 or 1
     * need 0 jumps.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static Integer minJumps(int[] nums) {
        int last = nums.length - 1;
        if (last <= 0) {
            return 0;
        }

        int jumps = 0;
        long currentEnd = 0;
        long farthest = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > farthest) {
                return null;
            }
            farthest = Math.max(farthest, (long) i + nums[i]);
            if (i == currentEnd && i < last) {
                jumps++;
                currentEnd = farthest;
                if (currentEnd >= last) {
                    return jumps;
                }
            }
        }
        return currentEnd >= last ? Integer.valueOf(jumps) : null;
    }

    /**
     * Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index. Returns
     * {@code null} when the last index is unreachable.
     */
    public static Integer minJumpsDp(int[] nums) {
        int n = nums.length;
        if (n <= 1) {
            return 0;
        }
        int unreachable = Integer.MAX_VALUE;
        int[] best = new int[n];
        Arrays.fill(best, unreachable);
        best[0] = 0;
        for (int i = 0; i < n; i++) {
            if (best[i] == unreachable) {
                continue;
            }
            long limit = Math.min((long) n, (long) i + nums[i] + 1);
            for (int j = i + 1; j < limit; j++) {
                best[j] = Math.min(best[j], best[i] + 1);
            }
        }
        return best[n - 1] == unreachable ? null : Integer.valueOf(best[n - 1]);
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
                {6, 2, 4, 0, 5, 1, 1, 4, 2, 9},
                {},
                {0},
                {5},
                {1, 1, 1, 1},
                {2, 3, 1, 1, 4},
                {0, 1},                // stuck at the start
                {1, 0, 1},             // blocked by a zero
                {3, 2, 1, 0, 4},
                {10, 0, 0, 0, 0},      // one big jump
                {1, 2, 3, 4, 5},
        };
        Integer[] expected = {2, 0, 0, 0, 3, 2, null, null, null, 1, 3};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            Integer result = minJumps(inputs[i]);
            check(testNumber, Objects.equals(result, expected[i]),
                    "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(64);
        List<String> bad = new ArrayList<>();
        boolean sawUnreachable = false;
        boolean sawReachable = false;
        for (int round = 0; round < 600; round++) {
            int[] nums = new int[rng.nextInt(13)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(5);
            }
            Integer result = minJumps(nums);
            if (result == null) {
                sawUnreachable = true;
            } else {
                sawReachable = true;
            }
            if (!Objects.equals(result, minJumpsDp(nums))) {
                bad.add(Arrays.toString(nums));
            }
        }
        boolean ok = bad.isEmpty() && sawUnreachable && sawReachable;
        check(testNumber, ok, "600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
