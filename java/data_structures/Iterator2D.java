/*
 * This problem was asked by Uber.
 *
 * Implement a 2D iterator class. It will be initialized with an array of
 * arrays, and should implement the following methods:
 *
 * next(): returns the next element in the array of arrays. If there are no
 * more elements, raise an exception.
 * hasNext(): returns whether or not the iterator still has elements left.
 * For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
 * next() repeatedly should output 1, 2, 3, 4, 5, 6.
 *
 * Do not use flatten or otherwise clone the arrays. Some of the arrays can
 * be empty
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Holds a reference to the original list of lists plus two cursors: which row we're in and which column inside
 * it. Nothing is copied or flattened -- elements are read straight from the caller's lists when asked for -- so
 * changes the caller makes before the cursor reaches a row are visible.
 *
 * <p>{@code advance} moves the cursors forward past any exhausted or empty rows, leaving them on a real element
 * (or past the last row). hasNext() and next() both call it, so empty rows anywhere (leading, trailing,
 * consecutive) are skipped.
 *
 * <p>next() throws {@link NoSuchElementException} (the Python StopIteration) when nothing is left. The class
 * implements {@link Iterator}, so it also works in generic iterator code.
 *
 * <p>Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
 * <p>Space Complexity: O(1)
 */
public class Iterator2D<T> implements Iterator<T> {

    private final List<? extends List<? extends T>> arrays;
    private int row = 0;
    private int col = 0;

    public Iterator2D(List<? extends List<? extends T>> arrays) {
        this.arrays = arrays;
    }

    private void advance() {
        while (row < arrays.size() && col >= arrays.get(row).size()) {
            row++;
            col = 0;
        }
    }

    @Override
    public boolean hasNext() {
        advance();
        return row < arrays.size();
    }

    @Override
    public T next() {
        if (!hasNext()) {
            throw new NoSuchElementException("no more elements");
        }
        T value = arrays.get(row).get(col);
        col++;
        return value;
    }

    /** Collects everything the iterator still holds, in order. */
    public static <T> List<T> drain(Iterator2D<T> iterator) {
        List<T> values = new ArrayList<>();
        while (iterator.hasNext()) {
            values.add(iterator.next());
        }
        return values;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    @SafeVarargs
    private static <T> List<List<T>> rows(List<T>... rows) {
        List<List<T>> result = new ArrayList<>();
        for (List<T> row : rows) {
            result.add(row);
        }
        return result;
    }

    public static void main(String[] args) {
        List<Integer> result = drain(new Iterator2D<>(rows(List.of(1, 2), List.of(3), List.<Integer>of(), List.of(4, 5, 6))));
        check(1, result.equals(List.of(1, 2, 3, 4, 5, 6)), "prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: " + result);

        // Leading, trailing and consecutive empty rows.
        result = drain(new Iterator2D<>(rows(List.<Integer>of(), List.of(1), List.<Integer>of(), List.<Integer>of(),
                List.of(2), List.<Integer>of())));
        check(2, result.equals(List.of(1, 2)), "leading/trailing/consecutive empty rows | Expected: [1, 2], Got: " + result);

        check(3, drain(new Iterator2D<Integer>(new ArrayList<List<Integer>>())).isEmpty(), "no rows at all");
        check(4, drain(new Iterator2D<>(rows(List.<Integer>of(), List.<Integer>of(), List.<Integer>of()))).isEmpty(),
                "only empty rows");

        // Interleaving hasNext/next, and calling hasNext repeatedly, must not skip elements.
        Iterator2D<Integer> it = new Iterator2D<>(rows(List.of(1), List.<Integer>of(), List.of(2, 3)));
        List<Object> seen = new ArrayList<>();
        seen.add(it.hasNext());
        seen.add(it.hasNext());
        seen.add(it.next());
        seen.add(it.hasNext());
        seen.add(it.next());
        seen.add(it.next());
        seen.add(it.hasNext());
        check(5, seen.equals(List.of(true, true, 1, true, 2, 3, false)), "repeated hasNext is idempotent | Got: " + seen);

        Iterator2D<Integer> single = new Iterator2D<>(rows(List.of(7)));
        single.next();
        try {
            single.next();
            check(6, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
        } catch (NoSuchElementException e) {
            check(6, true, "next() when exhausted throws NoSuchElementException");
        }

        // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
        // show up. A flattening implementation would have snapshotted the data in the constructor.
        List<List<Integer>> arrays = new ArrayList<>();
        arrays.add(new ArrayList<>(List.of(1)));
        arrays.add(new ArrayList<>(List.of(2)));
        Iterator2D<Integer> lazy = new Iterator2D<>(arrays);
        arrays.get(1).add(3);
        arrays.add(new ArrayList<>(List.of(4)));
        result = drain(lazy);
        check(7, result.equals(List.of(1, 2, 3, 4)),
                "reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: " + result);

        // Falsy-like elements (0, false, empty string and null) are real elements.
        List<Object> falsy = drain(new Iterator2D<>(rows(Arrays.<Object>asList(0, null), Arrays.<Object>asList(false, ""))));
        check(8, falsy.equals(Arrays.<Object>asList(0, null, false, "")), "falsy values (0, null, false, \"\") are returned | Got: " + falsy);

        // Extra Java cases: use as a plain java.util.Iterator, and a very large input with many empty rows.
        Iterator<Integer> asIterator = new Iterator2D<>(rows(List.of(1, 2), List.<Integer>of(), List.of(3)));
        int sum = 0;
        while (asIterator.hasNext()) {
            sum += asIterator.next();
        }
        check(9, sum == 6, "works through the java.util.Iterator interface | Sum: " + sum);

        List<List<Integer>> large = new ArrayList<>();
        for (int i = 0; i < 100_000; i++) {
            large.add(i % 1000 == 999 ? List.of(i) : List.<Integer>of());
        }
        List<Integer> largeResult = drain(new Iterator2D<>(large));
        check(10, largeResult.size() == 100 && largeResult.get(0) == 999 && largeResult.get(99) == 99_999,
                "100000 rows (mostly empty) are skipped iteratively | Got size: " + largeResult.size());

        if (failures > 0) {
            System.exit(1);
        }
    }
}
