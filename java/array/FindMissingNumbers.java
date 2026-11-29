/*
 * This problem was asked by Two Sigma.
 *
 * You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
 * Find the missing 1000 numbers. What is the computational and space complexity of your solution?
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class FindMissingNumbers {

    private static final int DEFAULT_UPPER = 1_000_000;

    private FindMissingNumbers() {
    }

    /** Same as {@link #findMissingBitmap(int[], int)} with upper = 1,000,000. */
    public static List<Integer> findMissingBitmap(int[] numbers) {
        return findMissingBitmap(numbers, DEFAULT_UPPER);
    }

    /**
     * Mark which values are present in a bitmap, then report the unmarked ones, in increasing order.
     * <ol>
     *   <li>Allocate one bit per possible value 1..upper (a byte array of (upper + 1) / 8 rounded up bytes:
     *       125 KB for a million).</li>
     *   <li>Set the bit of every number in the array.</li>
     *   <li>Scan the values 1..upper in order and collect those whose bit is clear.</li>
     * </ol>
     * The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
     * once (the prompt promises unique values), otherwise IllegalArgumentException. (The Python original
     * also rejects non-integers; an int[] makes that impossible. A negative upper is rejected too.)
     *
     * <p>Complexity: one pass over the n inputs plus one pass over the range:
     * <p>Time Complexity: O(n + upper), here about 2 million steps
     * <p>Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
     * (O(1) extra beyond that bitmap; it does not grow with n)
     */
    public static List<Integer> findMissingBitmap(int[] numbers, int upper) {
        if (upper < 0) {
            throw new IllegalArgumentException("upper must not be negative");
        }
        byte[] bitmap = new byte[(upper >> 3) + 1];
        for (int value : numbers) {
            if (value < 1 || value > upper) {
                throw new IllegalArgumentException(value + " is not an integer from 1 to " + upper);
            }
            int index = value >> 3;
            int bit = 1 << (value & 7);
            if ((bitmap[index] & bit) != 0) {
                throw new IllegalArgumentException(value + " appears more than once");
            }
            bitmap[index] = (byte) (bitmap[index] | bit);
        }
        List<Integer> missing = new ArrayList<>();
        for (int value = 1; value <= upper; value++) {
            if ((bitmap[value >> 3] & (1 << (value & 7))) == 0) {
                missing.add(value);
            }
        }
        return missing;
    }

    /** Same as {@link #findMissingBySorting(int[], int)} with upper = 1,000,000. */
    public static List<Integer> findMissingBySorting(int[] numbers) {
        return findMissingBySorting(numbers, DEFAULT_UPPER);
    }

    /**
     * Alternative that needs no extra bitmap when the array may be sorted in place: sort, then walk the sorted
     * array and the expected values 1..upper together and report the gaps. Validation is the same as for the
     * bitmap version (IllegalArgumentException).
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
     */
    public static List<Integer> findMissingBySorting(int[] numbers, int upper) {
        int[] ordered = numbers.clone();
        Arrays.sort(ordered);
        List<Integer> missing = new ArrayList<>();
        long expected = 1;
        for (int value : ordered) {
            if (value < 1 || value > upper) {
                throw new IllegalArgumentException(value + " is not an integer from 1 to " + upper);
            }
            if (value < expected) {
                throw new IllegalArgumentException(value + " appears more than once");
            }
            for (long gap = expected; gap < value; gap++) {
                missing.add((int) gap);
            }
            expected = (long) value + 1;
        }
        for (long gap = expected; gap <= upper; gap++) {
            missing.add((int) gap);
        }
        return missing;
    }

    /** Same as {@link #findMissingBySetDifference(int[], int)} with upper = 1,000,000. */
    public static List<Integer> findMissingBySetDifference(int[] numbers) {
        return findMissingBySetDifference(numbers, DEFAULT_UPPER);
    }

    /**
     * Independent oracle: the set of all values 1..upper minus the set of values present, in increasing order.
     */
    public static List<Integer> findMissingBySetDifference(int[] numbers, int upper) {
        Set<Integer> present = new HashSet<>();
        for (int value : numbers) {
            present.add(value);
        }
        List<Integer> missing = new ArrayList<>();
        for (int value = 1; value <= upper; value++) {
            if (!present.contains(value)) {
                missing.add(value);
            }
        }
        return missing;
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
        List<Integer> list = new ArrayList<>();
        for (int value : values) {
            list.add(value);
        }
        return list;
    }

    public static void main(String[] args) {
        Random rng = new Random(190);
        List<Integer> everything = new ArrayList<>();
        for (int value = 1; value <= 1_000_000; value++) {
            everything.add(value);
        }
        Collections.shuffle(everything, rng);
        List<Integer> missing = new ArrayList<>(everything.subList(0, 1000));
        Collections.sort(missing);
        int[] present = new int[999_000];                     // the remaining values, already in shuffled order
        for (int i = 0; i < present.length; i++) {
            present[i] = everything.get(1000 + i);
        }

        List<Integer> result = findMissingBitmap(present);
        check(1, result.equals(missing) && result.size() == 1000,
                "the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found "
                        + result.size());

        result = findMissingBySorting(present);
        check(2, result.equals(missing), "the sorting method finds the same 1000 numbers (O(n log n))");

        check(3, findMissingBySetDifference(present).equals(missing), "the set-difference oracle agrees");

        int[][] numbersCases = {{}, {1, 2, 3}, {3, 1}, {5}, {1}, {}};
        int[] uppers = {5, 3, 4, 5, 1, 0};
        List<List<Integer>> expectedCases = List.of(listOf(1, 2, 3, 4, 5), listOf(), listOf(2, 4), listOf(1, 2, 3, 4),
                listOf(), listOf());
        int testNumber = 3;
        for (int i = 0; i < numbersCases.length; i++) {
            testNumber++;
            List<Integer> bitmap = findMissingBitmap(numbersCases[i], uppers[i]);
            List<Integer> sorting = findMissingBySorting(numbersCases[i], uppers[i]);
            List<Integer> oracle = findMissingBySetDifference(numbersCases[i], uppers[i]);
            boolean ok = bitmap.equals(expectedCases.get(i)) && sorting.equals(expectedCases.get(i))
                    && oracle.equals(expectedCases.get(i));
            check(testNumber, ok, Arrays.toString(numbersCases[i]) + " within 1.." + uppers[i] + " | Expected: "
                    + expectedCases.get(i) + ", Got: " + bitmap);
        }

        testNumber++;
        // The Python test also feeds 1.5, "2" and True; an int[] cannot hold those, so only the int cases remain.
        int[][] badInputs = {{0, 1}, {1, 6}, {1, 1}, {-3}};
        List<String> accepted = new ArrayList<>();
        for (int[] numbers : badInputs) {
            try {
                findMissingBitmap(numbers, 5);
                accepted.add("findMissingBitmap " + Arrays.toString(numbers));
            } catch (IllegalArgumentException expected) {
                // rejected, as required
            }
            try {
                findMissingBySorting(numbers, 5);
                accepted.add("findMissingBySorting " + Arrays.toString(numbers));
            } catch (IllegalArgumentException expected) {
                // rejected, as required
            }
        }
        check(testNumber, accepted.isEmpty(), "out-of-range and repeated values are rejected | Accepted: " + accepted);

        testNumber++;
        int bad = 0;
        String firstBad = "[]";
        for (int round = 0; round < 500; round++) {
            int upper = 1 + rng.nextInt(60);
            List<Integer> values = new ArrayList<>();
            for (int v = 1; v <= upper; v++) {
                values.add(v);
            }
            Collections.shuffle(values, rng);
            int[] numbers = values.subList(0, rng.nextInt(upper + 1)).stream().mapToInt(Integer::intValue).toArray();
            List<Integer> expected = findMissingBySetDifference(numbers, upper);
            if (!findMissingBitmap(numbers, upper).equals(expected) || !findMissingBySorting(numbers, upper).equals(expected)) {
                if (bad == 0) {
                    firstBad = "(" + upper + ", " + Arrays.toString(numbers) + ")";
                }
                bad++;
            }
        }
        check(testNumber, bad == 0, "500 seeded random small cases match the oracle | Bad: " + firstBad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
