/*
 * This problem was asked by Facebook.
 *
 * Given a stream of elements too large to store in memory, pick a random
 * element from the stream with uniform probability.
 */

import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;

public final class ReservoirSampling {

    private ReservoirSampling() {
    }

    /** Uses a thread-local random generator. */
    public static <T> T reservoirSample(Iterator<T> stream) {
        return reservoirSample(stream, null);
    }

    /**
     * Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
     * element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
     * never holds more than one element at a time.
     *
     * <p>An empty stream returns null. A {@code null} rng means {@link ThreadLocalRandom}.
     *
     * <p>Time Complexity: O(n), one pass over the stream
     * <p>Space Complexity: O(1)
     */
    public static <T> T reservoirSample(Iterator<T> stream, Random rng) {
        Random random = rng != null ? rng : ThreadLocalRandom.current();
        T chosen = null;
        int i = 0;

        while (stream.hasNext()) {
            T item = stream.next();
            i++;
            if (random.nextInt(i) == 0) {   // probability 1/i (Python: randint(1, i) == 1)
                chosen = item;
            }
        }

        return chosen;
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
        Random rng = new Random(7);

        // Test 1: single-element stream always returns that element.
        Integer result = reservoirSample(List.of(42).iterator(), rng);
        check(1, result != null && result == 42, "Expected: 42, Got: " + result);

        // Test 2: empty stream returns null.
        result = reservoirSample(List.<Integer>of().iterator(), rng);
        check(2, result == null, "Expected: null, Got: " + result);

        // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
        // time; allow generous slack since this is a randomized statistical test, not an exact one.
        List<Integer> population = List.of(0, 1, 2, 3, 4);
        int trials = 20_000;
        int[] counts = new int[population.size()];
        for (int t = 0; t < trials; t++) {
            int picked = reservoirSample(population.iterator(), rng);
            counts[picked]++;
        }
        double expectedShare = (double) trials / population.size();
        boolean withinTolerance = true;
        for (int count : counts) {
            withinTolerance &= Math.abs(count - expectedShare) / expectedShare < 0.15;
        }
        check(3, withinTolerance, "Counts: " + java.util.Arrays.toString(counts) + " | Expected each near: "
                + String.format("%.0f", expectedShare));

        // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
        // demand and never stored.
        Iterator<Integer> generator = new Iterator<>() {
            private int next = 0;

            @Override
            public boolean hasNext() {
                return next < 1000;
            }

            @Override
            public Integer next() {
                if (next >= 1000) {
                    throw new NoSuchElementException();
                }
                return next++;
            }
        };
        result = reservoirSample(generator, rng);
        boolean inRange = result != null && 0 <= result && result < 1000;
        check(4, inRange, "Got: " + result + " (expected in [0, 1000))");

        // Extra: the default (thread-local) generator also returns a member of the stream.
        Integer fromDefault = reservoirSample(population.iterator());
        check(5, fromDefault != null && population.contains(fromDefault), "default generator returns a stream element | Got: " + fromDefault);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
