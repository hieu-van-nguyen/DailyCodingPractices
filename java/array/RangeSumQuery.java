/*
 * This problem was asked by Goldman Sachs.
 *
 * Given a list of numbers L, implement a method sum(i, j) which returns
 * the sum from the sublist L[i:j] (including i, excluding j).
 *
 * For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
 * sum([2, 3]), which is 5.
 *
 * You can assume that you can do some pre-processing. sum() should be
 * optimized over the pre-processing step.
 */

public final class RangeSumQuery {

    private RangeSumQuery() {
    }

    /**
     * Pre-processing builds prefix sums: prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
     * sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long the range is.
     *
     * <p>Bounds follow Python slice semantics (not Java's exceptions): indices are clamped to [0, L.length] and an
     * empty or reversed range sums to 0. The original array is not kept (the prefix sums are a copy of the
     * information), so later changes to it don't affect results. Sums are longs.
     *
     * <p>Time Complexity: O(n) pre-processing, O(1) per sum()
     * <p>Space Complexity: O(n)
     */
    public static final class RangeSum {
        private final long[] prefix;

        public RangeSum(int[] values) {
            prefix = new long[values.length + 1];
            for (int k = 0; k < values.length; k++) {
                prefix[k + 1] = prefix[k] + values[k];
            }
        }

        /** Sum of L[i:j] (including i, excluding j), with i and j clamped to [0, L.length]; empty/reversed gives 0. */
        public long sum(int i, int j) {
            int n = prefix.length - 1;
            i = Math.max(0, Math.min(i, n));
            j = Math.max(0, Math.min(j, n));
            if (i >= j) {
                return 0;
            }
            return prefix[j] - prefix[i];
        }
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
        int[] values = {1, 2, 3, 4, 5};
        RangeSum rs = new RangeSum(values);

        Object[][] cases = {
                {1, 3, 5L, "prompt example sum([2, 3])"},
                {0, 5, 15L, "full range"},
                {0, 0, 0L, "empty range"},
                {2, 2, 0L, "empty range in the middle"},
                {4, 5, 5L, "last element"},
                {0, 1, 1L, "first element"},
                {3, 1, 0L, "reversed range"},
                {-2, 2, 3L, "negative start clamps to 0, like a slice"},
                {3, 99, 9L, "end beyond the list clamps to len(L)"},
        };
        int number = 0;
        for (Object[] c : cases) {
            number++;
            int i = (Integer) c[0];
            int j = (Integer) c[1];
            long want = (Long) c[2];
            long result = rs.sum(i, j);
            check(number, result == want,
                    "sum(" + i + ", " + j + ") " + c[3] + " | Expected: " + want + ", Got: " + result);
        }

        number++;
        RangeSum empty = new RangeSum(new int[0]);
        check(number, empty.sum(0, 0) == 0 && empty.sum(0, 5) == 0, "empty list");

        number++;
        RangeSum neg = new RangeSum(new int[]{5, -3, 2, -8, 4});
        boolean ok = neg.sum(0, 5) == 0 && neg.sum(1, 4) == -9 && neg.sum(3, 4) == -8;
        check(number, ok, "negative values");

        number++;
        int[] source = {1, 2, 3};
        RangeSum snapshotRs = new RangeSum(source);
        source[0] = 100;
        check(number, snapshotRs.sum(0, 3) == 6, "later edits to the source list don't change results");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
