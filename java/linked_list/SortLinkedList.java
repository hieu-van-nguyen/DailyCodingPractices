/*
 * This problem was asked by Google.
 *
 * Given a linked list, sort it in O(n log n) time and constant space.
 *
 * For example, the linked list 4 -> 1 -> -3 -> 99 should become
 * -3 -> 1 -> 4 -> 99
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class SortLinkedList {

    private SortLinkedList() {
    }

    /** Singly linked list node. */
    public static final class ListNode {
        public int val;
        public ListNode next;

        public ListNode(int val) {
            this(val, null);
        }

        public ListNode(int val, ListNode next) {
            this.val = val;
            this.next = next;
        }
    }

    /** Cuts the list after {@code size} nodes and returns the head of the rest. */
    private static ListNode split(ListNode head, int size) {
        for (int i = 0; i < size - 1; i++) {
            if (head == null) {
                break;
            }
            head = head.next;
        }
        if (head == null) {
            return null;
        }
        ListNode rest = head.next;
        head.next = null;
        return rest;
    }

    /** Merges sorted lists a and b onto {@code tail}; returns the new tail. */
    private static ListNode merge(ListNode a, ListNode b, ListNode tail) {
        while (a != null && b != null) {
            if (a.val <= b.val) {        // <= keeps equal values in their original order
                tail.next = a;
                a = a.next;
            } else {
                tail.next = b;
                b = b.next;
            }
            tail = tail.next;
        }
        tail.next = a != null ? a : b;
        while (tail.next != null) {
            tail = tail.next;
        }
        return tail;
    }

    /**
     * Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
     * length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
     * with genuinely O(1) extra space (a few pointers). The sort is stable, and nodes are relinked, not copied.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode sortList(ListNode head) {
        if (head == null || head.next == null) {
            return head;
        }

        int length = 0;
        ListNode node = head;
        while (node != null) {
            length++;
            node = node.next;
        }

        ListNode dummy = new ListNode(0, head);
        for (int size = 1; size < length; size *= 2) {
            ListNode current = dummy.next;
            ListNode tail = dummy;
            while (current != null) {
                ListNode left = current;
                ListNode right = split(left, size);
                current = split(right, size);
                tail = merge(left, right, tail);
            }
        }
        return dummy.next;
    }

    public static ListNode fromList(int[] values) {
        ListNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new ListNode(values[i], head);
        }
        return head;
    }

    public static List<Integer> toList(ListNode head) {
        List<Integer> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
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

    private static List<Integer> listOf(int... values) {
        List<Integer> result = new ArrayList<>();
        for (int v : values) {
            result.add(v);
        }
        return result;
    }

    public static void main(String[] args) {
        int[][] inputs = {
            {4, 1, -3, 99}, {}, {5}, {2, 1}, {1, 2, 3, 4, 5}, {5, 4, 3, 2, 1}, {3, 3, 1, 1, 2},
            {7, 3, 9, 1, 8, 2, 6},   // not a power-of-two length
        };
        int[][] expecteds = {
            {-3, 1, 4, 99}, {}, {5}, {1, 2}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 1, 2, 3, 3}, {1, 2, 3, 6, 7, 8, 9},
        };
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            List<Integer> result = toList(sortList(fromList(inputs[i])));
            check(number, result.equals(listOf(expecteds[i])), Arrays.toString(inputs[i]) + " | Expected: "
                    + listOf(expecteds[i]) + ", Got: " + result);
        }

        // Stable and relinking: equal values keep their original node order, and the same node objects come back.
        number++;
        ListNode a = new ListNode(1);
        ListNode b = new ListNode(0);
        ListNode c = new ListNode(1);
        a.next = b;
        b.next = c;
        ListNode sortedHead = sortList(a);
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode node = sortedHead; node != null; node = node.next) {
            nodes.add(node);
        }
        boolean ok = nodes.size() == 3 && nodes.get(0) == b && nodes.get(1) == a && nodes.get(2) == c;
        check(number, ok, "stable, and relinks the original node objects");

        number++;
        Random rng = new Random(11);
        List<List<Integer>> mismatches = new ArrayList<>();
        for (int round = 0; round < 200; round++) {
            int[] values = new int[rng.nextInt(41)];
            for (int i = 0; i < values.length; i++) {
                values[i] = rng.nextInt(41) - 20;
            }
            List<Integer> expected = listOf(values);
            Collections.sort(expected);
            if (!toList(sortList(fromList(values))).equals(expected)) {
                mismatches.add(listOf(values));
            }
        }
        check(number, mismatches.isEmpty(), "200 seeded random lists match sorted() | Mismatches: "
                + mismatches.subList(0, Math.min(2, mismatches.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
