/*
 * This problem was asked by Spotify.
 *
 * There are N couples sitting in a row of length 2 * N. They are currently
 * ordered randomly, but would like to rearrange themselves so that each
 * couple's partners can sit side by side.
 *
 * What is the minimum number of swaps necessary for this to happen?
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class CouplesMinSwaps {

    private CouplesMinSwaps() {
    }

    /**
     * Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
     *
     * <p>People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is {@code person ^ 1}.
     * Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
     * into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
     * waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
     * fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
     * cycles.
     *
     * <p>Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
     * (IllegalArgumentException otherwise). The input is not modified.
     *
     * <p>Time Complexity: O(N)
     * <p>Space Complexity: O(N)
     */
    public static int minSwapsForCouples(int[] row) {
        int n = row.length;
        if (n % 2 != 0 || !isPermutation(row)) {
            throw new IllegalArgumentException("row must be a permutation of 0..2N-1");
        }

        int[] seats = row.clone();
        int[] where = new int[n];
        for (int seat = 0; seat < n; seat++) {
            where[seats[seat]] = seat;
        }
        int swaps = 0;
        for (int i = 0; i < n; i += 2) {
            int partner = seats[i] ^ 1;
            if (seats[i + 1] != partner) {
                int j = where[partner];
                int displaced = seats[i + 1];
                seats[i + 1] = partner;
                seats[j] = displaced;
                where[partner] = i + 1;
                where[displaced] = j;
                swaps++;
            }
        }
        return swaps;
    }

    private static boolean isPermutation(int[] row) {
        boolean[] seen = new boolean[row.length];
        for (int person : row) {
            if (person < 0 || person >= row.length || seen[person]) {
                return false;
            }
            seen[person] = true;
        }
        return true;
    }

    /**
     * Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
     * Returns -1 if no arrangement is solved (cannot happen for a valid row).
     */
    public static int minSwapsBruteForce(int[] row) {
        int[] start = row.clone();
        Set<String> seen = new HashSet<>();
        seen.add(Arrays.toString(start));
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        ArrayDeque<Integer> depths = new ArrayDeque<>();
        queue.add(start);
        depths.add(0);
        while (!queue.isEmpty()) {
            int[] state = queue.poll();
            int steps = depths.poll();
            if (solved(state)) {
                return steps;
            }
            for (int i = 0; i < state.length; i++) {
                for (int j = i + 1; j < state.length; j++) {
                    int[] swapped = state.clone();
                    swapped[i] = state[j];
                    swapped[j] = state[i];
                    if (seen.add(Arrays.toString(swapped))) {
                        queue.add(swapped);
                        depths.add(steps + 1);
                    }
                }
            }
        }
        return -1;
    }

    private static boolean solved(int[] state) {
        for (int i = 0; i < state.length; i += 2) {
            if ((state[i] ^ 1) != state[i + 1]) {
                return false;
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

    private static void permutations(int[] items, int k, List<int[]> out) {
        if (k == items.length) {
            out.add(items.clone());
            return;
        }
        for (int i = k; i < items.length; i++) {
            int tmp = items[k];
            items[k] = items[i];
            items[i] = tmp;
            permutations(items, k + 1, out);
            tmp = items[k];
            items[k] = items[i];
            items[i] = tmp;
        }
    }

    public static void main(String[] args) {
        int[][] rows = {
                {0, 2, 1, 3},
                {3, 2, 0, 1},                 // both couples already adjacent
                {},
                {1, 0},
                {0, 2, 4, 6, 7, 1, 3, 5},     // a single cycle through all four couples: 4 - 1 swaps
                {5, 4, 2, 6, 3, 1, 0, 7},
                {0, 4, 2, 6, 1, 5, 3, 7},
                {1, 3, 0, 2},
        };
        int[] expected = {1, 0, 0, 0, 3, 2, 2, 1};

        int testNumber = 0;
        for (int i = 0; i < rows.length; i++) {
            testNumber++;
            int[] snapshot = rows[i].clone();
            int result = minSwapsForCouples(rows[i]);
            check(testNumber, result == expected[i] && Arrays.equals(rows[i], snapshot), "row=" + Arrays.toString(rows[i])
                    + " | Expected: " + expected[i] + ", Got: " + result);
        }

        testNumber++;
        int bad = 0;
        String firstBad = "[]";
        for (int people : new int[]{2, 4, 6}) {
            int[] base = new int[people];
            for (int i = 0; i < people; i++) {
                base[i] = i;
            }
            List<int[]> all = new ArrayList<>();
            permutations(base, 0, all);
            for (int[] arrangement : all) {
                if (minSwapsForCouples(arrangement) != minSwapsBruteForce(arrangement)) {
                    if (bad == 0) {
                        firstBad = Arrays.toString(arrangement);
                    }
                    bad++;
                }
            }
        }
        check(testNumber, bad == 0, "every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: " + firstBad);

        testNumber++;
        Random rng = new Random(58);
        bad = 0;
        firstBad = "[]";
        for (int round = 0; round < 60; round++) {
            List<Integer> shuffled = new ArrayList<>();
            for (int i = 0; i < 8; i++) {
                shuffled.add(i);
            }
            Collections.shuffle(shuffled, rng);
            int[] arrangement = shuffled.stream().mapToInt(Integer::intValue).toArray();
            if (minSwapsForCouples(arrangement) != minSwapsBruteForce(arrangement)) {
                if (bad == 0) {
                    firstBad = Arrays.toString(arrangement);
                }
                bad++;
            }
        }
        check(testNumber, bad == 0, "60 random arrangements of 4 couples match the breadth-first minimum | Bad: " + firstBad);

        int[][] badRows = {{0, 1, 2}, {0, 0, 1, 1}};
        for (int[] badRow : badRows) {
            testNumber++;
            try {
                minSwapsForCouples(badRow);
                check(testNumber, false, Arrays.toString(badRow) + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException e) {
                check(testNumber, true, Arrays.toString(badRow) + " raises IllegalArgumentException");
            }
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
