/*
 * This problem was asked by Netflix.
 *
 * Implement a queue using a set of fixed-length arrays.
 *
 * The queue should support enqueue, dequeue, and getSize operations.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Random;

/**
 * A linked chain of fixed-length arrays ("blocks") -- the Java port of the Python {@code FixedArrayQueue}. Every
 * block is an array of exactly blockSize slots, created once and never resized, plus a link to the next block.
 * <ul>
 * <li>enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
 * linked on.</li>
 * <li>dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
 * its slots are consumed (it is then garbage collected, so memory follows the queue size).</li>
 * <li>when the queue becomes empty both positions are reset so the remaining block is reused.</li>
 * </ul>
 * At most ceil(size / blockSize) + 1 blocks exist at any time. The size is tracked explicitly, so null is a
 * perfectly valid item.
 *
 * <p>Time Complexity: O(1) per operation (amortised over the cheap block allocation)
 * <p>Space Complexity: O(n) for n queued items
 */
public class QueueFromFixedArrays<T> {

    private static final class Block {
        final Object[] slots;
        Block next;

        Block(int size) {
            this.slots = new Object[size];
        }
    }

    private final int blockSize;
    private Block head;
    private Block tail;
    private int headIndex;      // next slot to read in the head block
    private int tailIndex;      // next slot to write in the tail block
    private int size;

    public QueueFromFixedArrays() {
        this(4);
    }

    /** Throws {@link IllegalArgumentException} unless blockSize is at least 1. */
    public QueueFromFixedArrays(int blockSize) {
        if (blockSize < 1) {
            throw new IllegalArgumentException("block_size must be a positive integer");
        }
        this.blockSize = blockSize;
        Block first = new Block(blockSize);
        this.head = first;
        this.tail = first;
    }

    public void enqueue(T item) {
        if (tailIndex == blockSize) {
            Block block = new Block(blockSize);
            tail.next = block;
            tail = block;
            tailIndex = 0;
        }
        tail.slots[tailIndex] = item;
        tailIndex++;
        size++;
    }

    /** Removes and returns the oldest item; throws {@link NoSuchElementException} when the queue is empty. */
    @SuppressWarnings("unchecked")
    public T dequeue() {
        if (size == 0) {
            throw new NoSuchElementException("dequeue from an empty queue");
        }
        Object[] array = head.slots;
        T item = (T) array[headIndex];
        array[headIndex] = null;                      // do not keep the item alive
        headIndex++;
        size--;
        if (size == 0) {
            head = tail;                              // reuse the last block from the start
            headIndex = 0;
            tailIndex = 0;
        } else if (headIndex == blockSize) {
            head = head.next;
            headIndex = 0;
        }
        return item;
    }

    public int getSize() {
        return size;
    }

    /** Lengths of the arrays currently in use (all equal to blockSize). */
    public List<Integer> blockLengths() {
        List<Integer> lengths = new ArrayList<>();
        for (Block block = head; block != null; block = block.next) {
            lengths.add(block.slots.length);
        }
        return lengths;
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
        QueueFromFixedArrays<Integer> queue = new QueueFromFixedArrays<>(3);
        for (int value = 1; value <= 8; value++) {
            queue.enqueue(value);
        }
        List<Integer> first = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            first.add(queue.dequeue());
        }
        check(1, first.equals(List.of(1, 2, 3)) && queue.getSize() == 5,
                "enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: " + first + ", size " + queue.getSize());

        QueueFromFixedArrays<Integer> fresh = new QueueFromFixedArrays<>();
        boolean ok = fresh.getSize() == 0;
        try {
            fresh.dequeue();
            ok = false;
        } catch (NoSuchElementException expected) {
            // expected
        }
        check(2, ok, "a new queue has size 0 and dequeue on it throws NoSuchElementException");

        QueueFromFixedArrays<Object> mixed = new QueueFromFixedArrays<>(2);
        Object[] items = {null, 0, false, "", null};
        for (Object item : items) {
            mixed.enqueue(item);
        }
        Object[] got = new Object[items.length];
        for (int i = 0; i < got.length; i++) {
            got[i] = mixed.dequeue();
        }
        boolean same = true;
        for (int i = 0; i < items.length; i++) {
            same &= Objects.equals(items[i], got[i])
                    && (items[i] == null || items[i].getClass() == got[i].getClass());
        }
        check(3, same, "null, 0, false and \"\" are real items, returned with their types (size is tracked, not "
                + "inferred from slots) | Got: " + Arrays.toString(got));

        List<Integer> accepted = new ArrayList<>();
        for (int bad : new int[]{0, -1, Integer.MIN_VALUE}) {
            try {
                new QueueFromFixedArrays<Integer>(bad);
                accepted.add(bad);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        // The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an int parameter.
        check(4, accepted.isEmpty(), "invalid block sizes throw IllegalArgumentException | Accepted: " + accepted);

        int testNumber = 4;
        for (int blockSize : new int[]{1, 2, 3, 7, 64}) {
            testNumber++;
            Random rng = new Random(160 + blockSize);
            QueueFromFixedArrays<Integer> q = new QueueFromFixedArrays<>(blockSize);
            Deque<Integer> oracle = new ArrayDeque<>();
            String bad = null;
            for (int step = 0; step < 6000; step++) {
                if (!oracle.isEmpty() && rng.nextDouble() < 0.48) {
                    if (!q.dequeue().equals(oracle.pollFirst())) {
                        bad = "dequeue differs at step " + step;
                        break;
                    }
                } else {
                    int value = rng.nextInt(100);
                    q.enqueue(value);
                    oracle.addLast(value);
                }
                List<Integer> lengths = q.blockLengths();
                boolean allFixed = true;
                for (int length : lengths) {
                    allFixed &= length == blockSize;
                }
                if (q.getSize() != oracle.size() || lengths.size() > (oracle.size() + blockSize - 1) / blockSize + 1
                        || !allFixed) {
                    bad = "size or block invariant broken at step " + step;
                    break;
                }
            }
            check(testNumber, bad == null, "block size " + blockSize + ": 6000 seeded random operations match "
                    + "ArrayDeque; every block stays a fixed-length array and the block count stays within "
                    + "ceil(size/" + blockSize + ") + 1 | " + (bad == null ? "" : bad));
        }

        testNumber++;
        QueueFromFixedArrays<Integer> big = new QueueFromFixedArrays<>(4);
        for (int value = 0; value < 10_000; value++) {
            big.enqueue(value);
        }
        int peak = big.blockLengths().size();
        boolean drainedInOrder = true;
        for (int value = 0; value < 10_000; value++) {
            drainedInOrder &= big.dequeue() == value;
        }
        check(testNumber, drainedInOrder && peak == 2500 && big.blockLengths().size() == 1 && big.getSize() == 0,
                "10000 items use 2500 blocks and drain back to one reusable block | Peak " + peak + ", now "
                        + big.blockLengths().size());

        testNumber++;
        QueueFromFixedArrays<Integer> steady = new QueueFromFixedArrays<>(4);
        int most = 0;
        for (int value = 0; value < 100_000; value++) {
            steady.enqueue(value);
            if (value >= 2) {
                steady.dequeue();
            }
            most = Math.max(most, steady.blockLengths().size());
        }
        check(testNumber, most <= 2 && steady.getSize() == 2,
                "100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does "
                        + "not grow with traffic) | Max blocks: " + most);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
