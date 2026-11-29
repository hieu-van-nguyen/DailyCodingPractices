/*
 * This problem was asked by Airbnb.
 *
 * Given a linked list and a positive integer k, rotate the list to the
 * right by k places.
 *
 * For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
 * become 3 -> 5 -> 7 -> 7.
 *
 * Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
 * 3 -> 4 -> 5 -> 1 -> 2
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class RotateListRight {

    private RotateListRight() {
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
     * One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so tie
     * the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the new tail, and cut
     * the ring just after it; the node after the cut is the new head. Nodes are relinked, not copied.
     *
     * <p>k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
     * unchanged, as in the Python version.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode rotateRight(ListNode head, long k) {
        if (head == null || head.next == null || k <= 0) {
            return head;
        }

        int length = 1;
        ListNode tail = head;
        while (tail.next != null) {
            tail = tail.next;
            length++;
        }

        int steps = (int) (k % length);
        if (steps == 0) {
            return head;
        }

        tail.next = head;                      // close into a ring
        ListNode newTail = head;
        for (int i = 0; i < length - steps - 1; i++) {
            newTail = newTail.next;
        }
        ListNode newHead = newTail.next;
        newTail.next = null;                   // open the ring again
        return newHead;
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
        int[][] inputs = {{7, 7, 3, 5}, {1, 2, 3, 4, 5}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {1}, {}, {1, 2}};
        int[] ks = {2, 3, 0, 3, 4, 1, 5, 2, 7};
        int[][] expecteds = {
            {3, 5, 7, 7}, {3, 4, 5, 1, 2}, {1, 2, 3}, {1, 2, 3}, {3, 1, 2}, {3, 1, 2}, {1}, {}, {2, 1},
        };
        // 3 = a full turn, 4 = k larger than the length wraps
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            List<Integer> result = toList(rotateRight(fromList(inputs[i]), ks[i]));
            check(number, result.equals(listOf(expecteds[i])), Arrays.toString(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + listOf(expecteds[i]) + ", Got: " + result);
        }

        number++;
        ListNode nodes = fromList(new int[]{1, 2, 3, 4});
        ListNode a = nodes;
        ListNode c = nodes.next.next;
        ListNode d = nodes.next.next.next;
        ListNode newHead = rotateRight(nodes, 1);
        check(number, newHead == d && d.next == a && c.next == null, "nodes are relinked (not copied) and the ring is reopened");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
