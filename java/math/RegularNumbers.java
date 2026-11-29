/*
 * This problem was asked by Google.
 *
 * A regular number in mathematics is defined as one which evenly divides some
 * power of 60. Equivalently, we can say that a regular number is one whose
 * only prime divisors are 2, 3, and 5.
 *
 * These numbers have had many applications, from helping ancient Babylonians
 * keep time to tuning instruments according to the diatonic scale.
 *
 * Given an integer N, write a program that returns, in order, the first N
 * regular numbers
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public final class RegularNumbers {

    private RegularNumbers() {
    }

    /**
     * Builds the numbers in order with three pointers instead of testing every integer. Every regular number
     * after 1 is a smaller regular number times 2, 3 or 5, so keep, for each factor, a pointer to the smallest
     * regular number whose multiple by that factor has not been used yet. The next regular number is the
     * smallest of the three candidates; every pointer that produced it advances (so a value like 6 = 2 * 3 =
     * 3 * 2 is appended only once).
     *
     * <p>1 counts (it divides 60^0 and has no prime divisors). N &lt;= 0 gives an empty list. Values are longs
     * (fine for several hundred thousand numbers); {@link ArithmeticException} is thrown if one would overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static List<Long> firstRegularNumbers(int n) {
        List<Long> regular = new ArrayList<>();
        if (n <= 0) {
            return regular;
        }
        regular.add(1L);
        int i2 = 0;
        int i3 = 0;
        int i5 = 0;
        while (regular.size() < n) {
            long next2 = Math.multiplyExact(regular.get(i2), 2L);
            long next3 = Math.multiplyExact(regular.get(i3), 3L);
            long next5 = Math.multiplyExact(regular.get(i5), 5L);
            long smallest = Math.min(next2, Math.min(next3, next5));
            regular.add(smallest);
            if (smallest == next2) {
                i2++;
            }
            if (smallest == next3) {
                i3++;
            }
            if (smallest == next5) {
                i5++;
            }
        }
        return regular;
    }

    /** Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5. */
    public static List<Long> firstRegularNumbersByTrial(int n) {
        List<Long> found = new ArrayList<>();
        long candidate = 1;
        while (found.size() < n) {
            long rest = candidate;
            for (long prime : new long[]{2, 3, 5}) {
                while (rest % prime == 0) {
                    rest /= prime;
                }
            }
            if (rest == 1) {
                found.add(candidate);
            }
            candidate++;
        }
        return found;
    }

    /** Second independent check, straight from the prompt's first definition. */
    public static boolean dividesAPowerOf60(long number, int maxPower) {
        BigInteger divisor = BigInteger.valueOf(number);
        BigInteger power = BigInteger.ONE;
        for (int i = 0; i < maxPower; i++) {
            if (power.mod(divisor).signum() == 0) {
                return true;
            }
            power = power.multiply(BigInteger.valueOf(60));
        }
        return false;
    }

    public static boolean dividesAPowerOf60(long number) {
        return dividesAPowerOf60(number, 64);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<Long> longs(long... values) {
        List<Long> result = new ArrayList<>();
        for (long v : values) {
            result.add(v);
        }
        return result;
    }

    public static void main(String[] args) {
        List<Long> expected = longs(1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48,
                50, 54, 60);
        List<Long> result = firstRegularNumbers(26);
        check(1, result.equals(expected), "the first 26 regular numbers, up to 60 | Got: " + result);

        check(2, firstRegularNumbers(0).isEmpty() && firstRegularNumbers(-5).isEmpty(), "N <= 0 gives an empty list");
        check(3, firstRegularNumbers(1).equals(longs(1)), "N = 1");

        result = firstRegularNumbers(10);
        check(4, result.equals(longs(1, 2, 3, 4, 5, 6, 8, 9, 10, 12)), "the first 10 (7 and 11 are skipped) | Got: " + result);

        result = firstRegularNumbers(1000);
        check(5, result.equals(firstRegularNumbersByTrial(1000)), "the first 1000 match trial division");

        boolean ok = new HashSet<>(result).size() == result.size();
        for (int i = 0; i + 1 < result.size(); i++) {
            ok &= result.get(i) < result.get(i + 1);
        }
        check(6, ok, "strictly increasing, no duplicates");

        ok = true;
        for (long number : firstRegularNumbers(200)) {
            ok &= dividesAPowerOf60(number);
        }
        check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)");

        Set<Long> below100 = new TreeSet<>();
        for (long number : firstRegularNumbers(40)) {
            if (number <= 100) {
                below100.add(number);
            }
        }
        Set<Long> expectedBelow100 = new TreeSet<>();
        for (long number = 1; number <= 100; number++) {
            if (dividesAPowerOf60(number)) {
                expectedBelow100.add(number);
            }
        }
        check(8, below100.equals(expectedBelow100), "the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: " + below100);

        result = firstRegularNumbers(5000);
        boolean sortedDistinct = new ArrayList<>(new TreeSet<>(result)).equals(result);
        check(9, result.size() == 5000 && result.subList(0, 50).equals(firstRegularNumbersByTrial(50)) && sortedDistinct,
                "5000 numbers are generated in order");

        List<Integer> bad = new ArrayList<>();
        for (int n = 0; n < 80; n++) {
            if (!firstRegularNumbers(n).equals(firstRegularNumbersByTrial(n))) {
                bad.add(n);
            }
        }
        check(10, bad.isEmpty(), "every N from 0 to 79 matches trial division | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
