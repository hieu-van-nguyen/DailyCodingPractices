/*
 * This problem was asked by Amazon.
 *
 * There exists a staircase with N steps, and you can climb up either 1 or 2
 * steps at a time. Given N, write a function that returns the number of
 * unique ways you can climb the staircase. The order of the steps matters.
 *
 * For example, if N is 4, then there are 5 unique ways:
 *
 * 1, 1, 1, 1
 * 2, 1, 1
 * 1, 2, 1
 * 1, 1, 2
 * 2, 2
 *
 * What if, instead of being able to climb 1 or 2 steps at a time, you could
 * climb any number from a set of positive integers X? For example, if
 * X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.
 */

import java.util.Set;

public final class ClimbingStairs {

    private ClimbingStairs() {
    }

    /**
     * Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
     * the last two values matter.
     *
     * <p>Results are longs: the answer is Fibonacci(n + 1), which fits for n up to 91; larger n throws
     * {@link ArithmeticException} (via {@code Math.addExact}) instead of silently overflowing. A negative n
     * returns 0.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long climbStairs(int n) {
        if (n < 0) {
            return 0;
        }

        long prev = 1;      // ways(0) = 1 (one way: take no steps)
        long curr = 0;      // ways(-1) = 0
        for (int i = 0; i < n; i++) {
            long next = Math.addExact(curr, prev);
            curr = prev;
            prev = next;
        }

        return prev;
    }

    /**
     * Generalized follow-up: at each point you may climb any amount in {@code steps} (a set of positive
     * integers). dp[i] = sum(dp[i - s] for s in steps if i - s >= 0), with dp[0] = 1. Duplicates cannot occur
     * because steps is a set. Counts use long with {@code Math.addExact}, so an overflowing count throws
     * {@link ArithmeticException}. A negative n returns 0.
     *
     * <p>Time Complexity: O(n * steps.size())
     * <p>Space Complexity: O(n)
     */
    public static long climbStairsWithSteps(int n, Set<Integer> steps) {
        if (n < 0) {
            return 0;
        }

        long[] dp = new long[n + 1];
        dp[0] = 1;

        for (int i = 1; i <= n; i++) {
            long sum = 0;
            for (int s : steps) {
                if (i - s >= 0) {
                    sum = Math.addExact(sum, dp[i - s]);
                }
            }
            dp[i] = sum;
        }

        return dp[n];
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
        int[][] testCases = {
            {4, 5},
            {1, 1},
            {2, 2},
            {0, 1},
            {5, 8},
        };
        int number = 0;
        for (int[] testCase : testCases) {
            number++;
            long result = climbStairs(testCase[0]);
            check(number, result == testCase[1], "N: " + testCase[0] + " | Expected: " + testCase[1] + ", Got: " + result);
        }

        // Follow-up: arbitrary step set X
        int[] followUpN = {4, 4, 0, 2, 6};
        Set<?>[] followUpSteps = {Set.of(1, 2), Set.of(1, 3, 5), Set.of(1, 3, 5), Set.of(3, 5), Set.of(1, 3, 5)};
        long[] followUpExpected = {
            5,          // same as the base problem
            3,          // 1+1+1+1, 1+3, 3+1
            1,
            0,          // can't reach 2 with only 3s and 5s
            8,          // f(6)=f(5)+f(3)+f(1)=5+2+1=8
        };
        for (int i = 0; i < followUpN.length; i++) {
            number++;
            @SuppressWarnings("unchecked")
            Set<Integer> steps = (Set<Integer>) followUpSteps[i];
            long result = climbStairsWithSteps(followUpN[i], steps);
            check(number, result == followUpExpected[i], "Follow-up " + (i + 1) + " | N: " + followUpN[i] + ", X: " + steps
                    + " | Expected: " + followUpExpected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
