/*
 * This problem was asked by Amazon.
 *
 * You are given a list of data entries that represent entries and exits of
 * groups of people into a building. An entry looks like this:
 *
 * {"timestamp": 1526579928, count: 3, "type": "enter"}
 *
 * This means 3 people entered the building. An exit looks like this:
 *
 * {"timestamp": 1526580382, count: 2, "type": "exit"}
 *
 * This means that 2 people exited the building. timestamp is in Unix time.
 *
 * Find the busiest period in the building, that is, the time with the most
 * people in the building. Return it as a pair of (start, end) timestamps.
 * You can assume the building always starts off and ends up empty, i.e.
 * with 0 people inside.
 *
 * (The prompt's example writes `count` without quotes; the key is "count"
 * in the data used here. In Java each entry is an Entry record with the
 * fields timestamp, count and type.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.TreeMap;

public final class BusiestPeriod {

    private BusiestPeriod() {
    }

    /** One data entry: {@code type} is "enter" or "exit" (anything other than "enter" counts as an exit). */
    public record Entry(long timestamp, long count, String type) {
    }

    /**
     * Sweep line. Events are grouped by timestamp and sorted; after applying <em>every</em> event at one timestamp
     * the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is a
     * candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
     * counts, so a momentary enters-first peak that never really existed is not reported.
     *
     * <p>Returns {start, end} of the first period (earliest) that holds the maximum occupancy, or null for no
     * entries. The input need not be sorted and is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long[] busiestPeriod(List<Entry> entries) {
        if (entries.isEmpty()) {
            return null;
        }

        TreeMap<Long, Long> netChange = new TreeMap<>();
        for (Entry entry : entries) {
            long delta = entry.type().equals("enter") ? entry.count() : -entry.count();
            netChange.merge(entry.timestamp(), delta, Math::addExact);
        }

        List<Long> timestamps = new ArrayList<>(netChange.keySet());
        long occupancy = 0;
        long bestCount = -1;
        long[] bestPeriod = null;
        for (int i = 0; i < timestamps.size() - 1; i++) {
            long timestamp = timestamps.get(i);
            occupancy += netChange.get(timestamp);
            if (occupancy > bestCount) {
                bestCount = occupancy;
                bestPeriod = new long[]{timestamp, timestamps.get(i + 1)};
            }
        }
        return bestPeriod;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Entry enter(long ts, long count) {
        return new Entry(ts, count, "enter");
    }

    private static Entry leave(long ts, long count) {
        return new Entry(ts, count, "exit");
    }

    public static void main(String[] args) {
        // occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
        List<Entry> entries = List.of(enter(1, 3), enter(3, 2), leave(5, 1), leave(8, 4));
        long[] result = busiestPeriod(entries);
        check(1, Arrays.equals(result, new long[]{3, 5}),
                "single peak | Expected: (3, 5), Got: " + Arrays.toString(result));

        List<Entry> shuffled = new ArrayList<>(List.of(leave(8, 4), enter(3, 2), enter(1, 3), leave(5, 1)));
        List<Entry> snapshot = new ArrayList<>(shuffled);
        result = busiestPeriod(shuffled);
        check(2, Arrays.equals(result, new long[]{3, 5}) && shuffled.equals(snapshot),
                "unsorted input, input unchanged | Got: " + Arrays.toString(result));

        // Two equal peaks -> the earliest is returned.
        entries = List.of(enter(1, 2), leave(3, 2), enter(5, 2), leave(7, 2));
        result = busiestPeriod(entries);
        check(3, Arrays.equals(result, new long[]{1, 3}),
                "tie goes to the earliest period | Expected: (1, 3), Got: " + Arrays.toString(result));

        // At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
        // would see a phantom peak of 5.
        entries = List.of(enter(1, 2), enter(4, 3), leave(4, 2), leave(9, 3));
        result = busiestPeriod(entries);
        check(4, Arrays.equals(result, new long[]{4, 9}),
                "simultaneous enter/exit uses the net change | Expected: (4, 9), Got: " + Arrays.toString(result));

        check(5, busiestPeriod(List.of()) == null, "no entries | Expected: null");

        result = busiestPeriod(List.of(enter(10, 4), leave(20, 4)));
        check(6, Arrays.equals(result, new long[]{10, 20}),
                "a single visit | Expected: (10, 20), Got: " + Arrays.toString(result));

        // Realistic Unix timestamps.
        entries = List.of(enter(1526579928L, 3), enter(1526580000L, 1), leave(1526580382L, 2), leave(1526580500L, 2));
        result = busiestPeriod(entries);
        check(7, Arrays.equals(result, new long[]{1526580000L, 1526580382L}),
                "Unix timestamps | Got: " + Arrays.toString(result));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
