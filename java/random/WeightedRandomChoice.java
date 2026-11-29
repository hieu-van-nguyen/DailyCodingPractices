/*
 * This problem was asked by Triplebyte.
 *
 * You are given n numbers as well as n probabilities that sum up to 1.
 * Write a function to generate one of the numbers with its corresponding
 * probability.
 *
 * For example, given the numbers [1, 2, 3, 4] and probabilities
 * [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
 * 50% of the time, and 3 and 4 20% of the time.
 *
 * You can generate random numbers between 0 and 1 uniformly
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.function.DoubleSupplier;
import java.util.function.Supplier;

public final class WeightedRandomChoice {

    private WeightedRandomChoice() {
    }

    /** Builds a chooser driven by {@link Math#random()}. */
    public static <T> Supplier<T> makeWeightedChooser(List<T> numbers, double[] probabilities) {
        return makeWeightedChooser(numbers, probabilities, Math::random);
    }

    /**
     * Builds the cumulative distribution once, so each draw is a binary search: with probabilities
     * [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
     * the first bucket whose cumulative sum is greater than u.
     *
     * <p>Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
     * value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
     * the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
     * clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
     *
     * <p>{@code uniform} is injectable so tests can supply exact draws.
     *
     * <p>Throws {@link IllegalArgumentException} if the lengths differ (or are empty), a probability is negative,
     * or the probabilities don't sum to 1 (within 1e-9).
     *
     * <p>Time Complexity: O(n) to build, O(log n) per draw
     * <p>Space Complexity: O(n)
     */
    public static <T> Supplier<T> makeWeightedChooser(List<T> numbers, double[] probabilities, DoubleSupplier uniform) {
        if (numbers.size() != probabilities.length || numbers.isEmpty()) {
            throw new IllegalArgumentException("numbers and probabilities must be non-empty and the same length");
        }
        double total = 0.0;
        for (double p : probabilities) {
            if (p < 0) {
                throw new IllegalArgumentException("probabilities must be non-negative");
            }
            total += p;
        }
        if (Math.abs(total - 1.0) > 1e-9) {
            throw new IllegalArgumentException("probabilities must sum to 1");
        }

        double[] cumulative = new double[probabilities.length];
        double running = 0.0;
        for (int i = 0; i < probabilities.length; i++) {
            running += probabilities[i];
            cumulative[i] = running;
        }
        List<T> values = List.copyOf(numbers);
        int last = values.size() - 1;

        return () -> {
            double u = uniform.getAsDouble();
            int lo = 0;
            int hi = cumulative.length;
            while (lo < hi) {                       // first index whose cumulative sum is greater than u
                int mid = (lo + hi) >>> 1;
                if (cumulative[mid] > u) {
                    hi = mid;
                } else {
                    lo = mid + 1;
                }
            }
            return values.get(Math.min(lo, last));
        };
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static DoubleSupplier draws(double... values) {
        int[] position = {0};
        return () -> values[position[0]++];
    }

    public static void main(String[] args) {
        List<Integer> numbers = List.of(1, 2, 3, 4);
        double[] probabilities = {0.1, 0.5, 0.2, 0.2};

        // Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
        double[] edgeDraws = {0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999};
        int[] expected = {1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4};
        Supplier<Integer> choose = makeWeightedChooser(numbers, probabilities, draws(edgeDraws));
        int[] got = new int[edgeDraws.length];
        for (int i = 0; i < got.length; i++) {
            got[i] = choose.get();
        }
        check(1, Arrays.equals(got, expected), "bucket edges incl. exact 0.1 -> 2 | Expected: " + Arrays.toString(expected)
                + ", Got: " + Arrays.toString(got));

        // Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
        // last bucket, not overflow.
        Supplier<String> sloppy = makeWeightedChooser(List.of("a", "b", "c"), new double[]{0.1, 0.2, 0.7},
                () -> 0.9999999999999999);
        check(2, "c".equals(sloppy.get()), "draw just below 1.0 resolves to the last bucket");

        Supplier<String> single = makeWeightedChooser(List.of("only"), new double[]{1.0}, () -> 0.5);
        check(3, "only".equals(single.get()), "single outcome");

        Supplier<String> zeroWeight = makeWeightedChooser(List.of("x", "y", "z"), new double[]{0.5, 0.0, 0.5},
                draws(0.0, 0.49, 0.5, 0.99));
        String[] zeroGot = new String[4];
        for (int i = 0; i < zeroGot.length; i++) {
            zeroGot[i] = zeroWeight.get();
        }
        check(4, Arrays.equals(zeroGot, new String[]{"x", "x", "z", "z"}),
                "zero-probability outcome is never chosen | Got: " + Arrays.toString(zeroGot));

        String[] badNames = {"lengths differ", "does not sum to 1", "negative probability", "empty"};
        Runnable[] badCalls = {
            () -> makeWeightedChooser(List.of(1, 2), new double[]{1.0}),
            () -> makeWeightedChooser(List.of(1, 2), new double[]{0.5, 0.6}),
            () -> makeWeightedChooser(List.of(1, 2), new double[]{1.5, -0.5}),
            () -> makeWeightedChooser(List.of(), new double[0]),
        };
        int number = 4;
        for (int i = 0; i < badCalls.length; i++) {
            number++;
            boolean threw = false;
            try {
                badCalls[i].run();
            } catch (IllegalArgumentException e) {
                threw = true;
            }
            check(number, threw, badNames[i] + " raises IllegalArgumentException");
        }

        // Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
        // and all four appear) -- no frequency assertions.
        number++;
        Random rng = new Random(99);
        Supplier<Integer> live = makeWeightedChooser(numbers, probabilities, rng::nextDouble);
        Set<Integer> results = new HashSet<>();
        for (int i = 0; i < 2000; i++) {
            results.add(live.get());
        }
        check(number, results.equals(new HashSet<>(numbers)),
                "seeded live draws only produce the given numbers, all of them appear");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
