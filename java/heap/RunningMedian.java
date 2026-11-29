/*
 * This problem was asked by Microsoft.
 *
 * Compute the running median of a sequence of numbers. That is, given a
 * stream of numbers, print out the median of the list so far on each new
 * element.
 *
 * Recall that the median of an even-numbered list is the average of the
 * two middle numbers.
 *
 * For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
 * should print out:
 *
 * 2
 * 1.5
 * 2
 * 3.5
 * 2
 * 2
 * 2
 */

import java.util.Arrays;
import java.util.Collections;
import java.util.NoSuchElementException;
import java.util.PriorityQueue;
import java.util.Random;

public class RunningMedian {

    // Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
    // Comparators are used instead of negating values, so Integer.MIN_VALUE is safe.
    private final PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());
    private final PriorityQueue<Integer> high = new PriorityQueue<>();

    /**
     * Pushes the number through the lower half into the upper half, then moves one element back if the upper half
     * became larger, so the lower half always holds the same number of elements as the upper half or one more.
     *
     * <p>Time Complexity: O(log n) per insertion
     * <p>Space Complexity: O(n) total across all insertions
     */
    public void insert(int num) {
        low.add(num);
        high.add(low.poll());

        if (high.size() > low.size()) {
            low.add(high.poll());
        }
    }

    /**
     * Median of everything inserted so far: the middle element, or the average of the two middle elements for an
     * even count (a whole-valued double such as 2.0 where Python returns the int 2). Throws
     * NoSuchElementException when nothing was inserted (Python raises IndexError).
     *
     * <p>Time Complexity: O(1)
     */
    public double median() {
        if (low.isEmpty()) {
            throw new NoSuchElementException("no numbers inserted yet");
        }
        if (low.size() > high.size()) {
            return low.peek();
        }
        long total = (long) low.peek() + high.peek();
        return total / 2.0;
    }

    public static double[] runningMedians(int[] stream) {
        RunningMedian rm = new RunningMedian();
        double[] medians = new double[stream.length];
        for (int i = 0; i < stream.length; i++) {
            rm.insert(stream[i]);
            medians[i] = rm.median();
        }
        return medians;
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
        int[][] streams = {{2, 1, 5, 7, 2, 0, 5}, {5}, {1, 2}, {3, 1, 2}};
        double[][] expecteds = {{2, 1.5, 2, 3.5, 2, 2, 2}, {5}, {1, 1.5}, {3, 2, 2}};
        int number = 0;
        for (int i = 0; i < streams.length; i++) {
            number++;
            double[] result = runningMedians(streams[i]);
            // The Python test also compares int-vs-float types; here values are compared exactly (halves are
            // exactly representable in a double).
            check(number, Arrays.equals(result, expecteds[i]), "Input: " + Arrays.toString(streams[i])
                    + " | Expected: " + Arrays.toString(expecteds[i]) + ", Got: " + Arrays.toString(result));
        }

        number++;
        boolean emptyFails = false;
        try {
            new RunningMedian().median();
        } catch (NoSuchElementException e) {
            emptyFails = true;
        }
        check(number, emptyFails, "median() with nothing inserted raises NoSuchElementException");

        number++;
        double[] extremes = runningMedians(new int[]{Integer.MIN_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE,
            Integer.MIN_VALUE});
        double[] expectedExtremes = {Integer.MIN_VALUE, -0.5, Integer.MAX_VALUE, -0.5};
        check(number, Arrays.equals(extremes, expectedExtremes),
                "extreme int values neither overflow nor mis-order | Got: " + Arrays.toString(extremes));

        number++;
        Random rng = new Random(33);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            int[] stream = new int[1 + rng.nextInt(40)];
            for (int i = 0; i < stream.length; i++) {
                stream[i] = rng.nextInt(41) - 20;
            }
            double[] result = runningMedians(stream);
            for (int i = 0; i < stream.length; i++) {
                int[] prefix = Arrays.copyOf(stream, i + 1);
                Arrays.sort(prefix);
                double expected = prefix.length % 2 == 1 ? prefix[prefix.length / 2]
                        : (prefix[prefix.length / 2 - 1] + prefix[prefix.length / 2]) / 2.0;
                if (result[i] != expected) {
                    bad++;
                }
            }
        }
        check(number, bad == 0, "300 seeded random streams match sorting every prefix | Mismatches: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
