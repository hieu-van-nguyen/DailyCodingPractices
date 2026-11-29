/*
 * This problem was asked by Spotify.
 *
 * Write a function, throwDice(N, faces, total), that determines how many
 * ways it is possible to throw N dice with some number of faces each to get a
 * specific total.
 *
 * For example, throwDice(3, 6, 7) should equal 15
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

public final class ThrowDiceWays {

    private ThrowDiceWays() {
    }

    /**
     * Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is what
     * gives 15 for three six-sided dice summing to 7.
     *
     * <p>DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
     * value 1..faces, so
     * <pre>
     * new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
     * </pre>
     * a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed,
     * so one die costs O(total) rather than O(total * faces). Sums above {@code total} are never needed and are
     * not stored. The counts are {@link BigInteger}s because they grow like faces^n (the tests use 6^60).
     *
     * <p>n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Throws
     * IllegalArgumentException for negative n or faces; a negative total has 0 ways. The table holds total + 1
     * entries, so total must fit an int array.
     *
     * <p>Time Complexity: O(n * total)
     * <p>Space Complexity: O(total)
     */
    public static BigInteger throwDice(int n, int faces, int total) {
        if (n < 0 || faces < 0) {
            throw new IllegalArgumentException("n and faces must not be negative");
        }
        if (total < 0) {
            return BigInteger.ZERO;
        }

        BigInteger[] ways = new BigInteger[total + 1];
        java.util.Arrays.fill(ways, BigInteger.ZERO);
        ways[0] = BigInteger.ONE;
        for (int die = 0; die < n; die++) {
            BigInteger[] next = new BigInteger[total + 1];
            BigInteger window = BigInteger.ZERO;                   // sum of ways[t - faces .. t - 1]
            for (int t = 0; t <= total; t++) {
                next[t] = window;
                window = window.add(ways[t]);
                if (t - faces >= 0) {
                    window = window.subtract(ways[t - faces]);
                }
            }
            ways = next;
        }
        return ways[total];
    }

    /** Independent oracle: enumerate every outcome (a plain recursion over the dice). */
    public static long throwDiceBruteForce(int n, int faces, int total) {
        if (n == 0) {
            return total == 0 ? 1 : 0;
        }
        long count = 0;
        for (int face = 1; face <= faces; face++) {
            count += throwDiceBruteForce(n - 1, faces, total - face);
        }
        return count;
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
        int[][] cases = {
            {3, 6, 7}, {2, 6, 7}, {1, 6, 3}, {1, 6, 7}, {2, 6, 12}, {2, 6, 13}, {3, 6, 10}, {3, 6, 3}, {3, 6, 18},
            {3, 6, 2}, {4, 6, 14}, {2, 2, 3}, {5, 1, 5}, {0, 6, 0}, {0, 6, 1}, {3, 0, 0}, {2, 6, -1},
        };
        long[] expecteds = {15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0};
        int number = 0;
        for (int i = 0; i < cases.length; i++) {
            number++;
            BigInteger result = throwDice(cases[i][0], cases[i][1], cases[i][2]);
            check(number, result.equals(BigInteger.valueOf(expecteds[i])), "throwDice(" + cases[i][0] + ", "
                    + cases[i][1] + ", " + cases[i][2] + ") | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        List<String> bad = new ArrayList<>();
        for (int n = 0; n < 5; n++) {
            for (int faces = 0; faces < 6; faces++) {
                for (int total = -1; total < 27; total++) {
                    if (!throwDice(n, faces, total).equals(BigInteger.valueOf(throwDiceBruteForce(n, faces, total)))) {
                        bad.add("(" + n + ", " + faces + ", " + total + ")");
                    }
                }
            }
        }
        check(number, bad.isEmpty(), "n 0..4, faces 0..5, every total: matches full enumeration | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        bad = new ArrayList<>();
        for (int n = 1; n < 7; n++) {
            for (int faces = 1; faces < 8; faces++) {
                for (int total = 0; total < n * faces + 3; total++) {
                    if (!throwDice(n, faces, total).equals(throwDice(n, faces, n * (faces + 1) - total))) {
                        bad.add("(" + n + ", " + faces + ", " + total + ")");
                    }
                }
            }
        }
        check(number, bad.isEmpty(), "symmetry: total t and N*(faces+1) - t have equally many ways | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        int n = 60;
        int faces = 6;
        BigInteger everything = BigInteger.ZERO;
        for (int total = 0; total <= n * faces; total++) {
            everything = everything.add(throwDice(n, faces, total));
        }
        check(number, everything.equals(BigInteger.valueOf(faces).pow(n)),
                "60 dice: counts over all totals add up to exactly 6^60");

        number++;
        int[][] invalidArgs = {{-1, 6, 3}, {2, -1, 3}};
        for (int[] args2 : invalidArgs) {
            String label = "(" + args2[0] + ", " + args2[1] + ", " + args2[2] + ")";
            try {
                throwDice(args2[0], args2[1], args2[2]);
                check(number, false, label + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
                check(number, true, label + " raises IllegalArgumentException");
            }
            number++;
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
