/*
 * This problem was asked by Microsoft.
 *
 * A number is considered perfect if its digits sum up to exactly 10.
 *
 * Given a positive integer n, return the n-th perfect number.
 *
 * For example, given 1, you should return 19. Given 2, you should return
 * 28.
 */

public final class NthPerfectNumber {

    private NthPerfectNumber() {
    }

    /** Sum of the decimal digits of a non-negative number (0 for 0 or any non-positive input). */
    public static long digitSum(long num) {
        long total = 0;
        while (num > 0) {
            total += num % 10;
            num /= 10;
        }
        return total;
    }

    /**
     * Brute force: walk positive integers in order, keep a running count of how many have had a digit sum of
     * exactly 10, and stop on the n-th one. Perfect numbers (by this digit-sum-10 definition) are dense enough
     * among the integers that this converges quickly for any reasonably sized n. (For n below 1 the loop never
     * runs and 0 is returned, as in the Python version.)
     *
     * <p>Time Complexity: O(k), where k is the value of the n-th perfect number found (each candidate costs
     * O(log k) to sum its digits)
     * <p>Space Complexity: O(1)
     */
    public static long nthPerfectNumber(long n) {
        long count = 0;
        long candidate = 0;
        while (count < n) {
            candidate++;
            if (digitSum(candidate) == 10) {
                count++;
            }
        }
        return candidate;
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
        long[][] testCases = {
            {1, 19},
            {2, 28},
            {3, 37},
            {10, 109},
        };

        for (int i = 0; i < testCases.length; i++) {
            long result = nthPerfectNumber(testCases[i][0]);
            check(i + 1, result == testCases[i][1], "nthPerfectNumber(" + testCases[i][0] + ") | Expected: "
                    + testCases[i][1] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
