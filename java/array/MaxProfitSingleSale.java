/*
 * This problem was asked by Facebook.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock once. You must
 * buy before you can sell it.
 *
 * For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
 * could buy the stock at 5 dollars and sell it at 10 dollars.
 */

import java.util.Arrays;

public final class MaxProfitSingleSale {

    private MaxProfitSingleSale() {
    }

    /**
     * Single pass tracking the lowest price seen so far; at each day, the best possible profit from selling today
     * is today's price minus that running minimum. No future information is needed to know the best buy point up
     * to any given day. An empty array (or one that never rises) gives 0, meaning no trade. The profit is a
     * {@code long} so that differences of extreme int prices cannot overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long maxProfit(int[] prices) {
        if (prices.length == 0) {
            return 0;
        }

        int minPriceSoFar = prices[0];
        long bestProfit = 0;

        for (int i = 1; i < prices.length; i++) {
            bestProfit = Math.max(bestProfit, (long) prices[i] - minPriceSoFar);
            minPriceSoFar = Math.min(minPriceSoFar, prices[i]);
        }

        return bestProfit;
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
        int[][] inputs = {
                {9, 11, 8, 5, 7, 10},
                {},
                {5},
                {7, 6, 5, 4, 3},    // strictly decreasing, never profitable
                {1, 2, 3, 4, 5},    // strictly increasing, buy first sell last
                {3, 3, 3},          // no movement
        };
        long[] expected = {5, 0, 0, 0, 4, 0};

        for (int i = 0; i < inputs.length; i++) {
            long result = maxProfit(inputs[i]);
            check(i + 1, result == expected[i],
                    "Input: " + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
