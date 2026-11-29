/*
 * This problem was asked by Microsoft.
 *
 * Write a program to determine how many distinct ways there are to create a
 * max heap from a list of N given integers.
 *
 * For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
 * shown below.
 *
 *   3      3
 *  / \    / \
 * 1   2  2   1
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

public final class CountMaxHeaps {

    private CountMaxHeaps() {
    }

    /**
     * A heap is a COMPLETE binary tree (all levels full except possibly the last, which fills from the left) in
     * which every parent exceeds its children. Its shape is therefore fixed by n, and the number of ways to fill it
     * with n distinct values depends only on n:
     * <ul>
     * <li>the largest value must be the root;</li>
     * <li>the other n - 1 values are split between the left subtree (which has L nodes, determined by the shape)
     * and the right subtree (R = n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;</li>
     * <li>each side is then a heap of its own: H(L) and H(R) ways.</li>
     * </ul>
     * So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the heap height h = floor(log2 n):
     * the last level holds n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.
     *
     * <p>The N integers must be distinct for "distinct ways" to mean distinct trees; with repeated values the count
     * would differ, so use {@link #countMaxHeapsFor(List)}, which rejects duplicates. N = 0 has one (empty) heap.
     * Results are exact big integers.
     *
     * <p>Time Complexity: O(n) (two sub-heaps per level are computed once each, with memoisation over the
     * O(log n) distinct sizes)
     * <p>Space Complexity: O(log n)
     *
     * @throws IllegalArgumentException if n is negative
     */
    public static BigInteger countMaxHeaps(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must not be negative");
        }
        Map<Integer, BigInteger> memo = new HashMap<>();
        memo.put(0, BigInteger.ONE);
        memo.put(1, BigInteger.ONE);
        return heaps(n, memo);
    }

    private static int leftSize(int size) {
        int height = 31 - Integer.numberOfLeadingZeros(size);        // size.bit_length() - 1
        int lastLevel = size - ((1 << height) - 1);
        return (1 << (height - 1)) - 1 + Math.min(lastLevel, 1 << (height - 1));
    }

    private static BigInteger heaps(int size, Map<Integer, BigInteger> memo) {
        BigInteger cached = memo.get(size);
        if (cached != null) {
            return cached;
        }
        int left = leftSize(size);
        int right = size - 1 - left;
        BigInteger result = comb(size - 1, left).multiply(heaps(left, memo)).multiply(heaps(right, memo));
        memo.put(size, result);
        return result;
    }

    /** Exact binomial coefficient C(n, k) for 0 <= k <= n. */
    private static BigInteger comb(int n, int k) {
        int kk = Math.min(k, n - k);
        BigInteger result = BigInteger.ONE;
        for (int i = 1; i <= kk; i++) {
            result = result.multiply(BigInteger.valueOf(n - kk + i)).divide(BigInteger.valueOf(i));
        }
        return result;
    }

    /**
     * The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct).
     *
     * @throws IllegalArgumentException if the values contain a duplicate
     */
    public static <T> BigInteger countMaxHeapsFor(List<T> values) {
        if (new HashSet<>(values).size() != values.size()) {
            throw new IllegalArgumentException("the integers must be distinct");
        }
        return countMaxHeaps(values.size());
    }

    /**
     * Independent oracle: try every arrangement of the values in the array layout of a complete binary tree
     * (children of index i at 2i+1 and 2i+2) and count those satisfying the max-heap property. Distinct
     * arrangements are distinct trees (positions are counted, so the values are expected to be distinct).
     */
    public static long countMaxHeapsByPermutations(int[] values) {
        return permute(values.clone(), 0);
    }

    private static long permute(int[] arrangement, int index) {
        if (index == arrangement.length) {
            for (int i = 1; i < arrangement.length; i++) {
                if (arrangement[(i - 1) / 2] <= arrangement[i]) {
                    return 0;
                }
            }
            return 1;
        }
        long total = 0;
        for (int i = index; i < arrangement.length; i++) {
            swap(arrangement, index, i);
            total += permute(arrangement, index + 1);
            swap(arrangement, index, i);
        }
        return total;
    }

    private static void swap(int[] array, int i, int j) {
        int tmp = array[i];
        array[i] = array[j];
        array[j] = tmp;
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
        check(1, countMaxHeapsFor(List.of(1, 2, 3)).equals(BigInteger.TWO), "prompt example [1, 2, 3]: two heaps");

        List<BigInteger> sequence = new ArrayList<>();
        for (int n = 0; n <= 12; n++) {
            sequence.add(countMaxHeaps(n));
        }
        long[] expected = {1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200};    // N = 0..8 confirmed by the enumeration below
        boolean same = sequence.size() == expected.length;
        for (int i = 0; same && i < expected.length; i++) {
            same = sequence.get(i).equals(BigInteger.valueOf(expected[i]));
        }
        check(2, same, "the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: " + sequence);

        List<Integer> bad = new ArrayList<>();
        for (int n = 0; n <= 8; n++) {
            int[] values = new int[n];
            for (int i = 0; i < n; i++) {
                values[i] = i;
            }
            if (!countMaxHeaps(n).equals(BigInteger.valueOf(countMaxHeapsByPermutations(values)))) {
                bad.add(n);
            }
        }
        check(3, bad.isEmpty(), "N = 0..8 equals counting every valid arrangement of the array | Bad: " + bad);

        check(4, countMaxHeapsFor(Arrays.asList(7, -3, 100, 5)).equals(BigInteger.valueOf(3)),
                "the count depends only on how many (distinct) values there are");

        List<String> errors = new ArrayList<>();
        try {
            countMaxHeapsFor(List.of(1, 2, 2));
            errors.add("accepted");
        } catch (IllegalArgumentException e) {
            // expected
        }
        try {
            countMaxHeaps(-1);
            errors.add("accepted");
        } catch (IllegalArgumentException e) {
            // expected
        }
        check(5, errors.isEmpty(), "duplicate values and negative N raise IllegalArgumentException");

        BigInteger value = countMaxHeaps(1000);
        check(6, value.compareTo(BigInteger.TEN.pow(1000)) > 0,
                "N = 1000 is an exact " + value.toString().length() + "-digit integer");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
