/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
 *
 * For example, given the following array and k = 3:
 *
 * [-1, 5, 13, 8, 2, 3, 3, 1]
 * Your function should print out the following:
 *
 * 5 <- median of [-1, 5, 13]
 * 8 <- median of [5, 13, 8]
 * 8 <- median of [13, 8, 2]
 * 3 <- median of [8, 2, 3]
 * 3 <- median of [2, 3, 3]
 * 3 <- median of [3, 3, 1]
 * Recall that the median of an even-sized list is the average of the two middle numbers.
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;

public final class SlidingWindowMedian {

    private SlidingWindowMedian() {
    }

    /** Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes). */
    private static final class Window {
        final PriorityQueue<Double> low = new PriorityQueue<>(Collections.reverseOrder());   // max-heap: smaller half
        final PriorityQueue<Double> high = new PriorityQueue<>();                            // min-heap: larger half
        final Map<Double, Integer> delayed = new HashMap<>();
        int lowSize = 0;
        int highSize = 0;

        void prune(PriorityQueue<Double> heap) {
            while (!heap.isEmpty() && delayed.getOrDefault(heap.peek(), 0) > 0) {
                delayed.merge(heap.peek(), -1, Integer::sum);
                heap.poll();
            }
        }

        void rebalance() {
            if (lowSize > highSize + 1) {
                high.add(low.poll());
                lowSize--;
                highSize++;
                prune(low);
            } else if (lowSize < highSize) {
                low.add(high.poll());
                highSize--;
                lowSize++;
                prune(high);
            }
        }

        void add(double value) {
            if (low.isEmpty() || value <= low.peek()) {
                low.add(value);
                lowSize++;
            } else {
                high.add(value);
                highSize++;
            }
            rebalance();
        }

        void remove(double value) {
            delayed.merge(value, 1, Integer::sum);
            if (value <= low.peek()) {
                lowSize--;
                if (value == low.peek()) {
                    prune(low);
                }
            } else {
                highSize--;
                if (!high.isEmpty() && value == high.peek()) {
                    prune(high);
                }
            }
            rebalance();
        }
    }

    /**
     * Two heaps hold the current window: {@code low} is a max-heap with the smaller half and {@code high} a
     * min-heap with the larger half, kept so that low has either as many items as high or one more. The median
     * is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds the new
     * element to the right heap, removes the old one and rebalances. Removing from the middle of a heap is
     * O(k), so removal is LAZY: the outgoing value is only recorded in a {@code delayed} counter and its stale
     * entry is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately
     * as counts of live (non-delayed) items. Each element is pushed and popped at most once.
     *
     * <p>Returns the array of medians as doubles (an odd-size window gives the element itself, an even-size one
     * the average of the two middle values). k must be positive ({@link IllegalArgumentException} otherwise);
     * if k is larger than the array the result is empty. NaN values are rejected with
     * {@link IllegalArgumentException} (they have no order); -0.0 is treated as 0.0.
     *
     * <p>Time Complexity: O(n log k)
     * <p>Space Complexity: O(k) live items, plus stale entries awaiting removal
     */
    public static double[] slidingWindowMedians(double[] arr, int k) {
        if (k < 1) {
            throw new IllegalArgumentException("k must be a positive integer");
        }
        int n = arr.length;
        double[] values = new double[n];
        for (int i = 0; i < n; i++) {
            if (Double.isNaN(arr[i])) {
                throw new IllegalArgumentException("values must not be NaN");
            }
            values[i] = arr[i] + 0.0;           // turns -0.0 into 0.0 so equal values hash and compare alike
        }
        if (k > n) {
            return new double[0];
        }

        Window w = new Window();
        for (int i = 0; i < k; i++) {
            w.add(values[i]);
        }
        double[] result = new double[n - k + 1];
        result[0] = median(w, k);
        for (int i = k; i < n; i++) {
            w.add(values[i]);
            w.remove(values[i - k]);
            result[i - k + 1] = median(w, k);
        }
        return result;
    }

    private static double median(Window w, int k) {
        return k % 2 == 1 ? w.low.peek() : (w.low.peek() + w.high.peek()) / 2;
    }

    /** Convenience overload for int arrays. */
    public static double[] slidingWindowMedians(int[] arr, int k) {
        double[] values = new double[arr.length];
        for (int i = 0; i < arr.length; i++) {
            values[i] = arr[i];
        }
        return slidingWindowMedians(values, k);
    }

    private static String show(double value) {
        return value == Math.rint(value) && Math.abs(value) < 1e15 ? Long.toString((long) value) : Double.toString(value);
    }

    private static String showWindow(double[] arr, int start, int k) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = start; i < start + k; i++) {
            sb.append(i > start ? ", " : "").append(show(arr[i]));
        }
        return sb.append("]").toString();
    }

    /** Print each median with the window it belongs to, as in the prompt. */
    public static void printWindowMedians(double[] arr, int k) {
        double[] medians = slidingWindowMedians(arr, k);
        for (int start = 0; start < medians.length; start++) {
            System.out.println(show(medians[start]) + " <- median of " + showWindow(arr, start, k));
        }
    }

    public static void printWindowMedians(int[] arr, int k) {
        double[] values = new double[arr.length];
        for (int i = 0; i < arr.length; i++) {
            values[i] = arr[i];
        }
        printWindowMedians(values, k);
    }

    /** Independent oracle: sort every window. */
    public static double[] slidingWindowMediansBySorting(double[] arr, int k) {
        int count = Math.max(0, arr.length - k + 1);
        double[] result = new double[count];
        for (int start = 0; start < count; start++) {
            double[] window = Arrays.copyOfRange(arr, start, start + k);
            Arrays.sort(window);
            result[start] = k % 2 == 1 ? window[k / 2] : (window[k / 2 - 1] + window[k / 2]) / 2;
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Numeric (not bitwise) equality, so 0.0 and -0.0 compare equal as they do in Python. */
    private static boolean sameValues(double[] a, double[] b) {
        if (a.length != b.length) {
            return false;
        }
        for (int i = 0; i < a.length; i++) {
            if (a[i] != b[i]) {
                return false;
            }
        }
        return true;
    }

    private static double[] d(double... values) {
        return values;
    }

    private static boolean rejects(double[] values, int k) {
        try {
            slidingWindowMedians(values, k);
            return false;
        } catch (IllegalArgumentException expected) {
            return true;
        }
    }

    public static void main(String[] args) {
        int[] arr = {-1, 5, 13, 8, 2, 3, 3, 1};
        double[] result = slidingWindowMedians(arr, 3);
        check(1, sameValues(result, d(5, 8, 8, 3, 3, 3)),
                "prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: " + Arrays.toString(result));

        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true));
        try {
            printWindowMedians(arr, 3);
        } finally {
            System.setOut(original);
        }
        String expectedOutput = "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n"
                + "3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n";
        check(2, buffer.toString().replace(System.lineSeparator(), "\n").equals(expectedOutput),
                "the printed output matches the prompt line by line");

        double[][] values = {
            d(1, 2, 3, 4), d(1, 2, 3, 4), d(5), d(4, 4, 4, 4), d(1, 2), d(),
            d(Integer.MAX_VALUE, Integer.MAX_VALUE), d(1, 3, -1, -3, 5, 3, 6, 7),
        };
        int[] ks = {2, 4, 1, 2, 3, 1, 2, 3};
        double[][] expecteds = {
            d(1.5, 2.5, 3.5), d(2.5), d(5), d(4, 4, 4), d(), d(), d(Integer.MAX_VALUE), d(1, -1, -1, 3, 5, 6),
        };
        int number = 2;
        for (int i = 0; i < values.length; i++) {
            number++;
            double[] got = slidingWindowMedians(values[i], ks[i]);
            check(number, sameValues(got, expecteds[i]) && sameValues(expecteds[i], slidingWindowMediansBySorting(values[i], ks[i])),
                    Arrays.toString(values[i]) + ", k=" + ks[i] + " | Expected: " + Arrays.toString(expecteds[i]) + ", Got: "
                            + Arrays.toString(got));
        }

        // The Python test also feeds non-integer / non-numeric k; Java's type system rules those out, so the
        // nearest meaningful cases are k below 1 (including Integer.MIN_VALUE) and NaN values.
        number++;
        boolean allRejected = rejects(d(1, 2, 3), 0) && rejects(d(1, 2, 3), -2) && rejects(d(1, 2, 3), Integer.MIN_VALUE)
                && rejects(d(1, Double.NaN, 3), 2);
        check(number, allRejected, "k below 1 (and NaN values) raise IllegalArgumentException");

        number++;
        Random rng = new Random(183);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            double[] v = new double[rng.nextInt(26)];
            for (int i = 0; i < v.length; i++) {
                v[i] = rng.nextInt(13) - 6;
            }
            int k = 1 + rng.nextInt(8);
            if (!sameValues(slidingWindowMedians(v, k), slidingWindowMediansBySorting(v, k))) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random arrays (many duplicate values) match sorting each window | Bad: " + bad);

        number++;
        double[] floats = new double[300];
        for (int i = 0; i < floats.length; i++) {
            floats[i] = rng.nextDouble() * 200 - 100;
        }
        boolean ok = true;
        for (int k : new int[]{1, 2, 5, 50, 299, 300}) {
            ok &= sameValues(slidingWindowMedians(floats, k), slidingWindowMediansBySorting(floats, k));
        }
        check(number, ok, "floats, window sizes from 1 to the whole array");

        number++;
        int n = 100_000;
        int[] big = new int[n];
        double[] bigAsDouble = new double[n];
        for (int i = 0; i < n; i++) {
            big[i] = (int) (((long) i * 7919) % 10007);
            bigAsDouble[i] = big[i];
        }
        double[] bigResult = slidingWindowMedians(big, 1001);
        double[] firstWindow = slidingWindowMediansBySorting(Arrays.copyOfRange(bigAsDouble, 0, 1001), 1001);
        double[] lastWindow = slidingWindowMediansBySorting(Arrays.copyOfRange(bigAsDouble, n - 1001, n), 1001);
        check(number, bigResult.length == n - 1000 && bigResult[0] == firstWindow[0]
                && bigResult[bigResult.length - 1] == lastWindow[0],
                n + " elements with a window of 1001 in O(n log k) (first and last windows checked)");

        // Extra (Java): -0.0 and 0.0 are the same value, and a huge k simply gives no windows.
        number++;
        check(number, sameValues(slidingWindowMedians(d(-0.0, 0.0, -0.0, 1.0), 2), d(0, 0, 0.5))
                && slidingWindowMedians(d(1, 2, 3), Integer.MAX_VALUE).length == 0,
                "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
