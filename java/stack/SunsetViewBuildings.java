/*
 * This problem was asked by Mailchimp.
 *
 * You are given an array representing the heights of neighboring buildings on
 * a city street, from east to west. The city assessor would like you to write
 * an algorithm that returns how many of these buildings have a view of the
 * setting sun, in order to properly value the street.
 *
 * For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
 * the top floors of the buildings with heights 8, 6, and 1 all have an
 * unobstructed view to the west.
 *
 * Can you do this using just one forward pass through the array?
 */

import java.util.Arrays;
import java.util.Random;

public final class SunsetViewBuildings {

    private SunsetViewBuildings() {
    }

    /**
     * The array runs east to west, so the sun sets beyond the END of the array and a building sees it only if it
     * is strictly taller than every building after it (a building of equal height blocks the view of its top
     * floor).
     *
     * <p>One forward pass with a monotonic stack of the buildings that still have a view so far. A new building
     * blocks every earlier building that is not taller than it, so pop those, then push the new one. The
     * buildings left on the stack at the end are exactly those nothing later blocks, so the answer is the
     * stack's size. The stack is strictly decreasing from bottom to top. (The stack is kept in an int array
     * with a size counter.)
     *
     * <p>Time Complexity: O(n); each building is pushed and popped at most once
     * <p>Space Complexity: O(n)
     */
    public static int countSunsetViews(int[] heights) {
        int[] stack = new int[heights.length];
        int size = 0;
        for (int height : heights) {
            while (size > 0 && stack[size - 1] <= height) {
                size--;
            }
            stack[size++] = height;
        }
        return size;
    }

    /** Independent oracle: for each building, look at everything to its west. */
    public static int countSunsetViewsByScanning(int[] heights) {
        int count = 0;
        for (int i = 0; i < heights.length; i++) {
            boolean sees = true;
            for (int j = i + 1; j < heights.length; j++) {
                if (heights[j] >= heights[i]) {
                    sees = false;
                    break;
                }
            }
            if (sees) {
                count++;
            }
        }
        return count;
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
        int[][] heightsCases = {
            {3, 7, 8, 3, 6, 1},
            {},
            {5},
            {1, 2, 3, 4},               // only the westernmost building sees the sun
            {4, 3, 2, 1},               // a staircase down towards the west: everyone sees it
            {5, 5, 5},                  // equal heights block each other
            {2, 2, 3},
            {3, 2, 2},
            {1, 3, 2, 4, 1},
            {9, 1, 9},
        };
        int[] expecteds = {3, 0, 1, 1, 4, 1, 1, 2, 2, 1};
        int number = 0;
        for (int i = 0; i < heightsCases.length; i++) {
            number++;
            int result = countSunsetViews(heightsCases[i]);
            check(number, result == expecteds[i], "heights=" + Arrays.toString(heightsCases[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(107);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int[] heights = new int[rng.nextInt(13)];
            for (int i = 0; i < heights.length; i++) {
                heights[i] = 1 + rng.nextInt(8);
            }
            if (countSunsetViews(heights) != countSunsetViewsByScanning(heights)) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random streets match the look-at-everything-west oracle | Bad: " + bad);

        number++;
        int n = 200_000;
        int[] falling = new int[n];
        int[] rising = new int[n];
        for (int i = 0; i < n; i++) {
            falling[i] = n - i;
            rising[i] = i;
        }
        check(number, countSunsetViews(falling) == n && countSunsetViews(rising) == 1,
                n + " buildings, strictly falling and strictly rising");

        // Extra Java-only check beyond the Python tests.
        number++;
        check(number, countSunsetViews(new int[]{Integer.MIN_VALUE, Integer.MAX_VALUE, Integer.MIN_VALUE}) == 2,
                "extreme heights (Integer.MIN_VALUE / MAX_VALUE) compare correctly");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
