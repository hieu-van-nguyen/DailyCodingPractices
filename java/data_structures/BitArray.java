/*
 * This problem was asked by Amazon.
 *
 * Implement a bit array.
 *
 * A bit array is a space efficient array that holds a value of 1 or 0 at
 * each index.
 *
 * init(size): initialize the array with size
 * set(i, val): updates index at i with val where val is either 1 or 0.
 * get(i): gets the value at index i
 */

import java.util.Random;

/**
 * Packs 8 bits per byte into a byte[], so {@code size} bits take ceil(size / 8) bytes instead of one object (or
 * even one byte) per bit. Bit i lives in byte i / 8 at position i % 8. The constructor is init(size).
 *
 * <p>All bits start at 0. Out-of-range indices throw {@link IndexOutOfBoundsException} and values other than 0
 * or 1 throw {@link IllegalArgumentException}; a negative size throws {@link IllegalArgumentException}.
 *
 * <p>Time Complexity: O(1) per get/set
 * <p>Space Complexity: O(size / 8)
 */
public class BitArray {

    private final int size;
    private final byte[] bytes;

    public BitArray(int size) {
        if (size < 0) {
            throw new IllegalArgumentException("size must be non-negative");
        }
        this.size = size;
        this.bytes = new byte[(int) (((long) size + 7) / 8)];     // long arithmetic: size + 7 can overflow an int
    }

    /** Number of bits. */
    public int size() {
        return size;
    }

    /** Number of bytes backing the array (for tests). */
    public int byteCount() {
        return bytes.length;
    }

    private void check(int i) {
        if (i < 0 || i >= size) {
            throw new IndexOutOfBoundsException("index " + i + " out of range for size " + size);
        }
    }

    /** Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python. */
    public void set(int i, int val) {
        check(i);
        if (val != 0 && val != 1) {
            throw new IllegalArgumentException("val must be 0 or 1");
        }
        if (val == 1) {
            bytes[i / 8] |= (byte) (1 << (i % 8));
        } else {
            bytes[i / 8] &= (byte) ~(1 << (i % 8));
        }
    }

    /** Returns the bit (0 or 1) at index i. */
    public int get(int i) {
        check(i);
        return (bytes[i / 8] >> (i % 8)) & 1;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String render(BitArray bits) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < bits.size(); i++) {
            sb.append(i == 0 ? "" : ", ").append(bits.get(i));
        }
        return sb.append("]").toString();
    }

    private static String expectThrows(Runnable call, Class<? extends RuntimeException> type) {
        try {
            call.run();
            return "no exception";
        } catch (RuntimeException e) {
            return type.isInstance(e) ? null : e.getClass().getSimpleName();
        }
    }

    public static void main(String[] args) {
        BitArray bits = new BitArray(20);
        boolean allZero = true;
        for (int i = 0; i < 20; i++) {
            allZero &= bits.get(i) == 0;
        }
        check(1, allZero, "all bits start at 0");

        for (int i : new int[]{0, 7, 8, 19}) {
            bits.set(i, 1);
        }
        boolean matches = true;
        for (int i = 0; i < 20; i++) {
            int expected = (i == 0 || i == 7 || i == 8 || i == 19) ? 1 : 0;
            matches &= bits.get(i) == expected;
        }
        check(2, matches, "bits at byte boundaries (0, 7, 8, 19) | Got: " + render(bits));

        bits.set(7, 0);
        check(3, bits.get(7) == 0 && bits.get(0) == 1 && bits.get(8) == 1, "clearing one bit leaves its neighbours alone");

        bits.set(8, 1);
        bits.set(8, 1);
        check(4, bits.get(8) == 1, "setting an already-set bit is idempotent");

        bits.set(3, 0);
        check(5, bits.get(3) == 0, "clearing an already-clear bit is idempotent");

        check(6, bits.byteCount() == 3, "20 bits use 3 bytes | Got: " + bits.byteCount());

        String problem = expectThrows(() -> bits.get(20), IndexOutOfBoundsException.class);
        check(7, problem == null, "get(20) throws IndexOutOfBoundsException" + (problem == null ? "" : " | Got: " + problem));
        problem = expectThrows(() -> bits.set(-1, 1), IndexOutOfBoundsException.class);
        check(8, problem == null, "set(-1, 1) throws IndexOutOfBoundsException" + (problem == null ? "" : " | Got: " + problem));
        problem = expectThrows(() -> bits.set(0, 2), IllegalArgumentException.class);
        check(9, problem == null, "set(0, 2) throws IllegalArgumentException" + (problem == null ? "" : " | Got: " + problem));

        BitArray empty = new BitArray(0);
        check(10, empty.size() == 0 && empty.byteCount() == 0, "size 0");

        // Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
        BitArray signBits = new BitArray(16);
        signBits.set(7, 1);
        signBits.set(15, 1);
        boolean signOk = signBits.get(7) == 1 && signBits.get(15) == 1 && signBits.get(6) == 0 && signBits.get(14) == 0;
        signBits.set(7, 0);
        signOk &= signBits.get(7) == 0 && signBits.get(15) == 1;
        check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly");

        problem = expectThrows(() -> new BitArray(-1), IllegalArgumentException.class);
        check(12, problem == null, "a negative size throws IllegalArgumentException" + (problem == null ? "" : " | Got: " + problem));

        Random rng = new Random(88);
        int size = 1003;
        BitArray subject = new BitArray(size);
        boolean[] oracle = new boolean[size];
        int bad = 0;
        for (int step = 0; step < 20_000; step++) {
            int i = rng.nextInt(size);
            if (rng.nextBoolean()) {
                int val = rng.nextInt(2);
                subject.set(i, val);
                oracle[i] = val == 1;
            } else if (subject.get(i) != (oracle[i] ? 1 : 0)) {
                bad++;
            }
        }
        for (int i = 0; i < size; i++) {
            if (subject.get(i) != (oracle[i] ? 1 : 0)) {
                bad++;
            }
        }
        check(13, bad == 0 && subject.byteCount() == 126, "20000 seeded random set/get operations match a boolean[] | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
