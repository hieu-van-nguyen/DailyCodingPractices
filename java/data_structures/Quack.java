/*
 * This problem was asked by Google.
 *
 * A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
 *
 * push(x): add a new item x to the left end of the list
 * pop(): remove and return the item on the left end of the list
 * pull(): remove the item on the right end of the list.
 * Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;

/**
 * Read as a list from left to right, the quack is: left stack (top = left end), then right stack
 * (bottom -> top = left -> right). push and pop work on the left stack, pull on the right stack, so each is O(1)
 * while its stack has items. When one side runs dry, the third (helper) stack lets us rebalance using only stack
 * moves (pop one, push onto another) and a few integer counters (O(1) extra memory): all the items are on the
 * other stack, and we deal the half of them nearest the empty end across to the empty stack, lifting the other
 * half out of the way onto the helper and back. After that both sides hold about half, so at least n/2 cheap
 * operations must happen before the next rebalance of that size: the O(n) rebalance is paid for by those
 * operations, giving O(1) amortised cost (potential = | left size - right size |). The helper is empty between
 * operations.
 *
 * <p>pull returns the removed item too (the prompt only says to remove it). pop or pull on an empty quack throws
 * {@link NoSuchElementException} (the Python IndexError). Items may be null (the stacks are ArrayLists used only
 * at their end).
 *
 * <p>Time Complexity: O(1) amortised for push, pop and pull
 * <p>Space Complexity: O(n) for the items, O(1) beyond the three stacks
 */
public class Quack<T> {

    private final List<T> left = new ArrayList<>();
    private final List<T> right = new ArrayList<>();
    private final List<T> helper = new ArrayList<>();
    private long moves = 0;                 // element transfers, to measure the amortised cost

    private void move(List<T> source, List<T> target) {
        target.add(source.remove(source.size() - 1));
        moves++;
    }

    /** Adds a new item to the left end of the list. */
    public void push(T item) {
        left.add(item);
    }

    /** Removes and returns the item on the left end of the list. */
    public T pop() {
        if (left.isEmpty()) {
            if (right.isEmpty()) {
                throw new NoSuchElementException("pop from an empty quack");
            }
            rebalance(right, left);
        }
        return left.remove(left.size() - 1);
    }

    /** Removes and returns the item on the right end of the list. */
    public T pull() {
        if (right.isEmpty()) {
            if (left.isEmpty()) {
                throw new NoSuchElementException("pull from an empty quack");
            }
            rebalance(left, right);
        }
        return right.remove(right.size() - 1);
    }

    /**
     * Move the half of {@code full} that is nearest to the empty side onto {@code empty}, keeping the order of
     * everything. In {@code full} that half is the BOTTOM part, because the empty side's end of the list is at
     * the bottom of the full stack.
     */
    private void rebalance(List<T> full, List<T> empty) {
        int n = full.size();
        int keepTop = n / 2;                            // items staying in `full` (the far half)
        for (int i = 0; i < keepTop; i++) {
            move(full, helper);                         // lift the far half out of the way
        }
        while (!full.isEmpty()) {
            move(full, empty);                          // deal the near half across (this reverses it, as needed)
        }
        while (!helper.isEmpty()) {
            move(helper, full);                         // put the far half back, order restored
        }
    }

    /** Number of items. */
    public int size() {
        return left.size() + right.size();
    }

    /** Number of element transfers between stacks so far (for measuring the amortised cost). */
    public long moves() {
        return moves;
    }

    /** For tests: the helper stack must be empty between operations. */
    public boolean helperIsEmpty() {
        return helper.isEmpty();
    }

    /** Left to right (for inspection and tests). */
    public List<T> toList() {
        List<T> result = new ArrayList<>(left);
        Collections.reverse(result);
        result.addAll(right);
        return result;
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
        Quack<Integer> quack = new Quack<>();
        for (int value = 1; value <= 4; value++) {
            quack.push(value);                          // list is now 4 3 2 1 (left to right)
        }
        boolean ok = quack.toList().equals(List.of(4, 3, 2, 1)) && quack.pop() == 4 && quack.pull() == 1
                && quack.toList().equals(List.of(3, 2));
        check(1, ok, "push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: " + quack.toList());

        quack = new Quack<>();
        ok = quack.size() == 0;
        try {
            quack.pop();
            ok = false;
        } catch (NoSuchElementException e) {
            // expected
        }
        try {
            quack.pull();
            ok = false;
        } catch (NoSuchElementException e) {
            // expected
        }
        check(2, ok, "pop and pull on an empty quack throw NoSuchElementException");

        quack = new Quack<>();
        for (int value = 1; value <= 7; value++) {
            quack.push(value);
        }
        List<Integer> pulled = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            pulled.add(quack.pull());
        }
        check(3, pulled.equals(List.of(1, 2, 3, 4, 5, 6, 7)) && quack.size() == 0,
                "pulling everything returns the oldest first (queue behaviour) | Got: " + pulled);

        quack = new Quack<>();
        for (int value = 1; value <= 7; value++) {
            quack.push(value);
        }
        List<Integer> popped = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            popped.add(quack.pop());
        }
        check(4, popped.equals(List.of(7, 6, 5, 4, 3, 2, 1)),
                "popping everything returns the newest first (stack behaviour) | Got: " + popped);

        int testNumber = 4;
        int[][] configs = {{167, 1, 1, 1}, {168, 3, 1, 1}, {169, 1, 3, 1}, {170, 1, 1, 3}};
        for (int[] config : configs) {
            testNumber++;
            Random rng = new Random(config[0]);
            int total = config[1] + config[2] + config[3];
            Quack<Integer> subject = new Quack<>();
            Deque<Integer> oracle = new ArrayDeque<>();
            String bad = null;
            for (int step = 0; step < 5000; step++) {
                int roll = rng.nextInt(total);
                int action = roll < config[1] ? 0 : roll < config[1] + config[2] ? 1 : 2;   // push, pop, pull
                if (action == 0) {
                    subject.push(step);
                    oracle.addFirst(step);
                } else if (oracle.isEmpty()) {
                    continue;
                } else if (action == 1) {
                    if (!subject.pop().equals(oracle.pollFirst())) {
                        bad = "pop mismatch at step " + step;
                        break;
                    }
                } else {
                    if (!subject.pull().equals(oracle.pollLast())) {
                        bad = "pull mismatch at step " + step;
                        break;
                    }
                }
                if (!subject.helperIsEmpty() || !subject.toList().equals(new ArrayList<>(oracle))) {
                    bad = "state mismatch or helper not empty at step " + step;
                    break;
                }
            }
            check(testNumber, bad == null, "5000 seeded random operations (weights push/pop/pull = " + config[1] + ", "
                    + config[2] + ", " + config[3] + ") match java.util.ArrayDeque; the helper stack is empty after "
                    + "every operation | " + (bad == null ? "" : bad));
        }

        testNumber++;
        Quack<Integer> measured = new Quack<>();
        long operations = 0;
        for (int value = 0; value < 20_000; value++) {
            measured.push(value);
            operations++;
        }
        for (int i = 0; i < 10_000; i++) {
            measured.pull();
            measured.pop();
            operations += 2;
        }
        check(testNumber, measured.moves() <= 4 * operations, "alternating pull and pop after 20000 pushes: "
                + measured.moves() + " element moves over " + operations + " operations (amortised under 4 per operation)");

        testNumber++;
        measured = new Quack<>();
        operations = 0;
        for (int value = 0; value < 1000; value++) {
            measured.push(value);
            operations++;
        }
        for (int i = 0; i < 200_000; i++) {             // a pull then a push, over and over, from a full queue-like state
            measured.pull();
            measured.push(0);
            operations += 2;
        }
        for (int i = 0; i < 200_000; i++) {             // then a pop and a pull alternating on the same quack
            measured.pop();
            measured.pull();
            measured.push(0);
            measured.push(0);
            operations += 4;
        }
        check(testNumber, measured.moves() <= 4 * operations, "repeated worst-case patterns stay amortised O(1): "
                + measured.moves() + " moves over " + operations + " operations");

        // Extra Java case: null items are ordinary items.
        testNumber++;
        Quack<String> withNulls = new Quack<>();
        withNulls.push(null);
        withNulls.push("x");
        withNulls.push(null);
        ok = withNulls.size() == 3 && withNulls.pull() == null && "x".equals(withNulls.pull()) && withNulls.pop() == null
                && withNulls.size() == 0;
        check(testNumber, ok, "null items are stored and returned like any other item");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
