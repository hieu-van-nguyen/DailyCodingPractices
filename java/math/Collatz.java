/*
 * This problem was asked by Apple.
 *
 * A Collatz sequence in mathematics can be defined as follows. Starting
 * with any positive integer:
 *
 * if n is even, the next number in the sequence is n / 2
 * if n is odd, the next number in the sequence is 3n + 1
 * It is conjectured that every such sequence eventually reaches the number
 * 1. Test this conjecture.
 *
 * Bonus: What input n <= 1000000 gives the longest sequence?
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class Collatz {

    private Collatz() {
    }

    /** Result of {@link #longestCollatzStart(int)}: the start value and its number of terms. */
    public record Longest(int start, int terms) {
    }

    /**
     * The full sequence from n down to 1 (n and 1 included). Values are held in a long; an
     * {@link ArithmeticException} is thrown if a term would overflow a long.
     *
     * <p>Time Complexity: O(length of the sequence)
     * <p>Space Complexity: O(length of the sequence)
     *
     * @throws IllegalArgumentException if n is below 1
     */
    public static List<Long> collatzSequence(long n) {
        if (n < 1) {
            throw new IllegalArgumentException("n must be a positive integer");
        }
        List<Long> sequence = new ArrayList<>();
        sequence.add(n);
        while (n != 1) {
            n = next(n);
            sequence.add(n);
        }
        return sequence;
    }

    private static long next(long n) {
        return n % 2 == 0 ? n / 2 : Math.addExact(Math.multiplyExact(3L, n), 1L);
    }

    /**
     * Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as an
     * array indexed by n (index 0 is unused and left at 0).
     *
     * <p>Memoisation: a sequence started at n needs no further work once it drops below n, because the length
     * for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
     * the walk is recorded and unwound so every visited value below the limit is cached too.
     *
     * <p>Time Complexity: O(limit * small constant)
     * <p>Space Complexity: O(limit)
     */
    public static int[] collatzLengths(int limit) {
        if (limit < 0) {
            throw new IllegalArgumentException("limit must not be negative");
        }
        int[] lengths = new int[limit + 1];
        if (limit >= 1) {
            lengths[1] = 1;
        }
        long[] path = new long[256];
        for (int start = 2; start <= limit; start++) {
            int size = 0;
            long n = start;
            while (n > limit || lengths[(int) n] == 0) {
                if (size == path.length) {
                    path = Arrays.copyOf(path, size * 2);
                }
                path[size++] = n;
                n = next(n);
            }
            int known = lengths[(int) n];
            for (int offset = 1; offset <= size; offset++) {
                long value = path[size - offset];
                if (value <= limit) {
                    lengths[(int) value] = known + offset;
                }
            }
        }
        return lengths;
    }

    /** The start and term count with the most terms among 1..limit; the smallest start wins a tie. */
    public static Longest longestCollatzStart(int limit) {
        if (limit < 1) {
            throw new IllegalArgumentException("limit must be at least 1");
        }
        int[] lengths = collatzLengths(limit);
        int best = 1;
        for (int n = 2; n <= limit; n++) {
            if (lengths[n] > lengths[best]) {
                best = n;
            }
        }
        return new Longest(best, lengths[best]);
    }

    /**
     * Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
     * is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
     * only ever confirm the conjecture for a finite range, never prove it.
     */
    public static boolean testConjecture(int limit) {
        int[] lengths = collatzLengths(limit);
        for (int n = 1; n <= limit; n++) {
            if (lengths[n] <= 0) {
                return false;
            }
        }
        return true;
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
        List<Long> result = collatzSequence(6);
        check(1, result.equals(List.of(6L, 3L, 10L, 5L, 16L, 8L, 4L, 2L, 1L)), "sequence of 6 | Got: " + result);
        check(2, collatzSequence(1).equals(List.of(1L)), "sequence of 1 is just [1]");

        int length27 = collatzSequence(27).size();
        check(3, length27 == 112, "27 takes 111 steps, 112 terms | Expected: 112, Got: " + length27);

        int[] lengths = collatzLengths(100000);
        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n <= 100000; n += 7) {
            if (lengths[n] != collatzSequence(n).size()) {
                bad.add(n);
            }
        }
        check(4, bad.isEmpty(), "memoised lengths match direct walks for every 7th n up to 100000 | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        check(5, testConjecture(100000), "every n up to 100000 reaches 1");

        Longest small = longestCollatzStart(30);
        int expectedStart = 1;
        int expectedTerms = 1;
        for (int n = 1; n <= 30; n++) {
            int terms = collatzSequence(n).size();
            if (terms > expectedTerms) {
                expectedStart = n;
                expectedTerms = terms;
            }
        }
        check(6, small.equals(new Longest(expectedStart, expectedTerms)) && small.equals(new Longest(27, 112)),
                "longest start up to 30 is 27 | Got: " + small);

        Longest big = longestCollatzStart(1000000);
        int direct = collatzSequence(big.start()).size();
        check(7, big.terms() == direct, "bonus, n <= 1,000,000: start " + big.start() + " has " + big.terms()
                + " terms (" + (big.terms() - 1) + " steps), confirmed by a direct walk | Got: " + direct);

        // No other start in a sample beats it; the memo table covers all of them in test 7.
        int[] all = collatzLengths(1000000);
        int max = 0;
        boolean allReach = true;
        for (int n = 1; n <= 1000000; n++) {
            max = Math.max(max, all[n]);
            allReach &= all[n] > 0;
        }
        check(8, max == big.terms() && allReach, "no start up to 1,000,000 is longer and all reach 1");

        boolean threw = false;
        try {
            collatzSequence(0);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(9, threw, "zero raises IllegalArgumentException (it would loop forever)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
