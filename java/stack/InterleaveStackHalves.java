/*
 * This problem was asked by Google.
 *
 * Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
 *
 * Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
 *
 * For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
 *
 * Hint: Try working backwards from the end state.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.List;
import java.util.Random;

public final class InterleaveStackHalves {

    private InterleaveStackHalves() {
    }

    /** The only operations the algorithm may use on the stack: push, pop and size. */
    public interface Stack<T> {
        void push(T item);

        T pop();

        int size();
    }

    /**
     * Interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5 on top. The only
     * operations used are push, pop and size on the stack, plus enqueue and dequeue on one helper queue. Working
     * backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen in the order
     * s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is left.
     * <ol>
     * <li>Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
     * s(n-1), ..., s1, s0.</li>
     * <li>Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
     * rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue it
     * and push it; the front is then the next element of the old top end: dequeue it and push it (if any is
     * left).</li>
     * </ol>
     * For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
     * stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
     * operations, with no memory besides the one queue.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n) for the queue (the stack itself is reused)
     */
    public static <T> void interleaveStack(Stack<T> stack) {
        Deque<T> queue = new ArrayDeque<>();           // used only as a queue: addLast = enqueue, pollFirst = dequeue
        while (stack.size() > 0) {
            queue.addLast(stack.pop());
        }
        while (!queue.isEmpty()) {
            for (int i = queue.size() - 1; i > 0; i--) {   // bring the back element to the front
                queue.addLast(queue.pollFirst());
            }
            stack.push(queue.pollFirst());
            if (!queue.isEmpty()) {
                stack.push(queue.pollFirst());
            }
        }
    }

    /** Convenience overload for a {@link Deque} used as a stack (top = first element: push/pop work at the head). */
    public static <T> void interleaveStack(Deque<T> stack) {
        interleaveStack(new Stack<T>() {
            @Override
            public void push(T item) {
                stack.push(item);
            }

            @Override
            public T pop() {
                return stack.pop();
            }

            @Override
            public int size() {
                return stack.size();
            }
        });
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Builds a stack from bottom-to-top items (the last item ends up on top). */
    @SafeVarargs
    private static <T> Deque<T> stackOf(T... bottomToTop) {
        Deque<T> stack = new ArrayDeque<>();
        for (T item : bottomToTop) {
            stack.push(item);
        }
        return stack;
    }

    /** The stack's contents read bottom to top. */
    private static <T> List<T> bottomToTop(Deque<T> stack) {
        List<T> items = new ArrayList<>(stack);        // iteration runs top to bottom
        Collections.reverse(items);
        return items;
    }

    /** A stack that offers only push, pop and size (nothing else can even be called on it). */
    private static final class StackOnly<T> implements Stack<T> {
        private final List<T> items = new ArrayList<>();

        @Override
        public void push(T item) {
            items.add(item);
        }

        @Override
        public T pop() {
            return items.remove(items.size() - 1);
        }

        @Override
        public int size() {
            return items.size();
        }
    }

    public static void main(String[] args) {
        Deque<Integer> stack = stackOf(1, 2, 3, 4, 5);
        interleaveStack(stack);
        check(1, bottomToTop(stack).equals(List.of(1, 5, 2, 4, 3)), "prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: "
                + bottomToTop(stack));

        stack = stackOf(1, 2, 3, 4);
        interleaveStack(stack);
        check(2, bottomToTop(stack).equals(List.of(1, 4, 2, 3)), "prompt example, even length | Expected: [1, 4, 2, 3], Got: "
                + bottomToTop(stack));

        List<List<String>> inputs = List.of(List.of(), List.of("7"), List.of("1", "2"), List.of("1", "2", "3"),
                List.of("1", "2", "3", "4", "5", "6"), List.of("a", "b", "c", "d", "e", "f", "g"));
        List<List<String>> expecteds = List.of(List.of(), List.of("7"), List.of("1", "2"), List.of("1", "3", "2"),
                List.of("1", "6", "2", "5", "3", "4"), List.of("a", "g", "b", "f", "c", "e", "d"));
        int number = 2;
        for (int i = 0; i < inputs.size(); i++) {
            number++;
            Deque<String> strings = new ArrayDeque<>();
            for (String item : inputs.get(i)) {
                strings.push(item);
            }
            interleaveStack(strings);
            check(number, bottomToTop(strings).equals(expecteds.get(i)), inputs.get(i) + " | Expected: " + expecteds.get(i)
                    + ", Got: " + bottomToTop(strings));
        }

        number++;
        StackOnly<Integer> restricted = new StackOnly<>();
        for (int value = 1; value <= 5; value++) {
            restricted.push(value);
        }
        interleaveStack(restricted);
        List<Integer> popped = new ArrayList<>();
        while (restricted.size() > 0) {
            popped.add(restricted.pop());
        }
        check(number, popped.equals(List.of(3, 4, 2, 5, 1)), "the algorithm runs on a stack that only offers push, pop and "
                + "size (nothing else is available) | Popped: " + popped);

        number++;
        Random rng = new Random(573);
        List<List<Integer>> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            int n = rng.nextInt(26);
            List<Integer> items = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                items.add(rng.nextInt(100));
            }
            List<Integer> expected = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                expected.add(i % 2 == 0 ? items.get(i / 2) : items.get(n - 1 - i / 2));
            }
            Deque<Integer> s = new ArrayDeque<>();
            for (int item : items) {
                s.push(item);
            }
            interleaveStack(s);
            if (!bottomToTop(s).equals(expected)) {
                bad.add(items);
            }
        }
        check(number, bad.isEmpty(), "500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        number++;
        Deque<Integer> big = new ArrayDeque<>();
        for (int i = 0; i < 300; i++) {
            big.push(i);
        }
        Deque<Integer> same = big;
        interleaveStack(big);
        List<Integer> sorted = new ArrayList<>(bottomToTop(big));
        Collections.sort(sorted);
        List<Integer> everyOnce = new ArrayList<>();
        for (int i = 0; i < 300; i++) {
            everyOnce.add(i);
        }
        check(number, big == same && sorted.equals(everyOnce), "it works in place on the same stack object and keeps every "
                + "element once");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
