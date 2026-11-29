/*
 * This problem was asked by Palantir.
 *
 * You are given a list of N numbers, in which each number is located at most
 * k places away from its sorted position. For example, if k = 1, a given
 * element at index 4 might end up at indices 3, 4, or 5.
 *
 * Come up with an algorithm that sorts this list in O(N log k) time.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.PriorityQueue;
import java.util.Random;
import java.util.TreeSet;

public final class SortKSorted {

    private SortKSorted() {
    }

    /**
     * The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
     * i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
     * is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
     * than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
     * minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
     * minimum), then drain the heap at the end.
     *
     * <p>A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
     * O(N log N) for an ordinary sort (and O(N) when k = 0).
     *
     * <p>Returns a new sorted list. If the input is NOT k-sorted the output is not guaranteed to be sorted.
     * Throws IllegalArgumentException for k < 0.
     *
     * <p>Time Complexity: O(N log k)
     * <p>Space Complexity: O(k)
     */
    public static <T extends Comparable<? super T>> List<T> sortKSorted(List<T> values, int k) {
        if (k < 0) {
            throw new IllegalArgumentException("k must not be negative");
        }
        int windowSize = (int) Math.min((long) values.size(), (long) k + 1);
        PriorityQueue<T> window = new PriorityQueue<>(values.subList(0, windowSize));
        List<T> result = new ArrayList<>(values.size());
        for (int i = windowSize; i < values.size(); i++) {
            T value = values.get(i);
            if (window.isEmpty() || window.peek().compareTo(value) >= 0) {
                result.add(value);               // the new value is no larger than the window's minimum
            } else {
                result.add(window.poll());
                window.add(value);
            }
        }
        while (!window.isEmpty()) {
            result.add(window.poll());
        }
        return result;
    }

    /** Convenience overload for int arrays; returns a new sorted array. */
    public static int[] sortKSorted(int[] values, int k) {
        List<Integer> boxed = new ArrayList<>(values.length);
        for (int v : values) {
            boxed.add(v);
        }
        List<Integer> sorted = sortKSorted(boxed, k);
        int[] result = new int[sorted.size()];
        for (int i = 0; i < result.length; i++) {
            result[i] = sorted.get(i);
        }
        return result;
    }

    /**
     * The smallest k for which {@code values} is k-sorted: how far an element must travel to reach its place,
     * taking equal elements in their original order (a stable sort decides each element's sorted position).
     */
    public static int maxDisplacement(int[] values) {
        Integer[] order = new Integer[values.length];
        for (int i = 0; i < order.length; i++) {
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> Integer.compare(values[a], values[b]));   // stable: ties keep original order
        int max = 0;
        for (int target = 0; target < order.length; target++) {
            max = Math.max(max, Math.abs(target - order[target]));
        }
        return max;
    }

    // --- Test Suite ---

    /** A number that counts every comparison made on it. */
    private static final class Counted implements Comparable<Counted> {
        static long comparisons = 0;
        final int value;

        Counted(int value) {
            this.value = value;
        }

        @Override
        public int compareTo(Counted other) {
            comparisons++;
            return Integer.compare(value, other.value);
        }
    }

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static final Random RNG = new Random(121);

    private static int[] kSortedList(int n, int k, boolean distinct) {
        List<Integer> pool = new ArrayList<>();
        if (distinct) {
            TreeSet<Integer> chosen = new TreeSet<>();
            while (chosen.size() < n) {
                chosen.add(RNG.nextInt(10 * n + 10));
            }
            pool.addAll(chosen);
        } else {
            for (int i = 0; i < n; i++) {
                pool.add(RNG.nextInt(n / 3 + 2));
            }
            Collections.sort(pool);
        }
        int[] shuffled = new int[n];
        int pos = 0;
        for (int start = 0; start < n; start += k + 1) {
            List<Integer> block = new ArrayList<>(pool.subList(start, Math.min(n, start + k + 1)));
            Collections.shuffle(block, RNG);     // within a block of k + 1, nobody moves more than k places
            for (int v : block) {
                shuffled[pos++] = v;
            }
        }
        return shuffled;
    }

    public static void main(String[] args) {
        int[] result = sortKSorted(new int[]{2, 1, 4, 3, 6, 5}, 1);
        check(1, Arrays.equals(result, new int[]{1, 2, 3, 4, 5, 6}),
                "the prompt's k = 1 case (each element one place off) | Got: " + Arrays.toString(result));

        Object[][] testCases = {
            {new int[]{}, 3, new int[]{}},
            {new int[]{5}, 0, new int[]{5}},
            {new int[]{1, 2, 3}, 0, new int[]{1, 2, 3}},
            {new int[]{3, 1, 2}, 2, new int[]{1, 2, 3}},
            {new int[]{3, 2, 1}, 5, new int[]{1, 2, 3}},                  // k larger than the list: still a full sort
            {new int[]{2, 1, 2, 1, 3, 3}, 1, new int[]{1, 1, 2, 2, 3, 3}},
            {new int[]{-1, -3, -2, 0, 5, 4}, 1, new int[]{-3, -2, -1, 0, 4, 5}},
        };
        int number = 1;
        for (Object[] testCase : testCases) {
            number++;
            int[] values = (int[]) testCase[0];
            int k = (Integer) testCase[1];
            int[] expected = (int[]) testCase[2];
            result = sortKSorted(values, k);
            check(number, Arrays.equals(result, expected), "values=" + Arrays.toString(values) + ", k=" + k
                    + " | Expected: " + Arrays.toString(expected) + ", Got: " + Arrays.toString(result));
        }

        number++;
        int[] original = {2, 1, 4, 3};
        sortKSorted(original, 1);
        check(number, Arrays.equals(original, new int[]{2, 1, 4, 3}), "the input array is not modified");

        number++;
        try {
            sortKSorted(new int[]{1, 2}, -1);
            check(number, false, "k = -1 | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "negative k raises IllegalArgumentException");
        }

        number++;
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int n = RNG.nextInt(41);
            int k = RNG.nextInt(7);
            int[] values = kSortedList(n, k, RNG.nextDouble() < 0.5);
            int[] expected = values.clone();
            Arrays.sort(expected);
            if (maxDisplacement(values) > k || !Arrays.equals(sortKSorted(values, k), expected)) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random k-sorted lists (with and without duplicates) come out exactly "
                + "sorted | Bad: " + bad);

        number++;
        int n = 20_000;
        int k = 3;
        int[] raw = kSortedList(n, k, true);
        List<Counted> values = new ArrayList<>();
        for (int v : raw) {
            values.add(new Counted(v));
        }
        Counted.comparisons = 0;
        List<Counted> sortedCounted = sortKSorted(values, k);
        long used = Counted.comparisons;
        double fullSortBound = n * (Math.log(n) / Math.log(2));
        int[] expected = raw.clone();
        Arrays.sort(expected);
        boolean sortedOk = sortedCounted.size() == n;
        for (int i = 0; sortedOk && i < n; i++) {
            sortedOk = sortedCounted.get(i).value == expected[i];
        }
        boolean ok = sortedOk && used < 5 * n * (Math.log(k + 1) / Math.log(2)) + 10 * n && used < fullSortBound / 2;
        check(number, ok, "N = " + n + ", k = " + k + ": " + used + " comparisons, well under the ~"
                + (long) fullSortBound + " an N log N sort needs");

        number++;
        List<String> words = sortKSorted(Arrays.asList("b", "a", "d", "c"), 1);
        check(number, words.equals(List.of("a", "b", "c", "d")) && sortKSorted(new int[]{2, 1}, Integer.MAX_VALUE)[0] == 1,
                "generic overload sorts strings, and a huge k does not overflow | Got: " + words);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
