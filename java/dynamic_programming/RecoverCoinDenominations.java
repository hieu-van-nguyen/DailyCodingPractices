/*
 * This problem was asked by Snapchat.
 *
 * You are given an array of length N, where each element i represents the
 * number of ways we can produce i units of change. For example, [1, 0, 1, 1,
 * 2] would indicate that there is only one way to make 0, 2, or 3 units, and
 * two ways of making 4 units.
 *
 * Given such an array, determine the denominations that must be in use. In
 * the case above, for example, there must be coins with value 2, 3, and 4
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class RecoverCoinDenominations {

    private RecoverCoinDenominations() {
    }

    /**
     * The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
     * order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
     * the result is still {@code [1]} (the Python {@code [1] + [0] * (n - 1)} behaves the same way). Coins must be
     * positive; counts that overflow a long throw {@link ArithmeticException}.
     *
     * <p>Time Complexity: O(coins * n)
     * <p>Space Complexity: O(n)
     */
    public static long[] waysFromCoins(int[] coins, int n) {
        long[] ways = new long[Math.max(n, 1)];
        ways[0] = 1;
        for (int coin : coins) {
            if (coin < 1) {
                throw new IllegalArgumentException("coins must be positive");
            }
            for (int amount = coin; amount < n; amount++) {
                ways[amount] = Math.addExact(ways[amount], ways[amount - coin]);
            }
        }
        return ways;
    }

    /**
     * Runs the coin-change DP in reverse. Keep {@code current}, the ways array produced by the coins found so far
     * (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
     * <ul>
     * <li>if current[i] == ways[i], no coin of value i is needed;</li>
     * <li>if current[i] &lt; ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
     * way to make i: the coin by itself), so i is a denomination: add it to {@code current} with the usual
     * unbounded update;</li>
     * <li>if current[i] &gt; ways[i], no set of coins fits: IllegalArgumentException.</li>
     * </ul>
     * Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
     * {@code current} must equal {@code ways} exactly (e.g. a shortfall of 2 at one amount is impossible: a single
     * new coin only adds 1), otherwise IllegalArgumentException.
     *
     * <p>The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
     * be 1 (one way, using no coins), and the array must not be empty (or null). A count that would overflow a
     * long can never equal the (long) target, so it is reported as an invalid array as well.
     *
     * <p>Time Complexity: O(N * D), D = number of denominations found (at most N)
     * <p>Space Complexity: O(N)
     */
    public static List<Integer> recoverDenominations(long[] ways) {
        if (ways == null || ways.length == 0 || ways[0] != 1) {
            throw new IllegalArgumentException("ways[0] must be 1: there is exactly one way to make 0");
        }
        for (long w : ways) {
            if (w < 0) {
                throw new IllegalArgumentException("counts must be non-negative integers");
            }
        }
        int n = ways.length;
        long[] current = new long[n];
        current[0] = 1;
        List<Integer> coins = new ArrayList<>();
        try {
            for (int amount = 1; amount < n; amount++) {
                if (current[amount] > ways[amount]) {
                    throw new IllegalArgumentException(
                            "no coin set gives " + ways[amount] + " ways to make " + amount);
                }
                if (current[amount] < ways[amount]) {
                    coins.add(amount);
                    for (int total = amount; total < n; total++) {
                        current[total] = Math.addExact(current[total], current[total - amount]);
                    }
                }
            }
        } catch (ArithmeticException overflow) {
            throw new IllegalArgumentException("the array is not the ways-to-make-change of any set of coins");
        }
        if (!Arrays.equals(current, ways)) {
            throw new IllegalArgumentException("the array is not the ways-to-make-change of any set of coins");
        }
        return coins;
    }

    /**
     * Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
     * array going forward, and return the subsets that match (there is at most one).
     */
    public static List<List<Integer>> denominationsBySubsets(long[] ways) {
        int n = ways.length;
        List<List<Integer>> matches = new ArrayList<>();
        int values = Math.max(n - 1, 0);
        for (int mask = 0; mask < (1 << values); mask++) {
            List<Integer> coins = new ArrayList<>();
            for (int bit = 0; bit < values; bit++) {
                if ((mask & (1 << bit)) != 0) {
                    coins.add(bit + 1);
                }
            }
            if (Arrays.equals(waysFromCoins(toArray(coins), n), ways)) {
                matches.add(coins);
            }
        }
        return matches;
    }

    private static int[] toArray(List<Integer> list) {
        int[] result = new int[list.size()];
        for (int i = 0; i < result.length; i++) {
            result[i] = list.get(i);
        }
        return result;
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
        List<Integer> prompt = recoverDenominations(new long[]{1, 0, 1, 1, 2});
        check(1, prompt.equals(List.of(2, 3, 4)), "prompt example | Expected: [2, 3, 4], Got: " + prompt);
        check(2, Arrays.equals(waysFromCoins(new int[]{2, 3, 4}, 5), new long[]{1, 0, 1, 1, 2}),
                "going forward from [2, 3, 4] gives the prompt's array back");

        long[][] waysCases = {
            {1},
            {1, 1},
            {1, 1, 1, 1, 1},                          // only pennies: one way to make anything
            {1, 1, 2, 2, 3, 3},
            {1, 0, 1, 0, 1, 0, 1},
            {1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14},     // partitions into parts of size at most 3
        };
        List<List<Integer>> expecteds = List.of(
                List.of(), List.of(1), List.of(1), List.of(1, 2), List.of(2), List.of(1, 2, 3));
        int number = 2;
        for (int i = 0; i < waysCases.length; i++) {
            number++;
            List<Integer> result = recoverDenominations(waysCases[i]);
            long[] forward = waysFromCoins(toArray(result), waysCases[i].length);
            check(number, result.equals(expecteds.get(i)) && Arrays.equals(forward, waysCases[i]),
                    "ways=" + Arrays.toString(waysCases[i]) + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        number++;
        // The Python case [1, 0.5] (a non-integer count) cannot be expressed with long[]; null stands in for it.
        long[][] invalid = {{}, {0}, {2}, {1, 2}, {1, 0, 0, 2}, {1, 3, 3}, {1, -1}, null};
        List<String> errors = new ArrayList<>();
        for (long[] bad : invalid) {
            try {
                recoverDenominations(bad);
                errors.add(Arrays.toString(bad));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(number, errors.isEmpty(),
                "arrays no coin set can produce raise IllegalArgumentException | Accepted: " + errors);

        number++;
        java.util.Random rng = new java.util.Random(129);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            int n = 1 + rng.nextInt(30);
            List<Integer> coins = new ArrayList<>();
            if (n > 1) {
                List<Integer> pool = new ArrayList<>();
                for (int v = 1; v < n; v++) {
                    pool.add(v);
                }
                java.util.Collections.shuffle(pool, rng);
                int size = rng.nextInt(Math.min(5, n - 1) + 1);
                coins.addAll(pool.subList(0, size));
                java.util.Collections.sort(coins);
            }
            long[] ways = waysFromCoins(toArray(coins), n);
            // only coins that fit below n leave a trace in the first n entries; all of them do here
            if (!recoverDenominations(ways).equals(coins)) {
                bad.add(coins + " n=" + n);
            }
        }
        check(number, bad.isEmpty(),
                "500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: "
                        + bad.subList(0, Math.min(2, bad.size())));

        number++;
        List<String> badArrays = new ArrayList<>();
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 1500; round++) {
            int n = 1 + rng.nextInt(8);
            long[] ways = new long[n];
            ways[0] = 1;
            for (int i = 1; i < n; i++) {
                ways[i] = rng.nextInt(4);
            }
            List<List<Integer>> oracle = denominationsBySubsets(ways);
            List<Integer> result;
            try {
                result = recoverDenominations(ways);
            } catch (IllegalArgumentException e) {
                result = null;
            }
            if (result != null) {
                validCount++;
            } else {
                invalidCount++;
            }
            if ((oracle.isEmpty() && result != null) || (!oracle.isEmpty() && !oracle.get(0).equals(result))
                    || oracle.size() > 1) {
                badArrays.add(Arrays.toString(ways));
            }
        }
        boolean ok = badArrays.isEmpty() && validCount > 100 && invalidCount > 100;
        check(number, ok, "1500 seeded random small arrays: accepted exactly when some coin set produces them, "
                + "with the same answer as trying every subset (" + validCount + " valid, " + invalidCount
                + " not) | Bad: " + badArrays.subList(0, Math.min(2, badArrays.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
