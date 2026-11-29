/*
 * This problem was asked by Two Sigma.
 *
 * Given two sorted iterators, merge it into one iterator.
 *
 * For example, given these two iterators:
 *
 * Iterator<Integer> foo = List.of(5, 10, 15).iterator();
 * Iterator<Integer> bar = List.of(3, 8, 9).iterator();
 *
 * You should be able to do:
 *
 * Iterator<Integer> merged = mergeIterators(foo, bar);
 * while (merged.hasNext()) {
 *     System.out.println(merged.next());
 * }
 *
 * // 3
 * // 5
 * // 8
 * // 9
 * // 10
 * // 15
 *
 * Bonus: Make it work without pulling in the contents of the iterators in memory.
 */

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Random;

public final class MergeSortedIterators {

    private MergeSortedIterators() {
    }

    /**
     * Returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer merge, with the
     * "pointers" being the iterators themselves). Each {@code next()} returns the smaller of the two heads and
     * advances only that iterator (on the following call), so the inputs are consumed lazily, one element at a
     * time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On equal heads the first
     * iterator's element comes first (stable). When one iterator ends, the rest of the other is passed through.
     * Nothing is read from either source until the result is first queried.
     *
     * <p>Time Complexity: O(n + m) total, O(1) per element produced
     * <p>Space Complexity: O(1)
     */
    public static <T extends Comparable<? super T>> Iterator<T> mergeIterators(Iterator<? extends T> first,
                                                                              Iterator<? extends T> second) {
        Objects.requireNonNull(first, "first");
        Objects.requireNonNull(second, "second");
        return new MergedIterator<>(first, second);
    }

    private static final class MergedIterator<T extends Comparable<? super T>> implements Iterator<T> {
        private final Iterator<? extends T> first;
        private final Iterator<? extends T> second;
        private T a;
        private T b;
        private boolean aLoaded;
        private boolean bLoaded;
        private boolean aDone;
        private boolean bDone;

        MergedIterator(Iterator<? extends T> first, Iterator<? extends T> second) {
            this.first = first;
            this.second = second;
        }

        /** Makes sure each head slot holds its next element, unless that source is exhausted. */
        private void fill() {
            if (!aLoaded && !aDone) {
                if (first.hasNext()) {
                    a = first.next();
                    aLoaded = true;
                } else {
                    aDone = true;
                }
            }
            if (!bLoaded && !bDone) {
                if (second.hasNext()) {
                    b = second.next();
                    bLoaded = true;
                } else {
                    bDone = true;
                }
            }
        }

        @Override
        public boolean hasNext() {
            fill();
            return aLoaded || bLoaded;
        }

        @Override
        public T next() {
            fill();
            T result;
            if (aLoaded && bLoaded) {
                if (b.compareTo(a) < 0) {
                    result = b;
                    b = null;
                    bLoaded = false;
                } else {
                    result = a;
                    a = null;
                    aLoaded = false;
                }
            } else if (aLoaded) {
                result = a;
                a = null;
                aLoaded = false;
            } else if (bLoaded) {
                result = b;
                b = null;
                bLoaded = false;
            } else {
                throw new NoSuchElementException();
            }
            return result;
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Equal when the numbers are equal; the tag only shows which source an element came from. */
    private record Tagged(int n, String tag) implements Comparable<Tagged> {
        @Override
        public int compareTo(Tagged other) {
            return Integer.compare(n, other.n);
        }
    }

    /** Lazy arithmetic progression start, start + step, ... below stop (stop = Integer.MAX_VALUE for "infinite"). */
    private static final class Range implements Iterator<Integer> {
        private final int step;
        private final int stop;
        private final int[] pulled;
        private int current;

        Range(int start, int stop, int step, int[] pulled) {
            this.current = start;
            this.stop = stop;
            this.step = step;
            this.pulled = pulled;
        }

        @Override
        public boolean hasNext() {
            return current < stop;
        }

        @Override
        public Integer next() {
            if (!hasNext()) {
                throw new NoSuchElementException();
            }
            if (pulled != null) {
                pulled[0]++;
            }
            int value = current;
            current += step;
            return value;
        }
    }

    private static <T> List<T> drain(Iterator<T> iterator) {
        List<T> out = new ArrayList<>();
        while (iterator.hasNext()) {
            out.add(iterator.next());
        }
        return out;
    }

    private static Iterator<Integer> it(Integer... values) {
        return List.of(values).iterator();
    }

    public static void main(String[] args) {
        List<Integer> promptResult = drain(MergeSortedIterators.<Integer>mergeIterators(it(5, 10, 15), it(3, 8, 9)));
        check(1, promptResult.equals(List.of(3, 5, 8, 9, 10, 15)), "prompt example | Got: " + promptResult);

        List<List<List<Integer>>> cases = List.of(
                List.of(List.of(), List.of(), List.of()),
                List.of(List.of(1), List.of(), List.of(1)),
                List.of(List.of(), List.of(2), List.of(2)),
                List.of(List.of(1, 2), List.of(3, 4), List.of(1, 2, 3, 4)),
                List.of(List.of(3, 4), List.of(1, 2), List.of(1, 2, 3, 4)),
                List.of(List.of(1, 1), List.of(1), List.of(1, 1, 1)),
                List.of(List.of(1, 3, 5, 7), List.of(2), List.of(1, 2, 3, 5, 7)),
                List.of(List.of(0, 0), List.of(-1, 0), List.of(-1, 0, 0, 0)));
        int number = 1;
        for (List<List<Integer>> c : cases) {
            number++;
            List<Integer> result = drain(MergeSortedIterators.<Integer>mergeIterators(c.get(0).iterator(),
                    c.get(1).iterator()));
            check(number, result.equals(c.get(2)), c.get(0) + " + " + c.get(1) + " | Expected: " + c.get(2)
                    + ", Got: " + result);
        }

        number++;
        Iterator<Integer> infinite = MergeSortedIterators.<Integer>mergeIterators(
                new Range(0, Integer.MAX_VALUE, 2, null), new Range(1, Integer.MAX_VALUE, 2, null));
        List<Integer> firstTen = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            firstTen.add(infinite.next());
        }
        check(number, firstTen.equals(List.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9)),
                "two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: " + firstTen);

        number++;
        int[] pulledA = {0};
        int[] pulledB = {0};
        Iterator<Integer> merged = MergeSortedIterators.<Integer>mergeIterators(new Range(0, 1000, 2, pulledA),
                new Range(1, 1000, 2, pulledB));
        List<Integer> taken = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            taken.add(merged.next());
        }
        int totalPulled = pulledA[0] + pulledB[0];
        check(number, taken.equals(List.of(0, 1, 2, 3, 4)) && totalPulled <= 7,
                "after taking 5 items only " + totalPulled + " source elements were read (nothing is loaded up front)");

        number++;
        List<Tagged> ties = drain(MergeSortedIterators.<Tagged>mergeIterators(
                List.of(new Tagged(1, "a"), new Tagged(2, "a")).iterator(),
                List.of(new Tagged(1, "b"), new Tagged(2, "b")).iterator()));
        List<Integer> keyed = drain(MergeSortedIterators.<Integer>mergeIterators(it(1, 2), it(1, 2)));
        check(number, keyed.equals(List.of(1, 1, 2, 2)) && ties.get(0).tag().equals("a")
                        && ties.get(1).tag().equals("b") && ties.get(2).tag().equals("a")
                        && ties.get(3).tag().equals("b"),
                "equal values keep the first iterator's element first (stable) | Got: " + ties);

        number++;
        Random rng = new Random(172);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            List<Integer> a = randomSorted(rng);
            List<Integer> b = randomSorted(rng);
            List<Integer> expected = new ArrayList<>(a);
            expected.addAll(b);
            expected.sort(null);
            if (!drain(MergeSortedIterators.<Integer>mergeIterators(a.iterator(), b.iterator())).equals(expected)) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random sorted inputs equal sorted(a + b) | Bad: " + bad);

        number++;
        List<String> words = drain(MergeSortedIterators.<String>mergeIterators(
                List.of("apple", "melon").iterator(), List.of("banana", "cherry", "zebra").iterator()));
        check(number, words.equals(List.of("apple", "banana", "cherry", "melon", "zebra")),
                "works for any comparable items, e.g. strings | Got: " + words);

        number++;
        int n = 300_000;
        Iterator<Integer> streamed = MergeSortedIterators.<Integer>mergeIterators(new Range(0, n, 2, null),
                new Range(1, n, 2, null));
        int total = 0;
        int previous = -1;
        boolean sortedStream = true;
        while (streamed.hasNext()) {
            int value = streamed.next();
            sortedStream &= value > previous;
            previous = value;
            total++;
        }
        check(number, total == n && sortedStream, n + " elements streamed through without building a list");

        // Extra (Java): an exhausted merge throws NoSuchElementException and null sources are rejected.
        number++;
        Iterator<Integer> small = MergeSortedIterators.<Integer>mergeIterators(it(1), it());
        small.next();
        boolean exhaustedThrows = false;
        try {
            small.next();
        } catch (NoSuchElementException e) {
            exhaustedThrows = true;
        }
        boolean nullRejected = false;
        try {
            MergeSortedIterators.<Integer>mergeIterators(null, it());
        } catch (NullPointerException e) {
            nullRejected = true;
        }
        check(number, exhaustedThrows && nullRejected && !small.hasNext(),
                "next() on an exhausted merge throws NoSuchElementException; null sources throw NullPointerException");

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static List<Integer> randomSorted(Random rng) {
        List<Integer> values = new ArrayList<>();
        int length = rng.nextInt(16);
        for (int i = 0; i < length; i++) {
            values.add(rng.nextInt(41) - 20);
        }
        values.sort(null);
        return values;
    }
}
