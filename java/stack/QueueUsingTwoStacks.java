/*
 * This problem was asked by Apple.
 *
 * Implement a queue using two stacks. Recall that a queue is a FIFO
 * (first-in, first-out) data structure with the following methods:
 * enqueue, which inserts an element into the queue, and dequeue, which
 * removes it.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * {@code inStack} receives every enqueue in LIFO order. {@code outStack} serves dequeues in FIFO order; it is
 * refilled by reversing {@code inStack} onto it only when it runs dry. Each element is moved from inStack to
 * outStack at most once, so the amortized cost per operation is O(1) even though a single dequeue can
 * occasionally be O(n). Like the Python original, {@link #dequeue()} returns null on an empty queue.
 *
 * <p>Time Complexity: O(1) amortized per enqueue/dequeue
 * <p>Space Complexity: O(n)
 */
public class QueueUsingTwoStacks<T> {

    private final List<T> inStack = new ArrayList<>();
    private final List<T> outStack = new ArrayList<>();

    public void enqueue(T value) {
        inStack.add(value);
    }

    public T dequeue() {
        if (outStack.isEmpty()) {
            while (!inStack.isEmpty()) {
                outStack.add(inStack.remove(inStack.size() - 1));
            }
        }
        if (outStack.isEmpty()) {
            return null;
        }
        return outStack.remove(outStack.size() - 1);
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
        QueueUsingTwoStacks<Integer> q = new QueueUsingTwoStacks<>();

        // Interleaved enqueue/dequeue -- this is the shape that catches a broken "only refill when fully empty"
        // implementation, since outStack still holds items when 3 is enqueued.
        q.enqueue(1);
        q.enqueue(2);
        Integer result1 = q.dequeue();
        check(1, Integer.valueOf(1).equals(result1), "dequeue() after enqueue(1),enqueue(2) | Expected: 1, Got: " + result1);

        q.enqueue(3);
        Integer result2 = q.dequeue();
        Integer result3 = q.dequeue();
        check(2, Integer.valueOf(2).equals(result2), "dequeue() | Expected: 2, Got: " + result2);
        check(3, Integer.valueOf(3).equals(result3), "dequeue() | Expected: 3, Got: " + result3);

        // Queue is now empty.
        Integer result4 = q.dequeue();
        check(4, result4 == null, "dequeue() on empty queue | Expected: null, Got: " + result4);

        // Basic FIFO ordering over a longer run.
        QueueUsingTwoStacks<Integer> q2 = new QueueUsingTwoStacks<>();
        for (int v : new int[]{10, 20, 30, 40}) {
            q2.enqueue(v);
        }
        Integer[] results = new Integer[4];
        for (int i = 0; i < results.length; i++) {
            results[i] = q2.dequeue();
        }
        check(5, Arrays.equals(results, new Integer[]{10, 20, 30, 40}),
                "FIFO order | Expected: [10, 20, 30, 40], Got: " + Arrays.toString(results));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
