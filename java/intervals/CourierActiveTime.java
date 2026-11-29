/*
 * This problem was asked by Postmates.
 *
 * The “active time” of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
 *
 * (delivery id, timestamp, pickup/dropoff)
 * Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
 *
 * For example, if the input is the following:
 *
 * (1, 1573280047, 'pickup')
 * (1, 1570320725, 'dropoff')
 * (2, 1570321092, 'pickup')
 * (3, 1570321212, 'pickup')
 * (3, 1570322352, 'dropoff')
 * (2, 1570323012, 'dropoff')
 * The total active time would be 1260 seconds.
 *
 * (In Java each tuple is an Event record: deliveryId, timestamp, kind with kind "pickup" or "dropoff".)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class CourierActiveTime {

    private CourierActiveTime() {
    }

    /** One event: a delivery id (any type with sensible equals/hashCode), a unix timestamp and "pickup"/"dropoff". */
    public record Event<T>(T deliveryId, long timestamp, String kind) {
    }

    /**
     * The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
     * overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
     * stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
     * up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
     * orders (a dropoff at the instant of the next pickup) do not matter either way.
     *
     * <p>Events may come in any order. IllegalArgumentException (Python: ValueError) for an unknown kind, a
     * delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a delivery never
     * dropped off.
     *
     * <p>Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
     * its listed pickup (1573280047), which is invalid input and throws IllegalArgumentException here, and the
     * remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
     * documented behaviour is the one above.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static <T> long totalActiveTime(List<Event<T>> events) {
        Map<T, Long> pickups = new HashMap<>();
        Set<T> dropped = new HashSet<>();
        List<Event<T>> ordered = new ArrayList<>(events);
        // Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
        ordered.sort(Comparator.comparingLong((Event<T> e) -> e.timestamp())
                .thenComparing(e -> !e.kind().equals("pickup")));
        for (Event<T> e : ordered) {
            if (e.kind().equals("pickup")) {
                if (pickups.containsKey(e.deliveryId())) {
                    throw new IllegalArgumentException("delivery " + e.deliveryId() + " picked up twice");
                }
                pickups.put(e.deliveryId(), e.timestamp());
            } else if (e.kind().equals("dropoff")) {
                if (!pickups.containsKey(e.deliveryId())) {
                    throw new IllegalArgumentException(
                            "delivery " + e.deliveryId() + " dropped off before it was picked up");
                }
                if (dropped.contains(e.deliveryId())) {
                    throw new IllegalArgumentException("delivery " + e.deliveryId() + " dropped off twice");
                }
                dropped.add(e.deliveryId());
            } else {
                throw new IllegalArgumentException("unknown event kind '" + e.kind() + "'");
            }
        }
        if (dropped.size() != pickups.size()) {
            Set<String> missing = new TreeSet<>();
            for (T id : pickups.keySet()) {
                if (!dropped.contains(id)) {
                    missing.add(String.valueOf(id));
                }
            }
            throw new IllegalArgumentException("deliveries never dropped off: " + missing);
        }

        long total = 0;
        int onBoard = 0;
        long since = 0;
        for (Event<T> e : ordered) {
            if (e.kind().equals("pickup")) {
                if (onBoard == 0) {
                    since = e.timestamp();
                }
                onBoard++;
            } else {
                onBoard--;
                if (onBoard == 0) {
                    total = Math.addExact(total, Math.subtractExact(e.timestamp(), since));
                }
            }
        }
        return total;
    }

    /** Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals. */
    public static <T> long totalActiveTimeByMerging(List<Event<T>> events) {
        Map<T, Long> starts = new HashMap<>();
        Map<T, Long> ends = new HashMap<>();
        for (Event<T> e : events) {
            (e.kind().equals("pickup") ? starts : ends).put(e.deliveryId(), e.timestamp());
        }
        List<long[]> intervals = new ArrayList<>();
        for (T delivery : starts.keySet()) {
            intervals.add(new long[]{starts.get(delivery), ends.get(delivery)});
        }
        intervals.sort(Comparator.comparingLong((long[] iv) -> iv[0]).thenComparingLong(iv -> iv[1]));
        long total = 0;
        boolean haveEnd = false;
        long currentEnd = 0;
        for (long[] iv : intervals) {
            if (!haveEnd || iv[0] > currentEnd) {
                total += iv[1] - iv[0];
                currentEnd = iv[1];
                haveEnd = true;
            } else if (iv[1] > currentEnd) {
                total += iv[1] - currentEnd;
                currentEnd = iv[1];
            }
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

    private static Event<Object> ev(Object id, long ts, String kind) {
        return new Event<>(id, ts, kind);
    }

    @SafeVarargs
    private static <T> List<Event<T>> events(Event<T>... items) {
        List<Event<T>> list = new ArrayList<>();
        for (Event<T> item : items) {
            list.add(item);
        }
        return list;
    }

    public static void main(String[] args) {
        List<Event<Object>> prompt = events(ev(1, 1573280047L, "pickup"), ev(1, 1570320725L, "dropoff"),
                ev(2, 1570321092L, "pickup"), ev(3, 1570321212L, "pickup"), ev(3, 1570322352L, "dropoff"),
                ev(2, 1570323012L, "dropoff"));
        boolean ok;
        try {
            totalActiveTime(prompt);
            ok = false;
        } catch (IllegalArgumentException e) {
            ok = true;
        }
        check(1, ok, "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): "
                + "IllegalArgumentException");

        List<Event<Object>> rest = new ArrayList<>(prompt.subList(2, prompt.size()));
        long result = totalActiveTime(rest);
        check(2, result == 1920 && result == totalActiveTimeByMerging(rest),
                "deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 "
                        + "= 1920 (not 1260) | Got: " + result);

        List<Event<Object>> fixed = new ArrayList<>();
        fixed.add(ev(1, 1570320047L, "pickup"));
        fixed.addAll(prompt.subList(1, prompt.size()));
        result = totalActiveTime(fixed);
        check(3, result == 678 + 1920 && result == totalActiveTimeByMerging(fixed),
                "with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: " + result);

        List<List<Event<Object>>> caseEvents = List.of(
                events(),
                events(ev(1, 10, "pickup"), ev(1, 25, "dropoff")),
                // a gap in between is idle
                events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "pickup"), ev(2, 35, "dropoff")),
                // partial overlap
                events(ev(1, 10, "pickup"), ev(2, 15, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "dropoff")),
                // same, shuffled
                events(ev(2, 30, "dropoff"), ev(1, 20, "dropoff"), ev(2, 15, "pickup"), ev(1, 10, "pickup")),
                // back to back
                events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 20, "pickup"), ev(2, 30, "dropoff")),
                // instantaneous
                events(ev(1, 5, "pickup"), ev(1, 5, "dropoff")),
                events(ev("a", 0, "pickup"), ev("b", 1, "pickup"), ev("c", 2, "pickup"), ev("c", 3, "dropoff"),
                        ev("b", 4, "dropoff"), ev("a", 10, "dropoff")));
        long[] expecteds = {0, 15, 15, 20, 20, 20, 0, 10};
        int testNumber = 3;
        for (int i = 0; i < caseEvents.size(); i++) {
            testNumber++;
            List<Event<Object>> evs = caseEvents.get(i);
            result = totalActiveTime(evs);
            check(testNumber, result == expecteds[i] && result == totalActiveTimeByMerging(evs),
                    evs.size() + " events | Expected: " + expecteds[i] + ", Got: " + result);
        }

        List<List<Event<Object>>> invalid = List.of(
                events(ev(1, 10, "pickup")),
                events(ev(1, 10, "dropoff")),
                events(ev(1, 10, "pickup"), ev(1, 12, "pickup"), ev(1, 20, "dropoff")),
                events(ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(1, 30, "dropoff")),
                events(ev(1, 10, "pickup"), ev(1, 20, "teleport")),
                events(ev(1, 20, "pickup"), ev(1, 10, "dropoff")));
        testNumber++;
        List<List<Event<Object>>> accepted = new ArrayList<>();
        for (List<Event<Object>> evs : invalid) {
            try {
                totalActiveTime(evs);
                accepted.add(evs);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(),
                "unmatched, repeated, unknown or out-of-order events throw IllegalArgumentException | Accepted: "
                        + accepted);

        testNumber++;
        Random rng = new Random(179);
        List<List<Event<Object>>> bad = new ArrayList<>();
        for (int round = 0; round < 1000; round++) {
            List<Event<Object>> evs = new ArrayList<>();
            int deliveries = rng.nextInt(9);
            for (int delivery = 0; delivery < deliveries; delivery++) {
                int start = rng.nextInt(101);
                evs.add(ev(delivery, start, "pickup"));
                evs.add(ev(delivery, start + rng.nextInt(41), "dropoff"));
            }
            Collections.shuffle(evs, rng);
            if (totalActiveTime(evs) != totalActiveTimeByMerging(evs)) {
                bad.add(evs);
            }
        }
        check(testNumber, bad.isEmpty(),
                "1000 seeded random shuffled courier days equal the merged-intervals total | Bad: "
                        + (bad.isEmpty() ? "[]" : bad.get(0)));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
