/*
 * This problem was asked by Square.
 *
 * The Sieve of Eratosthenes is an algorithm used to generate all prime
 * numbers smaller than N. The method is to take increasingly larger prime
 * numbers, and mark their multiples as composite.
 *
 * For example, to find all primes less than 100, we would first mark
 * [4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
 * three), and so on. Once we have done this for all primes less than N, the
 * unmarked numbers that remain will be prime.
 *
 * Implement this algorithm.
 *
 * Bonus: Create a generator that produces primes indefinitely (that is,
 * without taking N as an input)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class SieveOfEratosthenes {

    private SieveOfEratosthenes() {
    }

    /**
     * Returns every prime below n, in increasing order. A table marks each number as possibly prime; for every
     * prime p with p * p &lt; n, all of its multiples from p * p upward are crossed off (smaller multiples have
     * a smaller prime factor and were already crossed off). What is left unmarked is prime. For n &lt;= 2 the
     * result is empty.
     *
     * <p>Time Complexity: O(n log log n)
     * <p>Space Complexity: O(n)
     */
    public static int[] sieve(int n) {
        if (n <= 2) {
            return new int[0];
        }

        boolean[] composite = new boolean[n];
        composite[0] = true;
        composite[1] = true;
        for (long p = 2; p * p < n; p++) {
            if (!composite[(int) p]) {
                for (long multiple = p * p; multiple < n; multiple += p) {
                    composite[(int) multiple] = true;
                }
            }
        }
        int count = 0;
        for (boolean flag : composite) {
            if (!flag) {
                count++;
            }
        }
        int[] primes = new int[count];
        int index = 0;
        for (int i = 0; i < n; i++) {
            if (!composite[i]) {
                primes[index++] = i;
            }
        }
        return primes;
    }

    /**
     * Bonus: an unbounded generator (an {@link Iterator} whose hasNext() is always true). Instead of a fixed
     * table, keep a map from each upcoming composite number to the primes that will hit it. When the counter n
     * is not in the map it is prime: yield it and schedule its square (smaller multiples were scheduled by
     * smaller primes). When n is in the map it is composite: move each recorded prime on to its next multiple,
     * n + p. Values are longs; {@link ArithmeticException} is thrown once a prime's square would overflow a
     * long (primes beyond about 3 billion).
     *
     * <p>Time Complexity: O(log log n) amortised per number
     * <p>Space Complexity: O(number of primes below sqrt(n)) in the map
     */
    public static Iterator<Long> primes() {
        return new Iterator<>() {
            private final Map<Long, List<Long>> upcoming = new HashMap<>();
            private long n = 2;

            @Override
            public boolean hasNext() {
                return true;
            }

            @Override
            public Long next() {
                while (true) {
                    long current = n++;
                    List<Long> factors = upcoming.remove(current);
                    if (factors == null) {
                        List<Long> first = new ArrayList<>();
                        first.add(current);
                        upcoming.put(Math.multiplyExact(current, current), first);
                        return current;
                    }
                    for (long p : factors) {
                        upcoming.computeIfAbsent(current + p, key -> new ArrayList<>()).add(p);
                    }
                }
            }
        };
    }

    /** Independent oracle. */
    public static boolean isPrimeByTrialDivision(long n) {
        if (n < 2) {
            return false;
        }
        for (long d = 2; d * d <= n; d++) {
            if (n % d == 0) {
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

    private static long[] take(Iterator<Long> generator, int count) {
        long[] result = new long[count];
        for (int i = 0; i < count; i++) {
            result[i] = generator.next();
        }
        return result;
    }

    private static long[] widen(int[] values) {
        return Arrays.stream(values).asLongStream().toArray();
    }

    public static void main(String[] args) {
        long[] below100 = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97};
        int[] result = sieve(100);
        check(1, Arrays.equals(widen(result), below100), "primes below 100 (25 of them) | Got " + result.length + " primes");

        boolean ok = sieve(0).length == 0 && sieve(1).length == 0 && sieve(2).length == 0 && Arrays.equals(sieve(3), new int[]{2})
                && sieve(-7).length == 0;
        check(2, ok, "tiny limits; the bound itself is excluded");

        ok = Arrays.equals(sieve(11), new int[]{2, 3, 5, 7}) && Arrays.equals(sieve(12), new int[]{2, 3, 5, 7, 11});
        check(3, ok, "n is exclusive: sieve(11) leaves out 11");

        result = sieve(1000000);
        check(4, result.length == 78498 && result[result.length - 1] == 999983,
                "78498 primes below a million, the last is 999983 | Got: " + result.length + ", " + result[result.length - 1]);

        Set<Integer> primeSet = new HashSet<>();
        for (int p : sieve(2000)) {
            primeSet.add(p);
        }
        List<Integer> bad = new ArrayList<>();
        for (int n = 0; n < 2000; n++) {
            if (primeSet.contains(n) != isPrimeByTrialDivision(n)) {
                bad.add(n);
            }
        }
        check(5, bad.isEmpty(), "every n below 2000 agrees with trial division | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        check(6, Arrays.equals(take(primes(), 25), below100), "the generator's first 25 values are the primes below 100");

        long[] tenThousand = take(primes(), 10000);
        ok = Arrays.equals(tenThousand, widen(sieve(104730))) && tenThousand[tenThousand.length - 1] == 104729;
        check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729");

        Iterator<Long> generator = primes();
        long[] taken = take(generator, 5);
        long[] resumed = take(generator, 5);
        long[] both = new long[10];
        System.arraycopy(taken, 0, both, 0, 5);
        System.arraycopy(resumed, 0, both, 5, 5);
        check(8, Arrays.equals(both, Arrays.copyOf(below100, 10)), "the generator resumes where it left off | Got: "
                + Arrays.toString(both));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
