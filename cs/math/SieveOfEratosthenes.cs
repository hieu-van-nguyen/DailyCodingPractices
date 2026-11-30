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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_SieveOfEratosthenes;

public static class SieveOfEratosthenes
{
    /// <summary>
    /// Returns every prime below n, in increasing order. A table marks each number as possibly prime; for every
    /// prime p with p * p &lt; n, all of its multiples from p * p upward are crossed off (smaller multiples have
    /// a smaller prime factor and were already crossed off). What is left unmarked is prime. For n &lt;= 2 the
    /// result is empty.
    ///
    /// Time Complexity: O(n log log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int[] Sieve(int n)
    {
        if (n <= 2)
        {
            return new int[0];
        }

        bool[] composite = new bool[n];
        composite[0] = true;
        composite[1] = true;
        for (long p = 2; p * p < n; p++)
        {
            if (!composite[(int)p])
            {
                for (long multiple = p * p; multiple < n; multiple += p)
                {
                    composite[(int)multiple] = true;
                }
            }
        }
        int count = 0;
        foreach (bool flag in composite)
        {
            if (!flag)
            {
                count++;
            }
        }
        int[] primes = new int[count];
        int index = 0;
        for (int i = 0; i < n; i++)
        {
            if (!composite[i])
            {
                primes[index++] = i;
            }
        }
        return primes;
    }

    /// <summary>
    /// Bonus: an unbounded generator (HasNext() is always true). Instead of a fixed
    /// table, keep a map from each upcoming composite number to the primes that will hit it. When the counter n
    /// is not in the map it is prime: yield it and schedule its square (smaller multiples were scheduled by
    /// smaller primes). When n is in the map it is composite: move each recorded prime on to its next multiple,
    /// n + p. Values are longs; OverflowException (an ArithmeticException) is thrown once a prime's square would
    /// overflow a long (primes beyond about 3 billion).
    ///
    /// Time Complexity: O(log log n) amortised per number
    /// Space Complexity: O(number of primes below sqrt(n)) in the map
    /// </summary>
    public static PrimeGenerator Primes()
    {
        return new PrimeGenerator();
    }

    /// <summary>Java-style iterator facade: HasNext() is always true, Next() returns the next prime.</summary>
    public sealed class PrimeGenerator
    {
        private readonly Dictionary<long, List<long>> upcoming = new Dictionary<long, List<long>>();
        private long counter = 2;

        public bool HasNext()
        {
            return true;
        }

        public long Next()
        {
            while (true)
            {
                long current = counter++;
                if (!upcoming.Remove(current, out List<long>? factors))
                {
                    List<long> first = new List<long>();
                    first.Add(current);
                    upcoming[checked(current * current)] = first;
                    return current;
                }
                foreach (long p in factors!)
                {
                    long target = current + p;
                    if (!upcoming.TryGetValue(target, out List<long>? bucket))
                    {
                        bucket = new List<long>();
                        upcoming[target] = bucket;
                    }
                    bucket.Add(p);
                }
            }
        }
    }

    /// <summary>Independent oracle.</summary>
    public static bool IsPrimeByTrialDivision(long n)
    {
        if (n < 2)
        {
            return false;
        }
        for (long d = 2; d * d <= n; d++)
        {
            if (n % d == 0)
            {
                return false;
            }
        }
        return true;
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

    private static long[] TakeN(SieveOfEratosthenes.PrimeGenerator generator, int count)
    {
        long[] result = new long[count];
        for (int i = 0; i < count; i++)
        {
            result[i] = generator.Next();
        }
        return result;
    }

    private static long[] Widen(int[] values)
    {
        return values.Select(v => (long)v).ToArray();
    }

    /// <summary>Java's Arrays.toString for a long array: [1, 2, 3].</summary>
    private static string Fmt(long[] values)
    {
        return "[" + string.Join(", ", values.Select(v => v.ToString(CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[] below100 = { 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97 };
        int[] result = SieveOfEratosthenes.Sieve(100);
        Check(1, Widen(result).SequenceEqual(below100), "primes below 100 (25 of them) | Got " + result.Length + " primes");

        bool ok = SieveOfEratosthenes.Sieve(0).Length == 0 && SieveOfEratosthenes.Sieve(1).Length == 0
                && SieveOfEratosthenes.Sieve(2).Length == 0 && SieveOfEratosthenes.Sieve(3).SequenceEqual(new int[] { 2 })
                && SieveOfEratosthenes.Sieve(-7).Length == 0;
        Check(2, ok, "tiny limits; the bound itself is excluded");

        ok = SieveOfEratosthenes.Sieve(11).SequenceEqual(new int[] { 2, 3, 5, 7 })
            && SieveOfEratosthenes.Sieve(12).SequenceEqual(new int[] { 2, 3, 5, 7, 11 });
        Check(3, ok, "n is exclusive: sieve(11) leaves out 11");

        result = SieveOfEratosthenes.Sieve(1000000);
        Check(4, result.Length == 78498 && result[result.Length - 1] == 999983,
                "78498 primes below a million, the last is 999983 | Got: " + result.Length + ", " + result[result.Length - 1]);

        HashSet<int> primeSet = new HashSet<int>();
        foreach (int p in SieveOfEratosthenes.Sieve(2000))
        {
            primeSet.Add(p);
        }
        List<int> bad = new List<int>();
        for (int n = 0; n < 2000; n++)
        {
            if (primeSet.Contains(n) != SieveOfEratosthenes.IsPrimeByTrialDivision(n))
            {
                bad.Add(n);
            }
        }
        Check(5, bad.Count == 0, "every n below 2000 agrees with trial division | Bad: [" + string.Join(", ", bad.Take(3)) + "]");

        Check(6, TakeN(SieveOfEratosthenes.Primes(), 25).SequenceEqual(below100), "the generator's first 25 values are the primes below 100");

        long[] tenThousand = TakeN(SieveOfEratosthenes.Primes(), 10000);
        ok = tenThousand.SequenceEqual(Widen(SieveOfEratosthenes.Sieve(104730))) && tenThousand[tenThousand.Length - 1] == 104729;
        Check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729");

        SieveOfEratosthenes.PrimeGenerator generator = SieveOfEratosthenes.Primes();
        long[] taken = TakeN(generator, 5);
        long[] resumed = TakeN(generator, 5);
        long[] both = new long[10];
        Array.Copy(taken, 0, both, 0, 5);
        Array.Copy(resumed, 0, both, 5, 5);
        Check(8, both.SequenceEqual(below100.Take(10)), "the generator resumes where it left off | Got: "
                + Fmt(both));

        return failures > 0 ? 1 : 0;
    }
}
