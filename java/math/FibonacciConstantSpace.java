/*
 * This problem was asked by Apple.
 *
 * Implement the function fib(n), which returns the nth number in the
 * Fibonacci sequence, using only O(1) space.
 */

import java.math.BigInteger;

public final class FibonacciConstantSpace {

    private FibonacciConstantSpace() {
    }

    /**
     * Keep just the last two numbers and slide them forward, so memory use is two integers however large n is (no
     * list, no recursion stack, no memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
     * {@link BigInteger}s because Fibonacci numbers outgrow a long after fib(92).
     *
     * <p>Time Complexity: O(n) additions
     * <p>Space Complexity: O(1) (the numbers themselves grow, but only two are held)
     *
     * @throws IllegalArgumentException for negative n
     */
    public static BigInteger fib(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        BigInteger previous = BigInteger.ZERO;
        BigInteger current = BigInteger.ONE;
        for (int i = 0; i < n; i++) {
            BigInteger next = previous.add(current);
            previous = current;
            current = next;
        }
        return previous;
    }

    /**
     * O(log n) steps, still O(1) extra space. Uses the identities
     * F(2k) = F(k) * (2 * F(k + 1) - F(k)) and F(2k + 1) = F(k)^2 + F(k + 1)^2
     * and walks the bits of n from the most significant down: the pair (F(k), F(k + 1)) is doubled for every bit,
     * then advanced by one when that bit is 1.
     *
     * <p>Time Complexity: O(log n) multiplications
     * <p>Space Complexity: O(1)
     *
     * @throws IllegalArgumentException for negative n
     */
    public static BigInteger fibFastDoubling(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        BigInteger a = BigInteger.ZERO;                                 // F(0)
        BigInteger b = BigInteger.ONE;                                  // F(1)
        for (int bit = 31 - Integer.numberOfLeadingZeros(n); bit >= 0; bit--) {
            BigInteger doubled = a.multiply(b.shiftLeft(1).subtract(a));            // F(2k)
            BigInteger doubledPlusOne = a.multiply(a).add(b.multiply(b));           // F(2k + 1)
            a = doubled;
            b = doubledPlusOne;
            if (((n >> bit) & 1) == 1) {
                BigInteger sum = a.add(b);
                a = b;
                b = sum;
            }
        }
        return a;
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
        long[][] known = {{0, 0}, {1, 1}, {2, 1}, {3, 2}, {10, 55}, {20, 6765}, {50, 12586269025L},
            {90, 2880067194370816120L}};
        int number = 0;
        for (long[] pair : known) {
            number++;
            BigInteger result = fib((int) pair[0]);
            check(number, result.equals(BigInteger.valueOf(pair[1])), "fib(" + pair[0] + ") | Expected: " + pair[1]
                    + ", Got: " + result);
        }

        number++;
        BigInteger[] sequence = new BigInteger[301];
        sequence[0] = BigInteger.ZERO;
        sequence[1] = BigInteger.ONE;
        for (int i = 2; i <= 300; i++) {
            sequence[i] = sequence[i - 1].add(sequence[i - 2]);          // an array-based reference
        }
        java.util.List<Integer> bad = new java.util.ArrayList<>();
        for (int n = 0; n <= 300; n++) {
            if (!fib(n).equals(sequence[n]) || !fibFastDoubling(n).equals(sequence[n])) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "both versions match an array-built sequence for n = 0..300 | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        number++;
        check(number, fib(20000).equals(fibFastDoubling(20000)), "the loop and fast doubling agree at n = 20000");

        number++;
        int n = 1_000_000;
        BigInteger value = fibFastDoubling(n);
        // Binet's formula gives the digit count without converting the huge integer to text:
        // F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
        int digits = (int) (n * Math.log10((1 + Math.sqrt(5)) / 2) - Math.log10(Math.sqrt(5))) + 1;
        double estimatedDigits = value.bitLength() * Math.log10(2);
        boolean ok = digits == 208988 && Math.abs(estimatedDigits - digits) < 1.5;
        check(number, ok, "fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula"
                + " | Digits: " + digits);

        number++;
        try {
            fib(-1);
            check(number, false, "negative n | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(number, true, "negative n raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
