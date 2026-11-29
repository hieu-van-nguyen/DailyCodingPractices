/*
 * This problem was asked by Netflix.
 *
 * Given a sorted list of integers of length N, determine if an element x is
 * in the list without performing any multiplication, division, or bit-shift
 * operations.
 *
 * Do this in O(log N) time
 */

import java.util.Arrays;
import java.util.Random;
import java.util.function.IntUnaryOperator;

public final class FibonacciSearch {

    private FibonacciSearch() {
    }

    /**
     * Fibonacci search: like binary search, but the probe positions come from Fibonacci numbers, so the interval
     * is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
     * or a shift to find the middle).
     *
     * <p>Let F(k) be the smallest Fibonacci number &gt;= N. Keep three consecutive ones (fibM = F(k), fib1 = F(k-1),
     * fib2 = F(k-2)) and {@code offset}, the last index known to be smaller than x. Probe index offset + fib2:
     * <ul>
     * <li>value &lt; x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
     * window down by one, offset = probe;</li>
     * <li>value &gt; x: the target lies before the probe, in F(k-2) slots: step the window down by two;</li>
     * <li>equal: found.</li>
     * </ul>
     * The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
     * probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
     * (offset + 1), so it is tested separately.
     *
     * <p>Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
     * and - on integers.
     *
     * <p>Time Complexity: O(log N)
     * <p>Space Complexity: O(1)
     */
    public static int fibonacciSearch(int[] sortedList, int x) {
        return fibonacciSearch(sortedList.length, i -> sortedList[i], x);
    }

    /**
     * Same search over a read-only view: {@code at} returns the element at an index in [0, length). It lets the
     * tests count how many elements are read.
     */
    public static int fibonacciSearch(int length, IntUnaryOperator at, int x) {
        int n = length;
        if (n == 0) {
            return -1;
        }

        long fib2 = 0;
        long fib1 = 1;
        long fibM = fib2 + fib1;
        while (fibM < n) {
            fib2 = fib1;
            fib1 = fibM;
            fibM = fib2 + fib1;
        }

        long offset = -1;
        while (fibM > 1) {
            int probe = (int) Math.min(offset + fib2, n - 1);
            int value = at.applyAsInt(probe);
            if (value < x) {
                fibM = fib1;
                fib1 = fib2;
                fib2 = fibM - fib1;
                offset = probe;
            } else if (value > x) {
                fibM = fib2;
                fib1 = fib1 - fib2;
                fib2 = fibM - fib1;
            } else {
                return probe;
            }
        }

        if (fib1 != 0 && offset + 1 < n && at.applyAsInt((int) (offset + 1)) == x) {
            return (int) (offset + 1);
        }
        return -1;
    }

    /** The yes/no answer the prompt asks for. */
    public static boolean contains(int[] sortedList, int x) {
        return fibonacciSearch(sortedList, x) != -1;
    }

    /** The yes/no answer over a read-only view (see {@link #fibonacciSearch(int, IntUnaryOperator, int)}). */
    public static boolean contains(int length, IntUnaryOperator at, int x) {
        return fibonacciSearch(length, at, x) != -1;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean linearContains(int[] values, int x) {
        for (int v : values) {
            if (v == x) {
                return true;
            }
        }
        return false;
    }

    public static void main(String[] args) {
        int[] data = {2, 3, 5, 8, 13, 21, 34, 55, 89};
        check(1, contains(data, 21), "present element | Expected: true");
        check(2, !contains(data, 22), "absent element | Expected: false");
        check(3, !contains(new int[]{}, 5), "empty list");
        check(4, contains(new int[]{7}, 7) && !contains(new int[]{7}, 8), "single element");
        check(5, contains(data, 2) && contains(data, 89) && !contains(data, 1) && !contains(data, 90),
                "both ends and values outside the range");

        boolean ok = true;
        for (int v : data) {
            int index = fibonacciSearch(data, v);
            ok &= index >= 0 && data[index] == v;
        }
        check(6, ok, "the returned index really holds the value");

        Random rng = new Random(98);
        int badCount = 0;
        String firstBad = "none";
        for (int n = 0; n < 60; n++) {
            for (int rep = 0; rep < 8; rep++) {
                int[] values = new int[n];
                for (int i = 0; i < n; i++) {
                    values[i] = rng.nextInt(2 * n + 1);                  // duplicates allowed
                }
                Arrays.sort(values);
                for (int x = -2; x < 2 * n + 3; x++) {
                    int index = fibonacciSearch(values, x);
                    if ((index != -1) != linearContains(values, x) || (index != -1 && values[index] != x)) {
                        if (badCount == 0) {
                            firstBad = Arrays.toString(values) + " x=" + x + " index=" + index;
                        }
                        badCount++;
                    }
                }
            }
        }
        check(7, badCount == 0, "every size 0..59, random lists with duplicates, every query value: agrees with a "
                + "linear scan | Bad: " + badCount + " (first: " + firstBad + ")");

        int n = 100_000;
        int[] big = new int[n];
        for (int i = 0; i < n; i++) {
            big[i] = 3 * i;
        }
        int bitLength = 32 - Integer.numberOfLeadingZeros(n);
        int limit = 2 * bitLength + 4;
        int worst = 0;
        int wrong = 0;
        int[] queries = new int[310];
        int[] fixedQueries = {0, 3, 3 * (n - 1), 1, 3 * n, -5, 3 * (n / 2), 99_999, 150_000, 149_997};
        System.arraycopy(fixedQueries, 0, queries, 0, fixedQueries.length);
        for (int i = fixedQueries.length; i < queries.length; i++) {
            queries[i] = -5 + rng.nextInt(3 * n + 10);
        }
        for (int x : queries) {
            int[] reads = {0};
            boolean found = contains(n, index -> {
                if (index < 0 || index >= n) {
                    throw new IndexOutOfBoundsException("probe " + index + " outside the list");
                }
                reads[0]++;
                return big[index];
            }, x);
            worst = Math.max(worst, reads[0]);
            if (found != (x % 3 == 0 && 0 <= x && x < 3 * n)) {
                wrong++;
            }
        }
        check(8, wrong == 0 && worst <= limit, "N = " + n + ": correct answers and at most " + worst
                + " reads (limit " + limit + ", log2 N = " + bitLength + ") | Wrong: " + wrong);

        // The Python test 9 inspects the function's AST for forbidden operators; Java has no equivalent in a
        // single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
        // int values (the Fibonacci window is tracked in longs, so nothing overflows) and for duplicate runs.
        int[] extreme = {Integer.MIN_VALUE, -5, 0, 7, Integer.MAX_VALUE - 1, Integer.MAX_VALUE};
        boolean extremeOk = true;
        for (int v : extreme) {
            int index = fibonacciSearch(extreme, v);
            extremeOk &= index >= 0 && extreme[index] == v;
        }
        extremeOk &= !contains(extreme, 1) && !contains(extreme, Integer.MIN_VALUE + 1)
                && !contains(extreme, Integer.MAX_VALUE - 2);
        check(9, extremeOk, "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not");

        int[] runs = {1, 1, 1, 4, 4, 4, 4, 9, 9};
        boolean runsOk = true;
        for (int v : new int[]{1, 4, 9}) {
            int index = fibonacciSearch(runs, v);
            runsOk &= index >= 0 && runs[index] == v;
        }
        runsOk &= !contains(runs, 0) && !contains(runs, 5) && !contains(runs, 10);
        check(10, runsOk, "duplicate runs: any index holding the value is returned, absent values are rejected");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
