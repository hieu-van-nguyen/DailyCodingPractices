/*
 * This problem was asked by Two Sigma.
 *
 * You’re tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
 *
 * Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
 */

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.PriorityQueue;
import java.util.Random;

/**
 * Datapoints live in a map timestamp -> price, together with a running exact sum (a {@link BigDecimal} built from
 * the exact binary value of each double, so repeated add/remove never drifts the way a double total would) and a
 * count. average() is therefore O(1). max() and min() use a max-heap and a min-heap of (price, timestamp) entries
 * with lazy deletion: update and remove do not search the heaps; an entry is simply ignored, and popped, when it
 * surfaces on top while the map no longer holds that exact (timestamp, price). Each entry is popped at most once,
 * so every operation is O(log n) amortised.
 *
 * <p>"All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
 * price, and a removed point no longer counts. max, min and average return null when there are none. add on an
 * existing timestamp throws {@link IllegalArgumentException} (use update); update or remove on an unknown
 * timestamp throws {@link NoSuchElementException}. Prices must be finite numbers (NaN and infinities throw
 * {@link IllegalArgumentException}).
 *
 * <p>Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
 * <p>Space Complexity: O(n + number of updates) until stale heap entries are purged
 */
public class StockPriceTracker {

    private record Entry(double price, long timestamp) {
    }

    private final Map<Long, Double> prices = new HashMap<>();
    // Same ordering as the Python tuples (-price, timestamp) and (price, timestamp).
    private final PriorityQueue<Entry> maxHeap = new PriorityQueue<>(
            Comparator.<Entry>comparingDouble(e -> -e.price()).thenComparingLong(Entry::timestamp));
    private final PriorityQueue<Entry> minHeap = new PriorityQueue<>(
            Comparator.<Entry>comparingDouble(Entry::price).thenComparingLong(Entry::timestamp));
    private BigDecimal total = BigDecimal.ZERO;

    private static void checkPrice(double price) {
        if (Double.isNaN(price) || Double.isInfinite(price)) {
            throw new IllegalArgumentException("price must be a finite number, got " + price);
        }
    }

    private void push(long timestamp, double price) {
        Entry entry = new Entry(price, timestamp);
        maxHeap.add(entry);
        minHeap.add(entry);
    }

    public void add(long timestamp, double price) {
        checkPrice(price);
        if (prices.containsKey(timestamp)) {
            throw new IllegalArgumentException("timestamp " + timestamp + " already has a price; use update");
        }
        prices.put(timestamp, price);
        total = total.add(new BigDecimal(price));
        push(timestamp, price);
    }

    public void update(long timestamp, double price) {
        checkPrice(price);
        Double old = prices.get(timestamp);
        if (old == null) {
            throw new NoSuchElementException("unknown timestamp " + timestamp);
        }
        total = total.add(new BigDecimal(price)).subtract(new BigDecimal(old));
        prices.put(timestamp, price);
        if (price != old) {
            push(timestamp, price);
        }
    }

    public void remove(long timestamp) {
        Double old = prices.remove(timestamp);
        if (old == null) {
            throw new NoSuchElementException("unknown timestamp " + timestamp);
        }
        total = total.subtract(new BigDecimal(old));
    }

    private boolean isLive(Entry entry) {
        Double current = prices.get(entry.timestamp());
        return current != null && current == entry.price();
    }

    /** Highest current price, or null when the tracker is empty. */
    public Double max() {
        while (!maxHeap.isEmpty() && !isLive(maxHeap.peek())) {
            maxHeap.poll();
        }
        return maxHeap.isEmpty() ? null : maxHeap.peek().price();
    }

    /** Lowest current price, or null when the tracker is empty. */
    public Double min() {
        while (!minHeap.isEmpty() && !isLive(minHeap.peek())) {
            minHeap.poll();
        }
        return minHeap.isEmpty() ? null : minHeap.peek().price();
    }

    /** Average of the current prices (exact sum, one final rounding to double), or null when empty. */
    public Double average() {
        return prices.isEmpty() ? null : exactAverage(total, prices.size());
    }

    public int size() {
        return prices.size();
    }

    private static double exactAverage(BigDecimal sum, int count) {
        return sum.divide(BigDecimal.valueOf(count), new MathContext(80)).doubleValue();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean raises(Runnable action) {
        try {
            action.run();
            return false;
        } catch (IllegalArgumentException | NoSuchElementException expected) {
            return true;
        }
    }

    public static void main(String[] args) {
        StockPriceTracker tracker = new StockPriceTracker();
        boolean ok = tracker.max() == null && tracker.min() == null && tracker.average() == null && tracker.size() == 0;
        check(1, ok, "an empty tracker has no max, min or average");

        tracker.add(1600000000L, 100.0);
        tracker.add(1600000060L, 105.5);
        tracker.add(1600000120L, 98.25);
        ok = tracker.max() == 105.5 && tracker.min() == 98.25
                && Math.abs(tracker.average() - (100 + 105.5 + 98.25) / 3) < 1e-12;
        check(2, ok, "three datapoints: max 105.5, min 98.25, average " + String.format("%.4f", tracker.average()));

        tracker.update(1600000060L, 90.0);
        ok = tracker.max() == 100.0 && tracker.min() == 90.0
                && Math.abs(tracker.average() - (100 + 90 + 98.25) / 3) < 1e-12;
        check(3, ok, "updating the old maximum down to 90 moves max to 100 and min to 90 | Got: " + tracker.max()
                + ", " + tracker.min());

        tracker.remove(1600000000L);
        ok = tracker.max() == 98.25 && tracker.min() == 90.0 && tracker.size() == 2;
        check(4, ok, "removing the 100 datapoint leaves max 98.25 | Got: " + tracker.max());

        tracker.update(1600000060L, 90.0);
        tracker.update(1600000060L, 99.0);
        tracker.update(1600000060L, 90.0);
        ok = tracker.min() == 90.0 && tracker.max() == 98.25;
        check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)");

        // The Python test also feeds "9" and True; wrong types cannot be expressed with a double parameter, so
        // an update with NaN and a -infinity add take their places.
        final StockPriceTracker t = tracker;
        Runnable[] actions = {
            () -> t.add(1600000060L, 1),
            () -> t.update(5, 1),
            () -> t.remove(5),
            () -> t.add(7, Double.NaN),
            () -> t.add(7, Double.POSITIVE_INFINITY),
            () -> t.add(7, Double.NEGATIVE_INFINITY),
            () -> t.update(1600000060L, Double.NaN),
        };
        int errors = 0;
        for (Runnable action : actions) {
            if (raises(action)) {
                errors++;
            }
        }
        check(6, errors == 7 && tracker.size() == 2 && tracker.min() == 90.0 && tracker.max() == 98.25,
                "duplicate add, unknown update/remove and non-finite prices are rejected without changing state");

        tracker = new StockPriceTracker();
        for (int i = 0; i < 1000; i++) {
            tracker.add(i, 0.1);
        }
        for (int i = 0; i < 1000; i++) {
            tracker.remove(i);
        }
        tracker.add(5, 0.1);
        check(7, tracker.average() == 0.1, "the exact running sum has no double drift after 1000 adds and removes "
                + "(average is exactly 0.1) | Got: " + tracker.average());

        int testNumber = 7;
        long[][] seedsAndSpans = {{176, 8}, {177, 60}, {178, 1000}};
        for (long[] seedAndSpan : seedsAndSpans) {
            testNumber++;
            int span = (int) seedAndSpan[1];
            Random rng = new Random(seedAndSpan[0]);
            StockPriceTracker subject = new StockPriceTracker();
            Map<Long, Double> oracle = new HashMap<>();
            String bad = null;
            for (int step = 0; step < 5000; step++) {
                long timestamp = rng.nextInt(span);
                double price = rng.nextBoolean() ? 1 + rng.nextInt(50) : Math.round((1 + rng.nextDouble() * 49) * 100) / 100.0;
                if (!oracle.containsKey(timestamp)) {
                    subject.add(timestamp, price);
                    oracle.put(timestamp, price);
                } else if (rng.nextDouble() < 0.5) {
                    subject.update(timestamp, price);
                    oracle.put(timestamp, price);
                } else {
                    subject.remove(timestamp);
                    oracle.remove(timestamp);
                }
                if (!oracle.isEmpty()) {
                    BigDecimal sum = BigDecimal.ZERO;
                    double expectedMax = Double.NEGATIVE_INFINITY;
                    double expectedMin = Double.POSITIVE_INFINITY;
                    for (double v : oracle.values()) {
                        sum = sum.add(new BigDecimal(v));
                        expectedMax = Math.max(expectedMax, v);
                        expectedMin = Math.min(expectedMin, v);
                    }
                    double exact = exactAverage(sum, oracle.size());
                    if (subject.max() != expectedMax || subject.min() != expectedMin || subject.average() != exact) {
                        bad = "mismatch at step " + step;
                        break;
                    }
                } else if (subject.max() != null || subject.average() != null) {
                    bad = "expected empty at step " + step;
                    break;
                }
            }
            check(testNumber, bad == null, "5000 seeded random add/update/remove over " + span + " timestamps: max, "
                    + "min and average match a recomputation after every step | " + (bad == null ? "" : bad));
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
