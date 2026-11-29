/*
 * This problem was asked by Google.
 *
 * An XOR linked list is a more memory efficient doubly linked list. Instead
 * of each node holding next and prev fields, it holds a field named both,
 * which is an XOR of the next node and the previous node. Implement an XOR
 * linked list; it has an add(element) which adds the element to the end, and
 * a get(index) which returns the node at index.
 *
 * If using a language that has no pointers (such as Java), you can assume
 * you have access to getPointer and dereferencePointer functions that
 * convert between nodes and memory addresses.
 *
 * Java has no real pointers/addresses, so getPointer/dereferencePointer
 * are simulated here with an integer "address" table that holds a strong
 * reference to each node. This avoids using identityHashCode (which is not
 * guaranteed unique/dereferenceable and would let nodes be garbage collected
 * once only referenced via XOR'd integers).
 */

import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

public class XorLinkedList<T> {

    /** A list node: the value plus the XOR of the previous and next node addresses. */
    public static final class Node<T> {
        public final T val;
        public int both;   // XOR of prev address and next address

        public Node(T val) {
            this.val = val;
            this.both = 0;
        }
    }

    private final List<Node<T>> table = new ArrayList<>();                 // simulated memory: address -> Node
    private final Map<Node<T>, Integer> reverse = new IdentityHashMap<>(); // node -> address, keeps getPointer a bijection
    private int nextAddr = 1;                                              // address 0 is reserved for "null"
    private int headAddr = 0;
    private int tailAddr = 0;

    public XorLinkedList() {
        table.add(null);   // slot 0 is the null address
    }

    public int headAddr() {
        return headAddr;
    }

    public int tailAddr() {
        return tailAddr;
    }

    /**
     * Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
     * object returns the same address, matching the real pointer semantics the prompt implies.
     */
    public int getPointer(Node<T> node) {
        if (node == null) {
            return 0;
        }
        Integer existing = reverse.get(node);
        if (existing != null) {
            return existing;
        }
        int addr = nextAddr++;
        table.add(node);   // index == addr
        reverse.put(node, addr);
        return addr;
    }

    /** Returns the node stored at a simulated address (null if 0 or unknown). */
    public Node<T> dereferencePointer(int addr) {
        if (addr <= 0 || addr >= table.size()) {
            return null;
        }
        return table.get(addr);
    }

    /**
     * Appends element to the end of the list.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1) per call (amortized over the list, O(n) total)
     */
    public void add(T element) {
        Node<T> newNode = new Node<>(element);
        int newAddr = getPointer(newNode);

        if (headAddr == 0) {
            headAddr = newAddr;
            tailAddr = newAddr;
            newNode.both = 0;
            return;
        }

        Node<T> tailNode = dereferencePointer(tailAddr);
        // tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
        // its prev untouched.
        tailNode.both ^= newAddr;
        // newNode's prev is the old tail, its next is 0 (it's now last).
        newNode.both = tailAddr;
        tailAddr = newAddr;
    }

    /**
     * Returns the value at index by walking from head, recovering each "next" address as both XOR prev. Throws
     * {@link IndexOutOfBoundsException} for a negative or too-large index.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public T get(int index) {
        if (index < 0) {
            throw new IndexOutOfBoundsException("index out of range");
        }

        int prev = 0;
        int cur = headAddr;
        for (int i = 0; i < index; i++) {
            if (cur == 0) {
                throw new IndexOutOfBoundsException("index out of range");
            }
            Node<T> node = dereferencePointer(cur);
            int nxt = node.both ^ prev;
            prev = cur;
            cur = nxt;
        }

        if (cur == 0) {
            throw new IndexOutOfBoundsException("index out of range");
        }

        return dereferencePointer(cur).val;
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
        // Test 1: basic add + get in order
        XorLinkedList<String> lst = new XorLinkedList<>();
        for (String element : new String[]{"a", "b", "c", "d"}) {
            lst.add(element);
        }
        List<String> result = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            result.add(lst.get(i));
        }
        check(1, result.equals(List.of("a", "b", "c", "d")), "basic add + get in order | Got: " + result);

        // Test 2: single element
        XorLinkedList<Integer> single = new XorLinkedList<>();
        single.add(42);
        check(2, single.get(0) == 42, "single element");

        // Test 3: out-of-range index raises
        boolean raised;
        try {
            single.get(5);
            raised = false;
        } catch (IndexOutOfBoundsException e) {
            raised = true;
        }
        check(3, raised, "out-of-range index raises IndexOutOfBoundsException");

        // Test 4: larger list, spot-check a few indices
        XorLinkedList<Integer> big = new XorLinkedList<>();
        for (int n = 0; n < 20; n++) {
            big.add(n);
        }
        check(4, big.get(0) == 0 && big.get(10) == 10 && big.get(19) == 19, "larger list, spot-check indices 0, 10, 19");

        // Extra Java-side checks (the Python suite has only the four above).
        boolean negativeRaises;
        boolean emptyRaises;
        try {
            big.get(-1);
            negativeRaises = false;
        } catch (IndexOutOfBoundsException e) {
            negativeRaises = true;
        }
        try {
            new XorLinkedList<Integer>().get(0);
            emptyRaises = false;
        } catch (IndexOutOfBoundsException e) {
            emptyRaises = true;
        }
        check(5, negativeRaises && emptyRaises && big.get(19) == 19, "negative index and any index on an empty list raise");

        XorLinkedList<String> pointers = new XorLinkedList<>();
        Node<String> loose = new Node<>("x");
        int first = pointers.getPointer(loose);
        boolean stable = first != 0 && pointers.getPointer(loose) == first && pointers.dereferencePointer(first) == loose
                && pointers.getPointer(null) == 0 && pointers.dereferencePointer(0) == null
                && pointers.dereferencePointer(99) == null;
        check(6, stable, "getPointer is stable per node, 0 means null, and dereferencePointer round-trips");

        XorLinkedList<Integer> thousand = new XorLinkedList<>();
        for (int n = 0; n < 1000; n++) {
            thousand.add(n * 3);
        }
        boolean all = true;
        for (int n = 0; n < 1000; n++) {
            all &= thousand.get(n) == n * 3;
        }
        XorLinkedList<String> withNull = new XorLinkedList<>();
        withNull.add(null);
        withNull.add("after");
        check(7, all && withNull.get(0) == null && "after".equals(withNull.get(1)),
                "1000 elements read back in order; null elements are allowed");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
