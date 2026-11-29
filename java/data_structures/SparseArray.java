/*
 * This problem was asked by Facebook.
 *
 * You have a large array with most of the elements as zero.
 *
 * Use a more space-efficient data structure, SparseArray, that implements
 * the same interface:
 *
 * - init(arr, size): initialize with the original large array and size.
 * - set(i, val): updates index at i with val.
 * - get(i): gets the value at index i
 */

import java.util.HashMap;
import java.util.Map;

/**
 * Stores only the non-zero entries in a map {index: value}; every other index is implicitly 0. Setting a position
 * to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
 * of init(arr, size): it copies the first {@code size} elements of arr (fewer if arr is shorter).
 *
 * <p>Indices outside [0, size) throw {@link IndexOutOfBoundsException}, like a real array.
 *
 * <p>Time Complexity: O(1) average for get/set; O(size) for init (one scan)
 * <p>Space Complexity: O(k), where k is the number of non-zero elements
 */
public class SparseArray {

    private final int size;
    private final Map<Integer, Long> values = new HashMap<>();

    /** A negative size throws {@link IllegalArgumentException}. */
    public SparseArray(long[] arr, int size) {
        if (size < 0) {
            throw new IllegalArgumentException("size must be non-negative");
        }
        this.size = size;
        int limit = Math.min(arr.length, size);
        for (int i = 0; i < limit; i++) {
            if (arr[i] != 0) {
                values.put(i, arr[i]);
            }
        }
    }

    public int size() {
        return size;
    }

    /** Number of entries actually stored (the non-zero elements). */
    public int storedCount() {
        return values.size();
    }

    private void check(int i) {
        if (i < 0 || i >= size) {
            throw new IndexOutOfBoundsException("index " + i + " out of range for size " + size);
        }
    }

    public void set(int i, long val) {
        check(i);
        if (val == 0) {
            values.remove(i);
        } else {
            values.put(i, val);
        }
    }

    public long get(int i) {
        check(i);
        return values.getOrDefault(i, 0L);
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
        long[] arr = new long[1000];
        arr[3] = 7;
        arr[500] = -2;
        arr[999] = 9;
        SparseArray sparse = new SparseArray(arr, 1000);

        check(1, sparse.get(3) == 7 && sparse.get(500) == -2 && sparse.get(999) == 9, "non-zero values read back");
        check(2, sparse.get(0) == 0 && sparse.get(998) == 0, "untouched indices are 0");
        check(3, sparse.storedCount() == 3, "only 3 entries stored for 1000 slots | Got: " + sparse.storedCount());

        sparse.set(10, 5);
        check(4, sparse.get(10) == 5 && sparse.storedCount() == 4, "set a new non-zero value");

        sparse.set(3, 0);
        check(5, sparse.get(3) == 0 && sparse.storedCount() == 3, "setting 0 frees the entry");

        sparse.set(500, 11);
        check(6, sparse.get(500) == 11, "overwrite existing value");

        // The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
        try {
            sparse.get(1000);
            check(7, false, "get(1000) | Expected: IndexOutOfBoundsException, Got: no exception");
        } catch (IndexOutOfBoundsException expected) {
            check(7, true, "get(1000) throws IndexOutOfBoundsException");
        }
        try {
            sparse.set(-1, 1);
            check(8, false, "set(-1, 1) | Expected: IndexOutOfBoundsException, Got: no exception");
        } catch (IndexOutOfBoundsException expected) {
            check(8, true, "set(-1, 1) throws IndexOutOfBoundsException");
        }

        SparseArray shorter = new SparseArray(new long[]{1, 0, 2, 3}, 2);
        check(9, shorter.size() == 2 && shorter.get(0) == 1 && shorter.get(1) == 0 && shorter.storedCount() == 1,
                "size smaller than arr truncates");

        SparseArray longer = new SparseArray(new long[]{4}, 3);
        boolean ok = longer.size() == 3 && longer.get(0) == 4 && longer.get(2) == 0;
        try {
            new SparseArray(new long[0], -1);
            ok = false;
        } catch (IllegalArgumentException expected) {
            // expected
        }
        check(10, ok, "size larger than arr pads with zeros, and a negative size throws IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
