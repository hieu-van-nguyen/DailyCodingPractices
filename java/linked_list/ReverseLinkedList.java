/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, reverse it in-place.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class ReverseLinkedList {

    private ReverseLinkedList() {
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

    /**
     * Walk the list once, at each step redirecting the current node's {@code next} pointer back to the previous
     * node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
     * before it's followed. Returns the new head (the old tail), or null for an empty list.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode current = head;

        while (current != null) {
            ListNode nextNode = current.next;
            current.next = prev;
            prev = current;
            current = nextNode;
        }

        return prev;
    }

    public static List<Integer> toList(ListNode head) {
        List<Integer> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
        }
        return values;
    }

    public static ListNode fromList(int[] values) {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        for (int v : values) {
            tail.next = new ListNode(v);
            tail = tail.next;
        }
        return dummy.next;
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
        int[][] inputs = {{1, 2, 3, 4, 5}, {1}, {}, {1, 2}};
        int[][] expecteds = {{5, 4, 3, 2, 1}, {1}, {}, {2, 1}};
        for (int i = 0; i < inputs.length; i++) {
            ListNode reversedHead = reverseList(fromList(inputs[i]));
            List<Integer> result = toList(reversedHead);
            List<Integer> expected = new ArrayList<>();
            for (int v : expecteds[i]) {
                expected.add(v);
            }
            check(i + 1, result.equals(expected), "Input: " + Arrays.toString(inputs[i]) + " | Expected: " + expected
                    + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
