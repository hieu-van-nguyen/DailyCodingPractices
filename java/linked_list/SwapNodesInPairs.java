/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, swap every two nodes and return
 * its head.
 *
 * For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class SwapNodesInPairs {

    private SwapNodesInPairs() {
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
     * Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
     * predecessor. For each pair (first, second) after {@code prev}: point prev at second, first at the node
     * after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
     * trailing unpaired node is left as is.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode swapPairs(ListNode head) {
        ListNode dummy = new ListNode(0, head);
        ListNode prev = dummy;

        while (prev.next != null && prev.next.next != null) {
            ListNode first = prev.next;
            ListNode second = first.next;
            first.next = second.next;
            second.next = first;
            prev.next = second;
            prev = first;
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
        int[][] inputs = {{1, 2, 3, 4}, {1, 2, 3}, {1}, {}, {1, 2}, {1, 2, 3, 4, 5, 6, 7}};
        int[][] expecteds = {{2, 1, 4, 3}, {2, 1, 3}, {1}, {}, {2, 1}, {2, 1, 4, 3, 6, 5, 7}};   // {1,2,3}: odd length, last node stays
        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            List<Integer> result = toList(swapPairs(fromList(inputs[i])));
            check(number, result.equals(listOf(expecteds[i])), Arrays.toString(inputs[i]) + " | Expected: "
                    + listOf(expecteds[i]) + ", Got: " + result);
        }

        // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
        // just change position.
        number++;
        ListNode nodes = fromList(new int[]{1, 2, 3, 4});
        ListNode first = nodes;
        ListNode second = nodes.next;
        ListNode newHead = swapPairs(nodes);
        check(number, newHead == second && second.next == first && first.val == 1 && second.val == 2,
                "node objects are relinked, values untouched");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
