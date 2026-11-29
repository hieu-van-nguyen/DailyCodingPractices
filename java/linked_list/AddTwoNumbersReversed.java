/*
 * This problem was asked by Microsoft.
 *
 * Let's represent an integer in a linked list format by having each node
 * represent a digit in the number. The nodes make up the number in
 * reversed order.
 *
 * For example, the following linked list:
 *
 * 1 -> 2 -> 3 -> 4 -> 5
 *
 * is the number 54321.
 *
 * Given two linked lists in this format, return their sum in the same
 * linked list format.
 *
 * For example, given
 *
 * 9 -> 9
 * 5 -> 2
 *
 * return 124 (99 + 25) as:
 *
 * 4 -> 2 -> 1
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class AddTwoNumbersReversed {

    private AddTwoNumbersReversed() {
    }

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
     * Because the least significant digit comes first, the lists can be added exactly like grade-school
     * addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
     * rest. Keep going while either list has digits left <em>or</em> a carry remains, so a final carry becomes a
     * new most-significant node. A list that runs out early just contributes 0. Inputs are not modified; the
     * result is built from fresh nodes.
     *
     * <p>Time Complexity: O(max(n, m))
     * <p>Space Complexity: O(max(n, m)) for the result
     */
    public static ListNode addTwoNumbers(ListNode a, ListNode b) {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        int carry = 0;

        while (a != null || b != null || carry != 0) {
            int total = carry;
            if (a != null) {
                total += a.val;
                a = a.next;
            }
            if (b != null) {
                total += b.val;
                b = b.next;
            }
            carry = total / 10;
            int digit = total % 10;
            tail.next = new ListNode(digit);
            tail = tail.next;
        }

        return dummy.next;
    }

    public static ListNode fromList(int... values) {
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

    public static void main(String[] args) {
        int[][] as = {{9, 9}, {1, 2, 3, 4, 5}, {5}, {9, 9, 9}, {0}, {}, {}};
        int[][] bs = {{5, 2}, {0}, {5}, {1}, {0}, {}, {3, 4}};
        int[][] expecteds = {
            {4, 2, 1},          // 99 + 25 = 124
            {1, 2, 3, 4, 5},    // 54321 + 0
            {0, 1},             // carry creates a new digit
            {0, 0, 0, 1},       // carry ripples past the shorter list
            {0},
            {},
            {3, 4},             // one empty list acts as 0
        };

        int number = 0;
        for (int i = 0; i < as.length; i++) {
            number++;
            List<Integer> result = toList(addTwoNumbers(fromList(as[i]), fromList(bs[i])));
            List<Integer> expected = toList(fromList(expecteds[i]));
            check(number, result.equals(expected), Arrays.toString(as[i]) + " + " + Arrays.toString(bs[i])
                    + " | Expected: " + expected + ", Got: " + result);
        }

        number++;
        ListNode a = fromList(9, 9);
        ListNode b = fromList(5, 2);
        addTwoNumbers(a, b);
        boolean ok = toList(a).equals(List.of(9, 9)) && toList(b).equals(List.of(5, 2));
        check(number, ok, "input lists are not modified");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
