/*
 * This problem was asked by Google.
 *
 * Given an iterator with methods next() and hasNext(), create a wrapper
 * iterator, PeekableIterator (named PeekableInterface in the original prompt),
 * which also implements peek(). peek shows the next element that would be
 * returned on next().
 *
 * Here is the interface:
 *
 * public class PeekableIterator<T> {
 *     public PeekableIterator(Iterator<T> iterator) { }
 *     public T peek() { }
 *     public T next() { }
 *     public boolean hasNext() { }
 * }
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Wraps an iterator and buffers at most one element. peek() pulls the next element out of the underlying
 * iterator into the buffer (only if the buffer is empty) and returns it without consuming it; next() returns the
 * buffered element if there is one, otherwise reads straight from the underlying iterator. Repeated peek() calls
 * therefore return the same value and never advance the iteration.
 *
 * <p>peek() and next() throw {@link NoSuchElementException} (the Python StopIteration) when the iterator is
 * exhausted. A private sentinel marks "buffer empty", so null elements are handled correctly.
 *
 * <p>Time Complexity: O(1) per operation
 * <p>Space Complexity: O(1)
 */
public class PeekableIterator<T> implements Iterator<T> {

    private static final Object EMPTY = new Object();

    private final Iterator<T> iterator;
    private Object buffer = EMPTY;

    public PeekableIterator(Iterator<T> iterator) {
        this.iterator = iterator;
    }

    /** Returns the element next() would return, without consuming it. */
    @SuppressWarnings("unchecked")
    public T peek() {
        if (buffer == EMPTY) {
            buffer = iterator.next();
        }
        return (T) buffer;
    }

    @Override
    @SuppressWarnings("unchecked")
    public T next() {
        if (buffer != EMPTY) {
            T value = (T) buffer;
            buffer = EMPTY;
            return value;
        }
        return iterator.next();
    }

    @Override
    public boolean hasNext() {
        return buffer != EMPTY || iterator.hasNext();
    }

    // --- Test Suite ---

    /** The underlying iterator the prompt assumes: next() and hasNext(). */
    static final class ListIterator<E> implements Iterator<E> {
        private final List<E> items;
        private int position = 0;

        ListIterator(List<E> items) {
            this.items = new ArrayList<>(items);
        }

        @Override
        public boolean hasNext() {
            return position < items.size();
        }

        @Override
        public E next() {
            if (!hasNext()) {
                throw new NoSuchElementException();
            }
            return items.get(position++);
        }
    }

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        PeekableIterator<Integer> p = new PeekableIterator<>(new ListIterator<>(List.of(1, 2, 3)));

        // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
        // advances on peek().
        List<Integer> sequence = new ArrayList<>();
        sequence.add(p.peek());
        sequence.add(p.peek());
        sequence.add(p.next());
        sequence.add(p.peek());
        sequence.add(p.next());
        check(1, sequence.equals(List.of(1, 1, 1, 2, 2)),
                "peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: " + sequence);

        check(2, p.hasNext() && p.next() == 3, "last element still available");
        check(3, !p.hasNext(), "hasNext false once exhausted");

        try {
            p.peek();
            check(4, false, "peek() when exhausted | Expected: NoSuchElementException, Got: no exception");
        } catch (NoSuchElementException e) {
            check(4, true, "peek() when exhausted throws NoSuchElementException");
        }
        try {
            p.next();
            check(5, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
        } catch (NoSuchElementException e) {
            check(5, true, "next() when exhausted throws NoSuchElementException");
        }

        PeekableIterator<Integer> q = new PeekableIterator<>(new ListIterator<>(List.of(10, 20)));
        boolean ok = q.hasNext() && q.peek() == 10 && q.hasNext() && q.next() == 10;
        check(6, ok, "hasNext is true with a peeked element buffered");

        // peek of the final element, then hasNext must still be true until consumed.
        q.peek();
        ok = q.hasNext() && q.next() == 20 && !q.hasNext();
        check(7, ok, "final element peeked, then consumed");

        PeekableIterator<Integer> r = new PeekableIterator<>(new ListIterator<>(List.<Integer>of()));
        check(8, !r.hasNext(), "empty iterator");

        PeekableIterator<Integer> s = new PeekableIterator<>(new ListIterator<>(Arrays.asList(null, 0)));
        List<Integer> seen = new ArrayList<>();
        seen.add(s.peek());
        seen.add(s.next());
        seen.add(s.peek());
        seen.add(s.next());
        check(9, seen.equals(Arrays.asList(null, null, 0, 0)) && !s.hasNext(),
                "null and 0 elements are not mistaken for 'empty' | Got: " + seen);

        // Extra Java case: a peeked element is not lost when the iterator is used as a java.util.Iterator.
        PeekableIterator<String> words = new PeekableIterator<>(List.of("a", "b", "c").iterator());
        words.peek();
        StringBuilder joined = new StringBuilder();
        while (words.hasNext()) {
            joined.append(words.next());
        }
        check(10, joined.toString().equals("abc"), "wrapping a java.util.Iterator after a peek still yields every element | Got: " + joined);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
