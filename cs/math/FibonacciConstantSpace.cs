/*
 * This problem was asked by Apple.
 *
 * Implement the function fib(n), which returns the nth number in the
 * Fibonacci sequence, using only O(1) space.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_math_FibonacciConstantSpace;

public static class FibonacciConstantSpace
{
    /**
     * Keep just the last two numbers and slide them forward, so memory use is two integers however large n is (no
     * list, no recursion stack, no memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ... The values are
     * BigIntegers because Fibonacci numbers outgrow a long after fib(92).
     *
     * Time Complexity: O(n) additions
     * Space Complexity: O(1) (the numbers themselves grow, but only two are held)
     *
     * Throws ArgumentException for negative n.
     */
    public static BigInteger Fib(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        BigInteger previous = BigInteger.Zero;
        BigInteger current = BigInteger.One;
        for (int i = 0; i < n; i++)
        {
            BigInteger next = previous + current;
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
     * Time Complexity: O(log n) multiplications
     * Space Complexity: O(1)
     *
     * Throws ArgumentException for negative n.
     */
    public static BigInteger FibFastDoubling(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        BigInteger a = BigInteger.Zero;                                 // F(0)
        BigInteger b = BigInteger.One;                                  // F(1)
        int leadingZeros = BitOperations.LeadingZeroCount((uint)n);
        for (int bit = 31 - leadingZeros; bit >= 0; bit--)
        {
            BigInteger doubled = a * ((b << 1) - a);                    // F(2k)
            BigInteger doubledPlusOne = a * a + b * b;                  // F(2k + 1)
            a = doubled;
            b = doubledPlusOne;
            if (((n >> bit) & 1) == 1)
            {
                BigInteger sum = a + b;
                a = b;
                b = sum;
            }
        }
        return a;
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] known = new long[][]
        {
            new long[] { 0, 0 }, new long[] { 1, 1 }, new long[] { 2, 1 }, new long[] { 3, 2 },
            new long[] { 10, 55 }, new long[] { 20, 6765 }, new long[] { 50, 12586269025L },
            new long[] { 90, 2880067194370816120L }
        };
        int number = 0;
        foreach (long[] pair in known)
        {
            number++;
            BigInteger fibResult = FibonacciConstantSpace.Fib((int)pair[0]);
            Check(number, fibResult == new BigInteger(pair[1]), "fib(" + pair[0] + ") | Expected: " + pair[1]
                + ", Got: " + fibResult.ToString(CultureInfo.InvariantCulture));
        }

        number++;
        BigInteger[] sequence = new BigInteger[301];
        sequence[0] = BigInteger.Zero;
        sequence[1] = BigInteger.One;
        for (int i = 2; i <= 300; i++)
        {
            sequence[i] = sequence[i - 1] + sequence[i - 2];          // an array-based reference
        }
        List<int> bad = new List<int>();
        for (int idx = 0; idx <= 300; idx++)
        {
            if (FibonacciConstantSpace.Fib(idx) != sequence[idx] || FibonacciConstantSpace.FibFastDoubling(idx) != sequence[idx])
            {
                bad.Add(idx);
            }
        }
        Check(number, bad.Count == 0, "both versions match an array-built sequence for n = 0..300 | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        Check(number, FibonacciConstantSpace.Fib(20000) == FibonacciConstantSpace.FibFastDoubling(20000),
            "the loop and fast doubling agree at n = 20000");

        number++;
        int bigN = 1_000_000;
        BigInteger bigValue = FibonacciConstantSpace.FibFastDoubling(bigN);
        // Binet's formula gives the digit count without converting the huge integer to text:
        // F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
        int digits = (int)(bigN * Math.Log10((1 + Math.Sqrt(5)) / 2) - Math.Log10(Math.Sqrt(5))) + 1;
        double estimatedDigits = bigValue.GetBitLength() * Math.Log10(2);
        bool digitsOk = digits == 208988 && Math.Abs(estimatedDigits - digits) < 1.5;
        Check(number, digitsOk, "fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula"
            + " | Digits: " + digits);

        number++;
        try
        {
            FibonacciConstantSpace.Fib(-1);
            Check(number, false, "negative n | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "negative n raises IllegalArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
