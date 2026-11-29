/*
 * This problem was asked by Uber.
 *
 * You have N stones in a row, and would like to create from them a pyramid.
 * This pyramid should be constructed such that the height of each stone
 * increases by one until reaching the tallest stone, after which the heights
 * decrease by one. In addition, the start and end stones of the pyramid
 * should each be one stone high.
 *
 * You can change the height of any stone by paying a cost of 1 unit to lower
 * its height by 1, as many times as necessary. Given this information,
 * determine the lowest cost method to produce this pyramid.
 *
 * For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
 * to pay 2 to create [0, 1, 2, 3, 2, 1].
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class StonePyramid {

    private StonePyramid() {
    }

    /**
     * Reading of the prompt that matches its example: the finished pyramid is a run of consecutive stones with
     * heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone outside the run is lowered
     * to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so the stone at distance j
     * from the peak needs height at least H - j. The pyramid of peak height H uses exactly H^2 units of height, so
     * the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
     *
     * <p>Two sweeps find it. {@code rise[i]} is the tallest ascending staircase 1, 2, ... that can end at stone i:
     * rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). {@code fall[i]} is the same from the
     * right. A pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
     * min(rise[i], fall[i]).
     *
     * <p>Stone heights must be non-negative ints (IllegalArgumentException otherwise; a null array is rejected
     * too). With no positive stone nothing needs paying: the answer is 0. The cost is returned as a long, so
     * sums of many tall stones cannot overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static long minPyramidCost(int[] stones) {
        if (stones == null) {
            throw new IllegalArgumentException("stones must not be null");
        }
        for (int s : stones) {
            if (s < 0) {
                throw new IllegalArgumentException("stone heights must be non-negative integers");
            }
        }
        int[][] sweeps = sweeps(stones);
        int peak = 0;
        long sum = 0;
        for (int i = 0; i < stones.length; i++) {
            peak = Math.max(peak, Math.min(sweeps[0][i], sweeps[1][i]));
            sum += stones[i];
        }
        return sum - (long) peak * peak;
    }

    /** {rise, fall} staircases described above. */
    private static int[][] sweeps(int[] stones) {
        int n = stones.length;
        int[] rise = new int[n];
        for (int i = 0; i < n; i++) {
            rise[i] = Math.min(stones[i], (i > 0 ? rise[i - 1] : 0) + 1);
        }
        int[] fall = new int[n];
        for (int i = n - 1; i >= 0; i--) {
            fall[i] = Math.min(stones[i], (i + 1 < n ? fall[i + 1] : 0) + 1);
        }
        return new int[][]{rise, fall};
    }

    /** The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1]. */
    public static int[] pyramidTarget(int[] stones) {
        int n = stones.length;
        int[][] sweeps = sweeps(stones);
        int best = 0;
        int peakIndex = -1;
        for (int i = 0; i < n; i++) {
            int height = Math.min(sweeps[0][i], sweeps[1][i]);
            if (height > best) {
                best = height;
                peakIndex = i;
            }
        }
        int[] target = new int[n];
        if (peakIndex >= 0) {
            for (int j = -(best - 1); j < best; j++) {
                target[peakIndex + j] = best - Math.abs(j);
            }
        }
        return target;
    }

    /**
     * Independent oracle for small inputs: enumerate EVERY way of lowering the stones, keep the results that
     * really are a pyramid (or all zeros), and take the cheapest.
     */
    public static long minPyramidCostBruteForce(int[] stones) {
        long total = 0;
        for (int s : stones) {
            total += s;
        }
        long[] best = {-1};
        enumerate(stones, new int[stones.length], 0, total, best);
        return best[0];
    }

    private static void enumerate(int[] stones, int[] heights, int index, long total, long[] best) {
        if (index == stones.length) {
            if (isPyramid(heights)) {
                long kept = 0;
                for (int h : heights) {
                    kept += h;
                }
                long cost = total - kept;
                best[0] = best[0] < 0 ? cost : Math.min(best[0], cost);
            }
            return;
        }
        for (int h = 0; h <= stones[index]; h++) {
            heights[index] = h;
            enumerate(stones, heights, index + 1, total, best);
        }
    }

    private static boolean isPyramid(int[] heights) {
        List<Integer> nonzero = new ArrayList<>();
        for (int i = 0; i < heights.length; i++) {
            if (heights[i] != 0) {
                nonzero.add(i);
            }
        }
        if (nonzero.isEmpty()) {
            return true;
        }
        int first = nonzero.get(0);
        if (nonzero.get(nonzero.size() - 1) - first + 1 != nonzero.size()) {
            return false;                                          // the non-zero stones must be contiguous
        }
        int peak = 0;
        for (int i : nonzero) {
            peak = Math.max(peak, heights[i]);
        }
        if (nonzero.size() != 2 * peak - 1) {
            return false;
        }
        for (int k = 0; k < nonzero.size(); k++) {
            if (heights[first + k] != peak - Math.abs(k - (peak - 1))) {
                return false;                                      // exactly 1, 2, .., peak, .., 2, 1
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

    public static void main(String[] args) {
        long prompt = minPyramidCost(new int[]{1, 1, 3, 3, 2, 1});
        check(1, prompt == 2, "prompt example | Expected: 2, Got: " + prompt);

        int[] shape = pyramidTarget(new int[]{1, 1, 3, 3, 2, 1});
        check(2, Arrays.equals(shape, new int[]{0, 1, 2, 3, 2, 1}),
                "the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: " + Arrays.toString(shape));

        int[][] stonesCases = {
            {},
            {0, 0, 0},
            {1},
            {5},                        // lower one stone to height 1
            {1, 2, 1},                  // already a pyramid
            {1, 2, 3, 2, 1},
            {3, 3, 3},                  // best is 1, 2, 1: 4 of the 9 units are kept
            {1, 1, 1, 1},               // H = 1: only a single stone of height 1 survives
            {4, 4, 4, 4, 4},            // best is 1,2,3,2,1 = 9 units of 20
            {1, 5, 1},                  // lower the 5 to 2: the pyramid 1, 2, 1
            {2, 2},                     // 1, 2 is not a pyramid (it must come back down): one stone of height 1
        };
        long[] expecteds = {0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3};
        int number = 2;
        for (int i = 0; i < stonesCases.length; i++) {
            number++;
            int[] stones = stonesCases[i];
            long result = minPyramidCost(stones);
            int maxStone = 0;
            for (int s : stones) {
                maxStone = Math.max(maxStone, s);
            }
            Long oracle = stones.length <= 5 && maxStone <= 5 ? Long.valueOf(minPyramidCostBruteForce(stones)) : null;
            boolean ok = result == expecteds[i] && (oracle == null || oracle == expecteds[i]);
            check(number, ok, "stones=" + Arrays.toString(stones) + " | Expected: " + expecteds[i] + ", Got: "
                    + result + ", brute force: " + oracle);
        }

        number++;
        // The Python cases 1.5 and "a" (non-integers) cannot be expressed with int[]; extremes and null stand in.
        int[][] invalid = {{-1, 2}, {Integer.MIN_VALUE}, null};
        List<String> errors = new ArrayList<>();
        for (int[] bad : invalid) {
            try {
                minPyramidCost(bad);
                errors.add(Arrays.toString(bad));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, errors.isEmpty(),
                "negative heights and a null array raise IllegalArgumentException | Accepted: " + errors);

        number++;
        java.util.Random rng = new java.util.Random(113);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 600; round++) {
            int[] stones = new int[rng.nextInt(7)];
            for (int i = 0; i < stones.length; i++) {
                stones[i] = rng.nextInt(5);
            }
            int[] target = pyramidTarget(stones);
            long cost = minPyramidCost(stones);
            long targetSum = 0;
            boolean legal = true;
            long stoneSum = 0;
            for (int i = 0; i < stones.length; i++) {
                targetSum += target[i];
                stoneSum += stones[i];
                legal &= target[i] <= stones[i];
            }
            if (cost != minPyramidCostBruteForce(stones) || stoneSum - targetSum != cost || !legal) {
                bad.add(Arrays.toString(stones));
            }
        }
        check(number, bad.isEmpty(), "600 seeded random rows match exhaustive search, and the target shape is a "
                + "legal lowering with that cost | Bad: " + bad.subList(0, Math.min(2, bad.size())));

        number++;
        int[] big = new int[200_001];
        Arrays.fill(big, 1_000_000);
        check(number, minPyramidCost(big) == 200_001L * 1_000_000L - 100_001L * 100_001L,
                "200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
