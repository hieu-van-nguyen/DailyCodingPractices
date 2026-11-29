/*
 * This problem was asked by Twitter.
 *
 * You run an e-commerce website and want to record the last N order ids in a
 * log. Implement a data structure to accomplish this, with the following API:
 *
 * record(orderId): adds the orderId to the log
 * getLast(i): gets the ith last element from the log. i is guaranteed to be
 * smaller than or equal to N.
 *
 * You should be as efficient with time and space as possible.
 *
 * Design note: getLast uses 1-based indexing, matching "the 1st last / most
 * recent element" as i=1, up through i=N for the oldest element still
 * retained in the last-N window.
 */

public class OrderLog<T> {

    private final int capacity;
    private final Object[] buffer;
    private long totalRecorded = 0;

    /**
     * Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
     * overwritten in place. A capacity of zero or less throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(1) for both record and getLast
     * <p>Space Complexity: O(N)
     */
    public OrderLog(int capacity) {
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        this.buffer = new Object[capacity];
    }

    /** Adds the order id to the log, overwriting the oldest one once N have been recorded. */
    public void record(T orderId) {
        int idx = (int) (totalRecorded % capacity);
        buffer[idx] = orderId;
        totalRecorded++;
    }

    /**
     * Returns the ith last order id (1 = most recent). Throws {@link IndexOutOfBoundsException} unless
     * 1 &lt;= i &lt;= min(recorded so far, N).
     */
    @SuppressWarnings("unchecked")
    public T getLast(int i) {
        long available = Math.min(totalRecorded, capacity);
        if (i < 1 || i > available) {
            throw new IndexOutOfBoundsException("i must be between 1 and " + available + ", got " + i);
        }

        int idx = (int) ((totalRecorded - i) % capacity);
        return (T) buffer[idx];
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
        // Test 1: basic most-recent lookup (i=1).
        OrderLog<Integer> log = new OrderLog<>(3);
        for (int orderId : new int[]{10, 20, 30, 40, 50}) {
            log.record(orderId);
        }
        check(1, log.getLast(1) == 50, "most recent lookup (i=1)");

        // Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
        // 10 and 20).
        check(2, log.getLast(3) == 30, "i=N returns the oldest retained order");

        // Test 3: middle index.
        check(3, log.getLast(2) == 40, "middle index");

        // Test 4: log with fewer records than capacity.
        OrderLog<Integer> smallLog = new OrderLog<>(5);
        smallLog.record(1);
        smallLog.record(2);
        check(4, smallLog.getLast(1) == 2 && smallLog.getLast(2) == 1, "log with fewer records than capacity");

        // Test 5: out-of-range i raises.
        boolean raised = false;
        try {
            smallLog.getLast(3);
        } catch (IndexOutOfBoundsException e) {
            raised = true;
        }
        check(5, raised, "out-of-range i raises IndexOutOfBoundsException");

        // Test 6: i=0 raises.
        raised = false;
        try {
            log.getLast(0);
        } catch (IndexOutOfBoundsException e) {
            raised = true;
        }
        check(6, raised, "i=0 raises IndexOutOfBoundsException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
