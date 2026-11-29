/*
 * This problem was asked by Amazon.
 *
 * Implement a stack that has the following methods:
 *
 * push(val), which pushes an element onto the stack
 * pop(), which pops off and returns the topmost element of the stack. If
 *     there are no elements in the stack, then it should throw an error or
 *     return null.
 * max(), which returns the maximum value in the stack currently. If there
 *     are no elements in the stack, then it should throw an error or return
 *     null.
 *
 * Each method should run in constant time.
 */

import java.util.ArrayList;
import java.util.List;

/**
 * A stack with O(1) push, pop and max. Elements must be mutually comparable and non-null. Like the Python
 * original, {@link #pop()} and {@link #max()} return null on an empty stack.
 */
public class MaxStack<T extends Comparable<? super T>> {

    private final List<T> stack = new ArrayList<>();
    // Parallel stack: maxStack.get(i) is the max of stack[0..i], so its top is always the current overall max
    // without ever rescanning.
    private final List<T> maxStack = new ArrayList<>();

    /**
     * Pushes val; the parallel stack records the larger of val and the previous maximum.
     *
     * <p>Time Complexity: O(1) amortized
     */
    public void push(T val) {
        stack.add(val);
        T currentMax = val;
        if (!maxStack.isEmpty()) {
            T previous = maxStack.get(maxStack.size() - 1);
            if (previous.compareTo(val) > 0) {
                currentMax = previous;
            }
        }
        maxStack.add(currentMax);
    }

    /**
     * Removes and returns the top element, or null if the stack is empty.
     *
     * <p>Time Complexity: O(1)
     */
    public T pop() {
        if (stack.isEmpty()) {
            return null;
        }
        maxStack.remove(maxStack.size() - 1);
        return stack.remove(stack.size() - 1);
    }

    /**
     * Returns the maximum element currently in the stack, or null if it is empty.
     *
     * <p>Time Complexity: O(1)
     */
    public T max() {
        if (maxStack.isEmpty()) {
            return null;
        }
        return maxStack.get(maxStack.size() - 1);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void checkEquals(int number, Integer result, Integer expected) {
        check(number, java.util.Objects.equals(result, expected), "Expected: " + expected + ", Got: " + result);
    }

    public static void main(String[] args) {
        MaxStack<Integer> stack = new MaxStack<>();

        checkEquals(1, stack.max(), null);          // empty stack

        stack.push(3);
        checkEquals(2, stack.max(), 3);

        stack.push(1);
        checkEquals(3, stack.max(), 3);

        stack.push(5);
        checkEquals(4, stack.max(), 5);

        checkEquals(5, stack.pop(), 5);
        checkEquals(6, stack.max(), 3);              // max reverts after popping the 5

        stack.push(5);
        stack.push(5);
        checkEquals(7, stack.max(), 5);
        checkEquals(8, stack.pop(), 5);
        checkEquals(9, stack.max(), 5);              // duplicate max still present

        checkEquals(10, stack.pop(), 5);
        checkEquals(11, stack.pop(), 1);
        checkEquals(12, stack.max(), 3);
        checkEquals(13, stack.pop(), 3);
        checkEquals(14, stack.pop(), null);          // popping an empty stack
        checkEquals(15, stack.max(), null);          // empty again

        if (failures > 0) {
            System.exit(1);
        }
    }
}
