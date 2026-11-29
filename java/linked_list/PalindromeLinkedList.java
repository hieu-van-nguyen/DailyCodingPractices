/*
 * This problem was asked by Google.
 *
 * Determine whether a doubly linked list is a palindrome. What if it's
 * singly linked?
 *
 * For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
 * False
 */

import java.util.ArrayList;
import java.util.List;

public final class PalindromeLinkedList {

    private PalindromeLinkedList() {
    }

    public static final class DNode {
        public int val;
        public DNode prev;
        public DNode next;

        public DNode(int val) {
            this.val = val;
        }
    }

    public static final class SNode {
        public int val;
        public SNode next;

        public SNode(int val) {
            this(val, null);
        }

        public SNode(int val, SNode next) {
            this.val = val;
            this.next = next;
        }
    }

    /**
     * Walk to the tail, then move one pointer inward from each end, comparing values. Stop when the pointers
     * meet (odd length) or when the front pointer's next is the back pointer (even length).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isPalindromeDoubly(DNode head) {
        if (head == null) {
            return true;
        }

        DNode tail = head;
        while (tail.next != null) {
            tail = tail.next;
        }

        DNode lo = head;
        DNode hi = tail;
        while (lo != hi) {
            if (lo.val != hi.val) {
                return false;
            }
            if (lo.next == hi) {
                break;
            }
            lo = lo.next;
            hi = hi.prev;
        }
        return true;
    }

    private static SNode reverse(SNode head) {
        SNode prev = null;
        while (head != null) {
            SNode next = head.next;
            head.next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }

    /**
     * No backward pointers, so find the middle with slow/fast pointers, reverse the second half in place,
     * compare it against the first half, then reverse it back so the caller's list is left exactly as found.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static boolean isPalindromeSingly(SNode head) {
        if (head == null) {
            return true;
        }

        SNode slow = head;
        SNode fast = head;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }

        // Odd length: `fast` stops on the last node and `slow` on the middle, which is skipped. Even length:
        // `fast` is null and `slow` is the first node of the second half.
        SNode secondStart = fast != null ? slow.next : slow;
        SNode reversedHead = reverse(secondStart);

        SNode first = head;
        SNode second = reversedHead;
        boolean result = true;
        while (second != null) {
            if (first.val != second.val) {
                result = false;
                break;
            }
            first = first.next;
            second = second.next;
        }

        reverse(reversedHead);   // restore the second half
        return result;
    }

    public static SNode buildSingly(int... values) {
        SNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new SNode(values[i], head);
        }
        return head;
    }

    public static DNode buildDoubly(int... values) {
        DNode head = null;
        DNode tail = null;
        for (int v : values) {
            DNode node = new DNode(v);
            node.prev = tail;
            if (tail == null) {
                head = node;
            } else {
                tail.next = node;
            }
            tail = node;
        }
        return head;
    }

    public static List<Integer> singlyToList(SNode head) {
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
        int[][] valueSets = {{1, 4, 3, 4, 1}, {1, 4}, {}, {7}, {1, 2, 2, 1}, {1, 2, 3, 1}};
        boolean[] expecteds = {true, false, true, true, true, false};

        int number = 0;
        for (int i = 0; i < valueSets.length; i++) {
            int[] values = valueSets[i];
            number++;
            boolean doubly = isPalindromeDoubly(buildDoubly(values));
            check(number, doubly == expecteds[i], "doubly " + java.util.Arrays.toString(values) + " | Expected: "
                    + expecteds[i] + ", Got: " + doubly);
            number++;
            boolean singly = isPalindromeSingly(buildSingly(values));
            check(number, singly == expecteds[i], "singly " + java.util.Arrays.toString(values) + " | Expected: "
                    + expecteds[i] + ", Got: " + singly);
        }

        // The singly-linked check temporarily reverses half the list; the caller's list must come back intact
        // for both outcomes.
        int[][] restoreSets = {{1, 2, 3, 2, 1}, {1, 2, 3, 4}};
        for (int[] values : restoreSets) {
            number++;
            SNode head = buildSingly(values);
            isPalindromeSingly(head);
            List<Integer> restored = singlyToList(head);
            List<Integer> expected = singlyToList(buildSingly(values));
            check(number, restored.equals(expected), "singly list restored after check | Expected: " + expected
                    + ", Got: " + restored);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
