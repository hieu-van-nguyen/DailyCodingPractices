/*
 * This problem was asked by Amazon.
 *
 * Implement a stack API using only a heap. A stack implements the
 * following methods:
 *
 * push(item), which adds an element to the stack
 * pop(), which removes and returns the most recently added element (or
 * throws an error if there is nothing on the stack)
 * Recall that a heap has the following operations:
 *
 * push(item), which adds a new key to the heap
 * pop(), which removes and returns the max value of the heap
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.PriorityQueue;
import java.util.Random;

public final class StackUsingHeap {

    private StackUsingHeap() {
    }

    /**
     * The only structure the stack may use: push(item) and pop() returning the maximum. It is a thin wrapper over
     * a {@link PriorityQueue} with a reversed comparator (Java's PriorityQueue is a min-heap by default). The
     * heap holds plain {@code long} keys.
     */
    public static final class MaxHeap {
        private final PriorityQueue<Long> data = new PriorityQueue<>(java.util.Comparator.reverseOrder());

        public void push(long item) {
            data.add(item);
        }

        /** Removes and returns the maximum; throws NoSuchElementException when empty. */
        public long pop() {
            Long top = data.poll();
            if (top == null) {
                throw new NoSuchElementException("pop from empty heap");
            }
            return top;
        }

        public int size() {
            return data.size();
        }
    }

    /**
     * "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
     * sequence number and the heap is ordered by that number: the newest push always has the largest number and
     * therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
     * key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
     * arbitrary, even non-comparable (or null) values.
     *
     * <p>pop() on an empty stack throws {@link NoSuchElementException} (Python: IndexError).
     *
     * <p>Time Complexity: O(log n) per push/pop
     * <p>Space Complexity: O(n)
     */
    public static final class HeapStack<T> {
        private final MaxHeap heap = new MaxHeap();
        private final Map<Long, T> values = new HashMap<>();
        private long counter = 0;

        public void push(T item) {
            counter++;
            values.put(counter, item);
            heap.push(counter);
        }

        public T pop() {
            if (heap.size() == 0) {
                throw new NoSuchElementException("pop from empty stack");
            }
            long key = heap.pop();
            return values.remove(key);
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

    public static void main(String[] args) {
        HeapStack<String> s = new HeapStack<>();
        s.push("a");
        s.push("b");
        s.push("c");
        List<String> got = new ArrayList<>(List.of(s.pop(), s.pop(), s.pop()));
        check(1, got.equals(List.of("c", "b", "a")), "LIFO order | Expected: [c, b, a], Got: " + got);

        // Interleaved push/pop is the shape that catches an implementation that only works for
        // push-all-then-pop-all.
        HeapStack<Integer> t = new HeapStack<>();
        t.push(1);
        t.push(2);
        int first = t.pop();
        t.push(3);
        t.push(4);
        List<Integer> rest = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            rest.add(t.pop());
        }
        check(2, first == 2 && rest.equals(List.of(4, 3, 1)),
                "interleaved push/pop | Expected: 2 then [4, 3, 1], Got: " + first + " then " + rest);

        // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
        // values would get this wrong).
        HeapStack<Integer> u = new HeapStack<>();
        for (int value : new int[]{50, 10, 99, 1}) {
            u.push(value);
        }
        List<Integer> gotU = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            gotU.add(u.pop());
        }
        check(3, gotU.equals(List.of(1, 99, 10, 50)),
                "order follows arrival, not value | Expected: [1, 99, 10, 50], Got: " + gotU);

        // Duplicates.
        HeapStack<String> v = new HeapStack<>();
        v.push("x");
        v.push("x");
        check(4, "x".equals(v.pop()) && "x".equals(v.pop()), "duplicate values both returned");

        boolean threw = false;
        try {
            new HeapStack<Integer>().pop();
        } catch (NoSuchElementException e) {
            threw = true;
        }
        check(5, threw, "pop on empty throws NoSuchElementException");

        // Emptying the stack and reusing it.
        HeapStack<Integer> w = new HeapStack<>();
        w.push(1);
        w.pop();
        boolean emptied = false;
        try {
            w.pop();
        } catch (NoSuchElementException e) {
            emptied = true;
        }
        w.push(7);
        check(6, emptied && w.pop() == 7, "pop after emptying throws, and the stack is reusable after being emptied");

        // Arbitrary (non-numeric, non-comparable) values work, including null.
        HeapStack<Object> x = new HeapStack<>();
        Map<String, Integer> map = new HashMap<>();
        map.put("k", 1);
        x.push(map);
        x.push(null);
        check(7, x.pop() == null && map.equals(x.pop()), "non-comparable values (map, null)");

        // Larger run against a plain list used as a reference stack.
        Random rng = new Random(3);
        HeapStack<Integer> heapStack = new HeapStack<>();
        List<Integer> reference = new ArrayList<>();
        boolean ok = true;
        for (int step = 0; step < 500; step++) {
            if (!reference.isEmpty() && rng.nextDouble() < 0.45) {
                ok = ok && heapStack.pop().equals(reference.remove(reference.size() - 1));
            } else {
                int value = rng.nextInt(1001);
                heapStack.push(value);
                reference.add(value);
            }
        }
        check(8, ok, "500 seeded random operations agree with a plain list stack");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
