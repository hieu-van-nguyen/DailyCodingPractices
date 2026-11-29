/*
 * This problem was asked by Bloomberg.
 *
 * There are N prisoners standing in a circle, waiting to be executed. The
 * executions are carried out starting with the kth person, and removing
 * every successive kth person going clockwise until there is no one left.
 *
 * Given N and k, write an algorithm to determine where a prisoner should
 * stand in order to be the last survivor.
 *
 * For example, if N = 5 and k = 2, the order of executions would be
 * [2, 4, 1, 5, 3], so you should return 3.
 *
 * Bonus: Find an O(log N) solution if k = 2
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class JosephusProblem {

    private JosephusProblem() {
    }

    /**
     * The Josephus recurrence. With one prisoner the survivor is position 0 (counting from 0). After the first
     * execution of a circle of m, the count restarts k places further round with m - 1 people, so the survivor
     * of m, in the numbering of the larger circle, is (survivor of m - 1 + k) mod m. Build up from m = 1 to n,
     * then add 1 for the prompt's 1-based positions. (k is reduced mod m first so the sum cannot overflow a long.)
     *
     * <p>Throws {@link IllegalArgumentException} if n or k is below 1.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long lastSurvivor(long n, long k) {
        if (n < 1 || k < 1) {
            throw new IllegalArgumentException("n and k must be at least 1");
        }

        long survivor = 0;
        for (long people = 2; people <= n; people++) {
            survivor = (survivor + k % people) % people;
        }
        return survivor + 1;
    }

    /**
     * Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with 2^m the highest power of two not
     * above n and 0 <= L < 2^m; the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by one
     * place, moving the leading 1 to the end. (After the first L executions only 2^m people remain, and in such
     * a circle the person who started the counting always survives; that person is at position 2L + 1.)
     *
     * <p>Throws {@link IllegalArgumentException} if n is below 1.
     *
     * <p>Time Complexity: O(log n)
     * <p>Space Complexity: O(1)
     */
    public static long lastSurvivorK2(long n) {
        if (n < 1) {
            throw new IllegalArgumentException("n must be at least 1");
        }
        long highestPower = Long.highestOneBit(n);
        return 2 * (n - highestPower) + 1;
    }

    /** Independent oracle: literally simulate the circle and record who is executed, in order. */
    public static List<Integer> executionOrder(int n, int k) {
        List<Integer> people = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            people.add(i);
        }
        List<Integer> order = new ArrayList<>();
        int index = 0;
        while (!people.isEmpty()) {
            index = (index + k - 1) % people.size();
            order.add(people.remove(index));
        }
        return order;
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
        List<Integer> order = executionOrder(5, 2);
        check(1, order.equals(Arrays.asList(2, 4, 1, 5, 3)),
                "simulated order for N=5, k=2 matches the prompt | Got: " + order);

        long result = lastSurvivor(5, 2);
        check(2, result == 3, "prompt example | Expected: 3, Got: " + result);

        int[][] testCases = {{1, 1, 1}, {1, 7, 1}, {2, 2, 1}, {3, 2, 3}, {7, 3, 4}, {10, 2, 5}, {41, 3, 31}, {6, 1, 6}};
        int number = 2;
        for (int[] testCase : testCases) {
            number++;
            long got = lastSurvivor(testCase[0], testCase[1]);
            check(number, got == testCase[2], "N=" + testCase[0] + ", k=" + testCase[1] + " | Expected: "
                    + testCase[2] + ", Got: " + got);
        }

        number++;
        List<String> bad = new ArrayList<>();
        for (int n = 1; n < 40; n++) {
            for (int k = 1; k < 12; k++) {
                List<Integer> simulated = executionOrder(n, k);
                if (lastSurvivor(n, k) != simulated.get(simulated.size() - 1)) {
                    bad.add("(" + n + ", " + k + ")");
                }
            }
        }
        check(number, bad.isEmpty(), "every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<Integer> badK2 = new ArrayList<>();
        for (int n = 1; n < 2000; n++) {
            if (lastSurvivorK2(n) != lastSurvivor(n, 2)) {
                badK2.add(n);
            }
        }
        check(number, badK2.isEmpty(), "O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: "
                + badK2.subList(0, Math.min(3, badK2.size())));

        number++;
        long big = 1_000_000_000_000_000_000L;
        long bigResult = lastSurvivorK2(big);
        long highest = 1L << (63 - Long.numberOfLeadingZeros(big));
        check(number, bigResult == 2 * (big - highest) + 1 && 1 <= bigResult && bigResult <= big,
                "N = 10^18 is instant with the closed form | Got: " + bigResult);

        long[][] invalid = {{0, 2}, {5, 0}};
        for (long[] args2 : invalid) {
            number++;
            boolean raised = false;
            try {
                lastSurvivor(args2[0], args2[1]);
            } catch (IllegalArgumentException e) {
                raised = true;
            }
            check(number, raised, "N=" + args2[0] + ", k=" + args2[1] + " raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
