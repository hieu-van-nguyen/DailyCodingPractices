/*
 * This problem was asked by Walmart Labs.
 *
 * There are M people sitting in a row of N seats, where M < N. Your task is
 * to redistribute people such that there are no gaps between any of them,
 * while keeping overall movement to a minimum.
 *
 * For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
 * 1], where 0 represents an empty seat and 1 represents a person. In this
 * case, one solution would be to place the person on the right in the fourth
 * seat. We can consider the cost of a solution to be the sum of the absolute
 * distance each person must move, so that the cost here would be five.
 *
 * Given an input such as the one above, return the lowest possible cost of
 * moving people to remove all gaps.
 */

import java.util.Arrays;
import java.util.Random;

public final class CompactSeatsMinCost {

    private CompactSeatsMinCost() {
    }

    /**
     * Returns the lowest total distance people must move so that nobody has a gap between them.
     *
     * <p>The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
     * other never helps (swapping two people who cross can only shorten the total distance), so the i-th
     * person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
     * q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
     * classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
     * which keeps the block inside the row.
     *
     * <p>{@code seats} holds 0s and 1s (IllegalArgumentException otherwise). With nobody seated the cost is 0.
     * The cost is returned as a long.
     *
     * <p>Time Complexity: O(N)
     * <p>Space Complexity: O(M)
     */
    public static long minMoveCost(int[] seats) {
        int[] shifted = shiftedPositions(seats);
        if (shifted.length == 0) {
            return 0;
        }
        int median = shifted[shifted.length / 2];                    // the q_i are already sorted
        long cost = 0;
        for (int q : shifted) {
            cost += Math.abs((long) q - median);
        }
        return cost;
    }

    /**
     * One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
     */
    public static int[] compactedArrangement(int[] seats) {
        int[] shifted = shiftedPositions(seats);
        if (shifted.length == 0) {
            return seats.clone();
        }
        int start = shifted[shifted.length / 2];
        int[] arrangement = new int[seats.length];
        for (int index = 0; index < shifted.length; index++) {
            arrangement[start + index] = 1;
        }
        return arrangement;
    }

    /** The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row. */
    private static int[] shiftedPositions(int[] seats) {
        int people = 0;
        for (int seat : seats) {
            if (seat != 0 && seat != 1) {
                throw new IllegalArgumentException("seats must be 0 or 1");
            }
            people += seat;
        }
        int[] shifted = new int[people];
        int index = 0;
        for (int position = 0; position < seats.length; position++) {
            if (seats[position] == 1) {
                shifted[index] = position - index;
                index++;
            }
        }
        return shifted;
    }

    /**
     * Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
     * block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
     */
    public static long minMoveCostByAssignment(int[] seats) {
        int m = 0;
        for (int seat : seats) {
            m += seat;
        }
        int n = seats.length;
        if (m == 0) {
            return 0;
        }
        int[] people = new int[m];
        int index = 0;
        for (int i = 0; i < n; i++) {
            if (seats[i] == 1) {
                people[index++] = i;
            }
        }
        long best = Long.MAX_VALUE;
        for (int start = 0; start <= n - m; start++) {
            best = Math.min(best, cheapestAssignment(people, start, 0, new boolean[m]));
        }
        return best;
    }

    /** Cheapest way to send people[index..] to the still-unused slots of the block that starts at {@code start}. */
    private static long cheapestAssignment(int[] people, int start, int index, boolean[] used) {
        if (index == people.length) {
            return 0;
        }
        long best = Long.MAX_VALUE;
        for (int slot = 0; slot < people.length; slot++) {
            if (!used[slot]) {
                used[slot] = true;
                long rest = cheapestAssignment(people, start, index + 1, used);
                used[slot] = false;
                best = Math.min(best, Math.abs(people[index] - (start + slot)) + rest);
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

    private static int[] occupied(int[] row) {
        return java.util.stream.IntStream.range(0, row.length).filter(i -> row[i] == 1).toArray();
    }

    private static boolean gapFree(int[] spots) {
        return spots.length == 0 || spots[spots.length - 1] - spots[0] == spots.length - 1;
    }

    private static long totalMovement(int[] people, int[] spots) {
        long moved = 0;
        for (int i = 0; i < Math.min(people.length, spots.length); i++) {
            moved += Math.abs(people[i] - spots[i]);
        }
        return moved;
    }

    public static void main(String[] args) {
        int[] seats = {0, 1, 1, 0, 1, 0, 0, 0, 1};
        long result = minMoveCost(seats);
        check(1, result == 5, "prompt example | Expected: 5, Got: " + result);

        int[] arrangement = compactedArrangement(seats);
        int[] positions = occupied(arrangement);
        long moved = totalMovement(occupied(seats), positions);
        check(2, gapFree(positions) && positions.length == 4 && moved == 5,
                "the arrangement returned is gap-free, has everyone, and costs 5 | Got: " + Arrays.toString(arrangement));

        int[][] rows = {{}, {0, 0, 0}, {1, 0, 0}, {1, 1, 1, 0},                  // already together
                {0, 1, 1, 0}, {1, 0, 1}, {1, 0, 0, 1}, {1, 0, 0, 0, 0, 1}, {1, 0, 1, 0, 1, 0, 1}, {1, 0, 0, 1, 0, 0, 1}};
        long[] expectedCosts = {0, 0, 0, 0, 0, 1, 2, 4, 4, 4};
        int testNumber = 2;
        for (int i = 0; i < rows.length; i++) {
            testNumber++;
            long got = minMoveCost(rows[i]);
            long oracle = minMoveCostByAssignment(rows[i]);
            check(testNumber, got == expectedCosts[i] && expectedCosts[i] == oracle, "seats=" + Arrays.toString(rows[i])
                    + " | Expected: " + expectedCosts[i] + ", Got: " + got + ", exhaustive: " + oracle);
        }

        testNumber++;
        Random rng = new Random(124);
        int bad = 0;
        String firstBad = "[]";
        for (int round = 0; round < 800; round++) {
            int[] row = new int[rng.nextInt(10)];
            for (int i = 0; i < row.length; i++) {
                row[i] = rng.nextInt(2);
            }
            long cost = minMoveCost(row);
            int[] people = occupied(row);
            int[] spots = occupied(compactedArrangement(row));
            if (cost != minMoveCostByAssignment(row) || spots.length != people.length || !gapFree(spots)
                    || totalMovement(people, spots) != cost) {
                if (bad == 0) {
                    firstBad = Arrays.toString(row);
                }
                bad++;
            }
        }
        check(testNumber, bad == 0, "800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: "
                + (bad == 0 ? "[]" : firstBad));

        testNumber++;
        try {
            minMoveCost(new int[]{1, 2, 0});
            check(testNumber, false, "seat value 2 | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(testNumber, true, "values other than 0 and 1 raise IllegalArgumentException");
        }

        testNumber++;
        int[] big = new int[100_000];
        for (int i = 0; i < big.length; i += 2) {
            big[i] = 1;
        }
        long expectedBig = 0;                                              // the q_i are 0, 1, 2, ..., 49999 here
        for (int q = 0; q < 50_000; q++) {
            expectedBig += Math.abs(q - 25_000);
        }
        long bigCost = minMoveCost(big);
        check(testNumber, bigCost == expectedBig, "100000 seats are handled in linear time (cost " + bigCost + ")");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
