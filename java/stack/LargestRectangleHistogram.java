/*
 * This problem was asked by Square.
 *
 * You are given a histogram consisting of rectangles of different heights.
 * These heights are represented in an input list, such that [1, 3, 2, 5]
 * corresponds to the following diagram:
 *
 *       x
 *       x
 *   x   x
 *   x x x
 * x x x x
 *
 * Determine the area of the largest rectangle that can be formed only from
 * the bars of the histogram. For the diagram above, for example, this would
 * be six, representing the 2 x 3 area at the bottom right
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class LargestRectangleHistogram {

    private LargestRectangleHistogram() {
    }

    /**
     * Monotonic stack. A rectangle's height is limited by its shortest bar, so for each bar consider the widest
     * rectangle in which that bar is the shortest: it stretches left and right until it meets a lower bar. Keep a
     * stack of (start position, height) with heights increasing. When a bar lower than the top arrives, the top's
     * rectangle cannot extend any further right: pop it, compute height x (current position - its start), and
     * let the new bar inherit the popped start (the new bar can extend left as far as the popped bar did). A
     * sentinel height of 0 at the end flushes the stack. Each bar is pushed and popped once.
     *
     * <p>Heights must be non-negative numbers ({@link IllegalArgumentException} for a negative height or NaN).
     * An empty histogram has area 0. Heights are doubles (the Python version accepts ints and floats); integer
     * heights and areas are exact up to 2^53. The input array is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static double largestRectangle(double[] heights) {
        for (double h : heights) {
            if (h < 0 || Double.isNaN(h)) {
                throw new IllegalArgumentException("heights must not be negative");
            }
        }
        int n = heights.length;
        double best = 0;
        int[] starts = new int[n + 1];                  // leftmost index the bar extends to, heights increasing
        double[] stackHeights = new double[n + 1];
        int size = 0;
        for (int position = 0; position <= n; position++) {
            double height = position < n ? heights[position] : 0;   // the sentinel 0 flushes the stack
            int start = position;
            while (size > 0 && stackHeights[size - 1] >= height) {
                size--;
                start = starts[size];
                best = Math.max(best, stackHeights[size] * (position - start));
            }
            starts[size] = start;
            stackHeights[size] = height;
            size++;
        }
        return best;
    }

    /** Independent oracle: every choice of left and right bar, with the height of the lowest bar in between. */
    public static double largestRectangleByBruteForce(double[] heights) {
        double best = 0;
        for (int left = 0; left < heights.length; left++) {
            double lowest = heights[left];
            for (int right = left; right < heights.length; right++) {
                lowest = Math.min(lowest, heights[right]);
                best = Math.max(best, lowest * (right - left + 1));
            }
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

    private static double[] doubles(int... values) {
        double[] result = new double[values.length];
        for (int i = 0; i < values.length; i++) {
            result[i] = values[i];
        }
        return result;
    }

    public static void main(String[] args) {
        double result = largestRectangle(doubles(1, 3, 2, 5));
        check(1, result == 6, "prompt example: the 2 x 3 block at the bottom right | Expected: 6, Got: " + result);

        double[][] inputs = {
            {}, doubles(0), doubles(5), doubles(2, 2, 2), doubles(1, 2, 3, 4, 5), doubles(5, 4, 3, 2, 1),
            doubles(2, 1, 5, 6, 2, 3), doubles(6, 2, 5, 4, 5, 1, 6), doubles(0, 0, 0), doubles(3, 0, 3),
            {2.5, 2.5}, doubles(1, 1, 1, 1, 10),
        };
        double[] expecteds = {0, 0, 5, 6, 9, 9, 10, 12, 0, 3, 5.0, 10};
        int number = 1;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            double got = largestRectangle(inputs[i]);
            check(number, got == expecteds[i] && expecteds[i] == largestRectangleByBruteForce(inputs[i]),
                    "heights=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + got);
        }

        number++;
        try {
            largestRectangle(doubles(1, -2));
            check(number, false, "negative height | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "negative heights throw IllegalArgumentException");
        }

        number++;
        java.util.Random rng = new java.util.Random(158);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 2000; round++) {
            double[] heights = new double[rng.nextInt(15)];
            for (int i = 0; i < heights.length; i++) {
                heights[i] = rng.nextInt(10);
            }
            if (largestRectangle(heights) != largestRectangleByBruteForce(heights)) {
                bad.add(Arrays.toString(heights));
            }
        }
        check(number, bad.isEmpty(), "2000 seeded random histograms match the O(n^2) brute force | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        number++;
        int n = 200_000;
        double[] staircase = new double[n];
        double[] wall = new double[n];
        for (int i = 0; i < n; i++) {
            staircase[i] = i + 1;
            wall[i] = 7;
        }
        check(number, largestRectangle(staircase) == (double) (n / 2) * (n / 2 + 1) && largestRectangle(wall) == 7.0 * n,
                n + " bars in linear time (a staircase and a flat wall)");

        number++;
        double[] original = {1, 3, 2, 5};
        largestRectangle(original);
        check(number, Arrays.equals(original, new double[]{1, 3, 2, 5}), "the input array is not modified");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
