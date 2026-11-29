/*
 * This problem was asked by Snapchat.
 *
 * Given an array of time intervals (start, end) for classroom lectures
 * (possibly overlapping), find the minimum number of rooms required.
 *
 * For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.
 */

import java.util.Arrays;

public final class MeetingRooms {

    private MeetingRooms() {
    }

    /**
     * Split starts and ends into two sorted arrays and sweep them together. Every start we encounter needs a
     * room; every end we encounter before the next start frees one up. The running count's peak is the answer.
     * Each interval is a {start, end} pair; the input is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static int minMeetingRooms(long[][] intervals) {
        if (intervals.length == 0) {
            return 0;
        }

        long[] starts = new long[intervals.length];
        long[] ends = new long[intervals.length];
        for (int i = 0; i < intervals.length; i++) {
            starts[i] = intervals[i][0];
            ends[i] = intervals[i][1];
        }
        Arrays.sort(starts);
        Arrays.sort(ends);

        int rooms = 0;
        int maxRooms = 0;
        int s = 0;
        int e = 0;

        while (s < starts.length) {
            if (starts[s] < ends[e]) {
                rooms++;
                maxRooms = Math.max(maxRooms, rooms);
                s++;
            } else {
                rooms--;
                e++;
            }
        }

        return maxRooms;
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
        long[][][] inputs = {
            {{30, 75}, {0, 50}, {60, 150}},
            {},
            {{0, 10}},
            {{0, 10}, {10, 20}},                 // back-to-back, not overlapping
            {{0, 10}, {5, 15}, {10, 20}},
            {{0, 30}, {5, 10}, {15, 20}},
            {{0, 5}, {0, 5}, {0, 5}},            // all identical, fully overlapping
        };
        int[] expecteds = {2, 0, 1, 1, 2, 2, 3};
        for (int i = 0; i < inputs.length; i++) {
            int result = minMeetingRooms(inputs[i]);
            check(i + 1, result == expecteds[i],
                    "Input: " + Arrays.deepToString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
