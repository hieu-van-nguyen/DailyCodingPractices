/*
 * This problem was asked by Microsoft.
 *
 * Implement 3 stacks using a single list:
 *
 * class Stack {
 *     private final List<T> list = new ArrayList<>();
 *
 *     public T pop(int stackNumber);
 *
 *     public void push(T item, int stackNumber);
 * }
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Interleaved layout: stack k (0, 1 or 2) stores its i-th element at index 3 * i + k of the single backing
 * list. Each stack's elements are therefore in their own residue class mod 3, so the stacks can never overlap,
 * and each push/pop only touches the end of its own slice.
 *
 * <p>Because the list is contiguous, a shorter stack leaves unused slots ("holes", stored as null) behind a
 * longer one; {@code sizes} tracks each stack's real length so holes are never read. Trailing holes are
 * trimmed after a pop so the list shrinks when the top of the layout empties.
 *
 * <p>pop() on an empty stack throws {@link NoSuchElementException}; stack numbers outside 0..2 throw
 * {@link IllegalArgumentException}. Null items may be stored and are returned unchanged.
 *
 * <p>Time Complexity: O(1) amortized for both operations
 * <p>Space Complexity: O(3 * max stack size) -- the price of interleaving when one stack grows much larger
 * than the others
 */
public class ThreeStacksOneList<T> {

    private final List<T> list = new ArrayList<>();
    private final int[] sizes = {0, 0, 0};

    /** Read-only view of the single backing list (including holes as null). */
    public List<T> backingList() {
        return java.util.Collections.unmodifiableList(list);
    }

    private static void checkStackNumber(int stackNumber) {
        if (stackNumber < 0 || stackNumber > 2) {
            throw new IllegalArgumentException("stackNumber must be 0, 1 or 2");
        }
    }

    public void push(T item, int stackNumber) {
        checkStackNumber(stackNumber);
        int index = 3 * sizes[stackNumber] + stackNumber;
        while (list.size() <= index) {
            list.add(null);
        }
        list.set(index, item);
        sizes[stackNumber]++;
    }

    public T pop(int stackNumber) {
        checkStackNumber(stackNumber);
        if (sizes[stackNumber] == 0) {
            throw new NoSuchElementException("pop from empty stack " + stackNumber);
        }
        sizes[stackNumber]--;
        int index = 3 * sizes[stackNumber] + stackNumber;
        T item = list.get(index);
        list.set(index, null);
        int liveEnd = liveEnd();
        while (list.size() > liveEnd) {
            list.remove(list.size() - 1);
        }
        return item;
    }

    /** Smallest list length that still covers every live element. */
    private int liveEnd() {
        int end = 0;
        for (int k = 0; k < 3; k++) {
            if (sizes[k] > 0) {
                end = Math.max(end, 3 * sizes[k] - 3 + k + 1);
            }
        }
        return end;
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
        ThreeStacksOneList<String> s = new ThreeStacksOneList<>();
        s.push("a1", 0);
        s.push("b1", 1);
        s.push("c1", 2);
        s.push("a2", 0);
        s.push("a3", 0);
        s.push("b2", 1);

        List<String> got = new ArrayList<>(Arrays.asList(s.pop(0), s.pop(1), s.pop(2), s.pop(0), s.pop(1), s.pop(0)));
        List<String> expected = Arrays.asList("a3", "b2", "c1", "a2", "b1", "a1");
        check(1, got.equals(expected), "interleaved pushes, per-stack LIFO order | Expected: " + expected + ", Got: " + got);

        ThreeStacksOneList<Integer> t = new ThreeStacksOneList<>();
        t.push(1, 0);
        t.push(2, 1);
        t.push(3, 2);
        check(2, t.backingList().equals(Arrays.asList(1, 2, 3)), "one backing list holds all three | Got: " + t.backingList());

        t.push(4, 0);
        t.push(5, 0);
        boolean ok = t.pop(1) == 2 && t.pop(0) == 5 && t.pop(0) == 4 && t.pop(0) == 1 && t.pop(2) == 3;
        check(3, ok, "stacks are independent: popping one doesn't disturb the others");
        check(4, t.backingList().isEmpty(), "list shrinks back to empty | Got: " + t.backingList());

        ThreeStacksOneList<Object> u = new ThreeStacksOneList<>();
        for (int i = 0; i < 5; i++) {
            u.push(i, 1);
        }
        u.push("x", 0);
        ok = true;
        for (int i = 4; i >= 0; i--) {
            ok &= u.pop(1).equals(i);
        }
        ok &= u.pop(0).equals("x");
        check(5, ok, "one deep stack beside shallow ones");

        boolean threw = false;
        try {
            new ThreeStacksOneList<Integer>().pop(0);
        } catch (NoSuchElementException e) {
            threw = true;
        }
        check(6, threw, "pop from empty raises NoSuchElementException");

        threw = false;
        try {
            new ThreeStacksOneList<Integer>().push(1, 3);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(7, threw, "bad stack number raises IllegalArgumentException");

        ThreeStacksOneList<Object> v = new ThreeStacksOneList<>();
        v.push(null, 0);
        v.push(null, 0);
        ok = v.pop(0) == null && v.pop(0) == null;
        check(8, ok, "null values are stored and returned, not mistaken for holes");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
