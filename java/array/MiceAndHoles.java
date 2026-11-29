/*
 * This problem was asked by Amazon.
 *
 * Consider the following scenario: there are N mice and N holes placed at
 * integer points along a line. Given this, find a method that maps mice to
 * holes such that the largest number of steps any mouse takes is minimized.
 *
 * Each move consists of moving one mouse one unit to the left or right, and
 * only one mouse can fit inside each hole.
 *
 * For example, suppose the mice are positioned at [1, 4, 9, 15], and the
 * holes are located at [10, -5, 0, 16]. In this case, the best pairing would
 * require us to send the mouse at 1 to the hole at -5, so our function should
 * return 6
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class MiceAndHoles {

    private MiceAndHoles() {
    }

    /**
     * Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
     * Crossing pairs never help: if mouse a &lt; b were sent to holes y &gt; x (crossed), swapping to a-&gt;x and
     * b-&gt;y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
     * crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
     *
     * <p>The arrays must have equal lengths ({@link IllegalArgumentException} otherwise). With no mice the answer
     * is 0. The inputs are not modified. Distances are returned as {@code long} so extreme int positions cannot
     * overflow.
     *
     * <p>Time Complexity: O(N log N)
     * <p>Space Complexity: O(N) for the sorted copies
     */
    public static long minLargestMove(int[] mice, int[] holes) {
        int[][] sorted = sortedPairs(mice, holes);
        long largest = 0;
        for (int i = 0; i < mice.length; i++) {
            largest = Math.max(largest, Math.abs((long) sorted[0][i] - sorted[1][i]));
        }
        return largest;
    }

    private static int[][] sortedPairs(int[] mice, int[] holes) {
        if (mice.length != holes.length) {
            throw new IllegalArgumentException("there must be as many holes as mice");
        }
        int[] sortedMice = mice.clone();
        int[] sortedHoles = holes.clone();
        Arrays.sort(sortedMice);
        Arrays.sort(sortedHoles);
        return new int[][]{sortedMice, sortedHoles};
    }

    /**
     * The optimal pairing itself: an array of {@code {mouse position, hole position}} pairs, ordered left to
     * right.
     */
    public static int[][] assignHoles(int[] mice, int[] holes) {
        int[][] sorted = sortedPairs(mice, holes);
        int[][] pairs = new int[mice.length][];
        for (int i = 0; i < mice.length; i++) {
            pairs[i] = new int[]{sorted[0][i], sorted[1][i]};
        }
        return pairs;
    }

    /** Independent oracle: try every one-to-one assignment of mice to holes. */
    public static long minLargestMoveByPermutations(int[] mice, int[] holes) {
        if (mice.length != holes.length) {
            throw new IllegalArgumentException("there must be as many holes as mice");
        }
        if (mice.length == 0) {
            return 0;
        }
        return tryAssignments(mice, holes, new boolean[holes.length], 0, 0);
    }

    private static long tryAssignments(int[] mice, int[] holes, boolean[] taken, int mouse, long largestSoFar) {
        if (mouse == mice.length) {
            return largestSoFar;
        }
        long best = Long.MAX_VALUE;
        for (int h = 0; h < holes.length; h++) {
            if (taken[h]) {
                continue;
            }
            taken[h] = true;
            long distance = Math.abs((long) mice[mouse] - holes[h]);
            best = Math.min(best, tryAssignments(mice, holes, taken, mouse + 1, Math.max(largestSoFar, distance)));
            taken[h] = false;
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

    public static void main(String[] args) {
        long result = minLargestMove(new int[]{1, 4, 9, 15}, new int[]{10, -5, 0, 16});
        check(1, result == 6, "prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: " + result);

        int[][] pairs = assignHoles(new int[]{1, 4, 9, 15}, new int[]{10, -5, 0, 16});
        check(2, Arrays.deepEquals(pairs, new int[][]{{1, -5}, {4, 0}, {9, 10}, {15, 16}}),
                "the pairing is sorted against sorted | Got: " + Arrays.deepToString(pairs));

        int[][][] layouts = {
                {{}, {}},
                {{5}, {5}},
                {{5}, {-3}},
                {{1, 2}, {2, 1}},
                {{0, 10}, {4, 6}},
                {{-3, -1, 7}, {8, -2, 0}},
                {{3, 3, 3}, {1, 5, 3}},
        };
        long[] expected = {0, 0, 8, 0, 4, 1, 2};
        int testNumber = 2;
        for (int i = 0; i < layouts.length; i++) {
            testNumber++;
            int[] mice = layouts[i][0];
            int[] holes = layouts[i][1];
            long got = minLargestMove(mice, holes);
            long oracle = minLargestMoveByPermutations(mice, holes);
            check(testNumber, got == expected[i] && expected[i] == oracle,
                    "mice=" + Arrays.toString(mice) + ", holes=" + Arrays.toString(holes) + " | Expected: "
                            + expected[i] + ", Got: " + got + ", all assignments: " + oracle);
        }

        testNumber++;
        try {
            minLargestMove(new int[]{1, 2}, new int[]{1});
            check(testNumber, false, "different counts | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(testNumber, true, "different numbers of mice and holes raise IllegalArgumentException");
        }

        testNumber++;
        int[] mice = {9, 1, 15, 4};
        int[] holes = {10, -5, 0, 16};
        minLargestMove(mice, holes);
        check(testNumber, Arrays.equals(mice, new int[]{9, 1, 15, 4}) && Arrays.equals(holes, new int[]{10, -5, 0, 16}),
                "the inputs are not reordered");

        testNumber++;
        Random rng = new Random(135);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1500; round++) {
            int n = rng.nextInt(8);
            int[] randomMice = new int[n];
            int[] randomHoles = new int[n];
            for (int i = 0; i < n; i++) {
                randomMice[i] = rng.nextInt(41) - 20;
            }
            for (int i = 0; i < n; i++) {
                randomHoles[i] = rng.nextInt(41) - 20;
            }
            if (minLargestMove(randomMice, randomHoles) != minLargestMoveByPermutations(randomMice, randomHoles)) {
                bad.add(Arrays.toString(randomMice) + " / " + Arrays.toString(randomHoles));
            }
        }
        check(testNumber, bad.isEmpty(),
                "1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: "
                        + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
