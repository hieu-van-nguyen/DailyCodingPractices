/*
 * This problem was asked by Google.
 *
 * Given two singly linked lists that intersect at some point, find the
 * intersecting node. The lists are non-cyclical.
 *
 * For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
 * the node with value 8.
 *
 * In this example, assume nodes with the same value are the exact same node
 * objects.
 *
 * Do this in O(M + N) time (where M and N are the lengths of the lists) and
 * constant space.
 */

public final class IntersectionNode {

    private IntersectionNode() {
    }

    public static final class Node<T> {
        public T val;
        public Node<T> next;

        public Node(T val) {
            this(val, null);
        }

        public Node(T val, Node<T> next) {
            this.val = val;
            this.next = next;
        }
    }

    /**
     * Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
     * difference so both pointers are the same distance from the end, then step both forward together -- they
     * must meet at the intersection node (or both hit null if there is none). Avoids the O(M+N) extra space a
     * visited-set approach would use. Returns the shared node (compared by reference), or null if the lists never
     * converge.
     *
     * <p>Time Complexity: O(M + N)
     * <p>Space Complexity: O(1)
     */
    public static <T> Node<T> getIntersectionNode(Node<T> headA, Node<T> headB) {
        int lenA = length(headA);
        int lenB = length(headB);
        Node<T> a = headA;
        Node<T> b = headB;

        if (lenA > lenB) {
            for (int i = 0; i < lenA - lenB; i++) {
                a = a.next;
            }
        } else {
            for (int i = 0; i < lenB - lenA; i++) {
                b = b.next;
            }
        }

        while (a != b) {
            a = a.next;
            b = b.next;
        }

        return a;   // the shared node, or null if the lists never converge
    }

    private static <T> int length(Node<T> node) {
        int count = 0;
        while (node != null) {
            count++;
            node = node.next;
        }
        return count;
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
        // Shared tail: 8 -> 10
        Node<Integer> shared = new Node<>(8, new Node<>(10));
        Node<Integer> a = new Node<>(3, new Node<>(7, shared));
        Node<Integer> b = new Node<>(99, new Node<>(1, shared));

        Node<Integer> result = getIntersectionNode(a, b);
        check(1, result == shared, "Expected node with val 8, Got val " + (result == null ? null : result.val));

        // Same length lists, intersection near the head.
        Node<String> shared2 = new Node<>("x");
        Node<String> a2 = new Node<>("1", shared2);
        Node<String> b2 = new Node<>("2", shared2);
        Node<String> result2 = getIntersectionNode(a2, b2);
        check(2, result2 == shared2, "Expected shared2 node");

        // No intersection at all.
        Node<Integer> a3 = new Node<>(1, new Node<>(2));
        Node<Integer> b3 = new Node<>(3, new Node<>(4));
        Node<Integer> result3 = getIntersectionNode(a3, b3);
        check(3, result3 == null, "Expected None (null), Got " + result3);

        // One list empty.
        Node<Integer> result4 = getIntersectionNode(null, new Node<>(1));
        check(4, result4 == null, "Expected None (null), Got " + result4);

        // Identical single shared node with very different prefix lengths.
        Node<String> tail = new Node<>("end");
        Node<String> longList = new Node<>("1", new Node<>("2", new Node<>("3", new Node<>("4", tail))));
        Node<String> shortList = new Node<>("9", tail);
        Node<String> result5 = getIntersectionNode(longList, shortList);
        check(5, result5 == tail, "Expected tail node");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
