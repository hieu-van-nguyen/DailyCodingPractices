/*
 * This problem was asked by Google.
 *
 * You are in an infinite 2D grid where you can move in any of the 8
 * directions:
 *
 * (x,y) to
 *    (x+1, y),
 *    (x - 1, y),
 *    (x, y+1),
 *    (x, y-1),
 *    (x-1, y-1),
 *    (x+1,y+1),
 *    (x-1,y+1),
 *    (x+1,y-1)
 *
 * You are given a sequence of points and the order in which you need to
 * cover the points. Give the minimum number of steps in which you can
 * achieve it. You start from the first point.
 *
 * Example:
 *
 * Input: [(0, 0), (1, 1), (1, 2)]
 * Output: 2
 *
 * It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
 * move from (1, 1) to (1, 2).
 */

import java.util.Arrays;

public final class MinStepsInfiniteGrid {

    private MinStepsInfiniteGrid() {
    }

    /**
     * With diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
     * max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
     * then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
     * obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
     * no steps. Each point is an {x, y} pair (otherwise {@link IllegalArgumentException}); coordinate
     * differences are computed in long, and the total uses {@link Math#addExact} so it cannot silently overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long minSteps(int[][] points) {
        long total = 0;
        for (int[] point : points) {
            if (point == null || point.length != 2) {
                throw new IllegalArgumentException("each point must be an {x, y} pair");
            }
        }
        for (int i = 1; i < points.length; i++) {
            long dx = Math.abs((long) points[i][0] - points[i - 1][0]);
            long dy = Math.abs((long) points[i][1] - points[i - 1][1]);
            total = Math.addExact(total, Math.max(dx, dy));
        }
        return total;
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
        int[][][] inputs = {
            {{0, 0}, {1, 1}, {1, 2}},
            {},
            {{3, 4}},
            {{0, 0}, {0, 0}},                       // repeated point costs nothing
            {{0, 0}, {3, 3}},                       // pure diagonal
            {{0, 0}, {5, 2}},                       // diagonal then straight
            {{0, 0}, {-4, 7}},                      // negative coordinates
            {{0, 0}, {2, 1}, {-1, -3}, {0, 0}},     // revisiting the start
        };
        long[] expecteds = {2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3};

        for (int i = 0; i < inputs.length; i++) {
            long result = minSteps(inputs[i]);
            check(i + 1, result == expecteds[i], "points=" + Arrays.deepToString(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
