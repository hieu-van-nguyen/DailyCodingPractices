/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers of length N, find both the minimum and maximum
 * using less than 2 * (N - 2) comparisons
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class MinMaxFewerComparisons {

    private MinMaxFewerComparisons() {
    }

    /** The smallest and the largest element found. */
    public record MinMax<T>(T min, T max) {
    }

    /**
     * Finds the minimum and maximum of a list, processing the elements in PAIRS. Comparing the two members of a pair
     * first tells which is the smaller and which the larger; only the smaller can set a new minimum and only the
     * larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing each element against both
     * extremes would take. (An odd length starts from the first element as both extremes; an even length starts from
     * the first pair's single comparison.) The total is ceil(3N / 2) - 2 comparisons.
     *
     * <p>Only "less than" (comparator.compare(a, b) &lt; 0) is used, so every comparison made is counted by a caller
     * who wraps the comparator in a counting one (see the tests).
     *
     * <p>About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N &lt;= 5 the prompt's
     * bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding both
     * extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
     *
     * <p>Returns the (min, max) pair; an empty list throws IllegalArgumentException.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static <T> MinMax<T> findMinMax(List<T> nums, Comparator<? super T> comparator) {
        int n = nums.size();
        if (n == 0) {
            throw new IllegalArgumentException("array is empty");
        }

        T smallest;
        T largest;
        int start;
        if (n % 2 == 1) {
            smallest = nums.get(0);
            largest = nums.get(0);
            start = 1;
        } else {
            if (comparator.compare(nums.get(1), nums.get(0)) < 0) {
                smallest = nums.get(1);
                largest = nums.get(0);
            } else {
                smallest = nums.get(0);
                largest = nums.get(1);
            }
            start = 2;
        }

        for (int i = start; i < n; i += 2) {
            T a = nums.get(i);
            T b = nums.get(i + 1);
            T low;
            T high;
            if (comparator.compare(a, b) < 0) {
                low = a;
                high = b;
            } else {
                low = b;
                high = a;
            }
            if (comparator.compare(low, smallest) < 0) {
                smallest = low;
            }
            if (comparator.compare(largest, high) < 0) {
                largest = high;
            }
        }
        return new MinMax<>(smallest, largest);
    }

    /**
     * Convenience version for an int array: returns {minimum, maximum}; an empty array throws
     * IllegalArgumentException. Same algorithm and comparison count as the generic version.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the boxed copy (the algorithm itself is O(1))
     */
    public static int[] findMinMax(int[] nums) {
        List<Integer> boxed = new ArrayList<>(nums.length);
        for (int x : nums) {
            boxed.add(x);
        }
        MinMax<Integer> result = findMinMax(boxed, Integer::compare);
        return new int[]{result.min(), result.max()};
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Counts every comparison made through the comparators it hands out (the Python 'Counted' class). */
    private static int comparisons = 0;

    private static <T extends Comparable<T>> Comparator<T> counting() {
        return (a, b) -> {
            comparisons++;
            return a.compareTo(b);
        };
    }

    public static void main(String[] args) {
        int[][] inputs = {{3, 1, 4, 1, 5, 9, 2, 6}, {7}, {2, 1}, {5, 5, 5}, {-3, -8, 0, 12, -1}, {1, 2, 3, 4, 5, 6, 7},
                {7, 6, 5, 4, 3, 2, 1}};
        int[][] expected = {{1, 9}, {7, 7}, {1, 2}, {5, 5}, {-8, 12}, {1, 7}, {1, 7}};

        int number = 0;
        for (int c = 0; c < inputs.length; c++) {
            number++;
            int[] result = findMinMax(inputs[c]);
            check(number, Arrays.equals(result, expected[c]), "nums=" + Arrays.toString(inputs[c]) + " | Expected: "
                    + Arrays.toString(expected[c]) + ", Got: " + Arrays.toString(result));
        }

        Random rng = new Random(54);
        number++;
        List<String> bad = new ArrayList<>();
        for (int n = 1; n < 60; n++) {
            for (int rep = 0; rep < 5; rep++) {
                List<Integer> nums = new ArrayList<>();
                int min = Integer.MAX_VALUE;
                int max = Integer.MIN_VALUE;
                for (int i = 0; i < n; i++) {
                    int v = rng.nextInt(41) - 20;
                    nums.add(v);
                    min = Math.min(min, v);
                    max = Math.max(max, v);
                }
                comparisons = 0;
                MinMax<Integer> result = findMinMax(nums, counting());
                int used = comparisons;
                int ceilBound = (3 * n + 1) / 2 - 2;
                if (result.min() != min || result.max() != max || used != ceilBound) {
                    bad.add("(" + n + ", " + used + ", " + ceilBound + ")");
                }
            }
        }
        check(number, bad.isEmpty(), "N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<Integer> badN = new ArrayList<>();
        for (int n = 6; n < 200; n++) {
            List<Double> nums = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                nums.add(rng.nextDouble());
            }
            comparisons = 0;
            findMinMax(nums, counting());
            if (!(comparisons < 2 * (n - 2))) {
                badN.add(n);
            }
        }
        check(number, badN.isEmpty(), "the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: "
                + badN.subList(0, Math.min(3, badN.size())));

        number++;
        Map<Integer, String> small = new LinkedHashMap<>();
        boolean ok = true;
        for (int n = 1; n < 6; n++) {
            List<Integer> nums = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                nums.add(i);
            }
            comparisons = 0;
            findMinMax(nums, counting());
            int bound = 2 * (n - 2);
            small.put(n, "(" + comparisons + ", " + bound + ")");
            if (bound > 0 && comparisons < bound) {
                ok = false;
            }
        }
        check(number, ok, "for N = 1..5 the prompt's bound cannot be met (used, bound): " + small);

        number++;
        boolean threw = false;
        try {
            findMinMax(new int[0]);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "empty list raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
