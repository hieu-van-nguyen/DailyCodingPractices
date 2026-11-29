/*
 * This problem was asked by Dropbox.
 *
 * Create an algorithm to efficiently compute the approximate median of a list
 * of numbers.
 *
 * More precisely, given an unordered list of N numbers, find an element whose
 * rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
 * less than O(N) time.
 */

import java.util.AbstractList;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class ApproximateMedian {

    private ApproximateMedian() {
    }

    /**
     * How many random elements to sample so that the sample's median fails to land in the middle half of the data
     * with probability at most {@code failureProbability}.
     *
     * <p>A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
     * elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
     * exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
     * 2 exp(-s/8). Solving for s gives s &gt;= 8 ln(2 / failureProbability). The bound does not depend on N at
     * all. The result is rounded up to an odd number so the sample has a single middle element.
     *
     * <p>The probability must be strictly between 0 and 1 (NaN included), otherwise
     * {@link IllegalArgumentException}.
     */
    public static int sampleSize(double failureProbability) {
        if (!(failureProbability > 0 && failureProbability < 1)) {
            throw new IllegalArgumentException("failureProbability must be strictly between 0 and 1");
        }
        int size = (int) Math.ceil(8 * Math.log(2 / failureProbability));
        return size % 2 == 0 ? size + 1 : size;
    }

    /** Uses the default failure probability of one in a million and a fresh {@link Random}. */
    public static <T extends Comparable<? super T>> T approximateMedian(List<T> numbers) {
        return approximateMedian(numbers, 1e-6, new Random());
    }

    /** Default failure probability of one in a million, with a caller-supplied (e.g. seeded) generator. */
    public static <T extends Comparable<? super T>> T approximateMedian(List<T> numbers, Random rng) {
        return approximateMedian(numbers, 1e-6, rng);
    }

    /**
     * Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
     * sample. With the sample size from {@link #sampleSize} the returned element's rank is between N/4 and 3N/4
     * with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
     * reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
     * pass over everything) cannot be.
     *
     * <p>If the list is no longer than the sample would be, the exact (lower) median is returned instead
     * (sampling would not save anything). The list is never modified. {@code rng} supplies the random positions
     * (a seeded {@link Random} gives reproducible runs). The list must not be empty
     * ({@link IllegalArgumentException}).
     *
     * <p>Time Complexity: O(s log s) with s the sample size: independent of N
     * <p>Space Complexity: O(s)
     */
    public static <T extends Comparable<? super T>> T approximateMedian(List<T> numbers, double failureProbability,
                                                                        Random rng) {
        int n = numbers.size();
        if (n == 0) {
            throw new IllegalArgumentException("cannot take the median of an empty list");
        }
        int size = sampleSize(failureProbability);
        if (n <= size) {
            List<T> copy = new ArrayList<>(numbers);
            Collections.sort(copy);
            return copy.get((n - 1) / 2);
        }
        List<T> sample = new ArrayList<>(size);
        for (int i = 0; i < size; i++) {
            sample.add(numbers.get(rng.nextInt(n)));
        }
        Collections.sort(sample);
        return sample.get(size / 2);
    }

    /**
     * The positions (1-based, in sorted order) that {@code value} can occupy: from (count of smaller elements + 1)
     * to (count of elements &lt;= value), returned as {low, high}. With ties an element covers several ranks; it
     * counts as "in the middle half" if any of them is.
     */
    public static <T extends Comparable<? super T>> int[] rankRange(List<T> numbers, T value) {
        int smaller = 0;
        int atMost = 0;
        for (T x : numbers) {
            int cmp = x.compareTo(value);
            if (cmp < 0) {
                smaller++;
            }
            if (cmp <= 0) {
                atMost++;
            }
        }
        return new int[]{smaller + 1, atMost};
    }

    /** True if some rank of {@code value} lies in [N/4, 3N/4]. */
    public static <T extends Comparable<? super T>> boolean isApproximateMedian(List<T> numbers, T value) {
        int[] range = rankRange(numbers, value);
        int n = numbers.size();
        return range[0] <= 3 * n / 4.0 && range[1] >= n / 4.0;
    }

    // --- Test Suite ---

    /** Wraps a list and counts how many elements are read through {@code get}. */
    static final class CountingList extends AbstractList<Integer> {
        private final List<Integer> data;
        int reads = 0;

        CountingList(List<Integer> data) {
            this.data = data;
        }

        @Override
        public int size() {
            return data.size();
        }

        @Override
        public Integer get(int index) {
            reads++;
            return data.get(index);
        }
    }

    private static List<Integer> range(int n) {
        List<Integer> list = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            list.add(i);
        }
        return list;
    }

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        double[] ps = {0.5, 0.1, 1e-3, 1e-6, 1e-12};
        List<Integer> sizes = new ArrayList<>();
        boolean sortedOdd = true;
        for (double p : ps) {
            sizes.add(sampleSize(p));
        }
        for (int i = 0; i < sizes.size(); i++) {
            sortedOdd &= sizes.get(i) % 2 == 1 && (i == 0 || sizes.get(i - 1) <= sizes.get(i));
        }
        check(1, sizes.get(3) == 117 && sortedOdd,
                "the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: " + sizes);

        check(2, approximateMedian(List.of(5)) == 5 && approximateMedian(List.of(3, 1, 2)) == 2
                        && approximateMedian(List.of(4, 1, 3, 2)) == 2,
                "short lists get the exact (lower) median");

        boolean raised = false;
        try {
            approximateMedian(new ArrayList<Integer>());
        } catch (IllegalArgumentException expected) {
            raised = true;
        }
        check(3, raised, "an empty list raises IllegalArgumentException");

        List<Double> errors = new ArrayList<>();
        for (double p : new double[]{0, 1, -0.5, 2, Double.NaN}) {
            try {
                sampleSize(p);
                errors.add(p);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(4, errors.isEmpty(), "a failure probability outside (0, 1) raises IllegalArgumentException | Accepted: " + errors);

        Random rng = new Random(134);
        List<Integer> numbers = range(10_000);
        Collections.shuffle(numbers, rng);
        List<Integer> original = new ArrayList<>(numbers);
        int misses5 = 0;
        for (int i = 0; i < 2000; i++) {
            if (!isApproximateMedian(numbers, approximateMedian(numbers, rng))) {
                misses5++;
            }
        }
        check(5, misses5 == 0 && numbers.equals(original),
                "2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in "
                        + "[N/4, 3N/4] (" + misses5 + " misses), and the list is untouched");

        // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
        double loose = 0.2;
        int trials = 4000;
        int misses = 0;
        for (int i = 0; i < trials; i++) {
            if (!isApproximateMedian(numbers, approximateMedian(numbers, loose, rng))) {
                misses++;
            }
        }
        double missRate = (double) misses / trials;
        check(6, missRate <= loose, "with the failure bound loosened to " + loose + " (" + sampleSize(loose)
                + " samples) the measured miss rate " + String.format("%.4f", missRate)
                + " stays within the promised bound");

        CountingList small = new CountingList(range(10_000));
        CountingList large = new CountingList(range(2_000_000));
        approximateMedian(small, rng);
        approximateMedian(large, rng);
        check(7, small.reads == large.reads && large.reads == sampleSize(1e-6),
                "the number of elements read does not depend on N: " + small.reads + " reads for 10000 elements and "
                        + large.reads + " for 2 million");

        List<Integer> skewed = new ArrayList<>(Collections.nCopies(9_000, 0));
        skewed.addAll(range(1_001).subList(1, 1_001));
        Collections.shuffle(skewed, rng);
        boolean ok = true;
        for (int i = 0; i < 300; i++) {
            ok &= isApproximateMedian(skewed, approximateMedian(skewed, rng));
        }
        check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half");

        List<Integer> sortedInput = range(100_000);
        ok = true;
        for (int i = 0; i < 300; i++) {
            ok &= isApproximateMedian(sortedInput, approximateMedian(sortedInput, rng));
        }
        check(9, ok, "already-sorted input works as well (the sampling is random, not positional)");

        ok = java.util.Arrays.equals(rankRange(List.of(1, 2, 2, 2, 5), 2), new int[]{2, 4})
                && !isApproximateMedian(range(8), 0) && isApproximateMedian(range(8), 3);
        check(10, ok, "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers "
                + "(rank 1 < N/4 = 2) is not an approximate median");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
