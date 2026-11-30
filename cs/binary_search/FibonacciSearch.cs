/*
 * This problem was asked by Netflix.
 *
 * Given a sorted list of integers of length N, determine if an element x is
 * in the list without performing any multiplication, division, or bit-shift
 * operations.
 *
 * Do this in O(log N) time
 */

#nullable enable
using System;
using System.Globalization;
using System.Numerics;

namespace Dcp_binary_search_FibonacciSearch;

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class FibonacciSearch
{
    /// <summary>
    /// Fibonacci search: like binary search, but the probe positions come from Fibonacci numbers, so the interval
    /// is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
    /// or a shift to find the middle).
    ///
    /// Let F(k) be the smallest Fibonacci number &gt;= N. Keep three consecutive ones (fibM = F(k), fib1 = F(k-1),
    /// fib2 = F(k-2)) and offset, the last index known to be smaller than x. Probe index offset + fib2:
    ///  - value &lt; x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
    ///    window down by one, offset = probe;
    ///  - value &gt; x: the target lies before the probe, in F(k-2) slots: step the window down by two;
    ///  - equal: found.
    /// The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
    /// probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
    /// (offset + 1), so it is tested separately.
    ///
    /// Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
    /// and - on integers.
    ///
    /// Time Complexity: O(log N)
    /// Space Complexity: O(1)
    /// </summary>
    public static int Compute(int[] sortedList, int x)
    {
        return Compute(sortedList.Length, i => sortedList[i], x);
    }

    /// <summary>
    /// Same search over a read-only view: at returns the element at an index in [0, length). It lets the
    /// tests count how many elements are read.
    /// </summary>
    public static int Compute(int length, Func<int, int> at, int x)
    {
        int n = length;
        if (n == 0)
        {
            return -1;
        }

        long fib2 = 0;
        long fib1 = 1;
        long fibM = fib2 + fib1;
        while (fibM < n)
        {
            fib2 = fib1;
            fib1 = fibM;
            fibM = fib2 + fib1;
        }

        long offset = -1;
        while (fibM > 1)
        {
            int probe = (int)Math.Min(offset + fib2, n - 1);
            int value = at(probe);
            if (value < x)
            {
                fibM = fib1;
                fib1 = fib2;
                fib2 = fibM - fib1;
                offset = probe;
            }
            else if (value > x)
            {
                fibM = fib2;
                fib1 = fib1 - fib2;
                fib2 = fibM - fib1;
            }
            else
            {
                return probe;
            }
        }

        if (fib1 != 0 && offset + 1 < n && at((int)(offset + 1)) == x)
        {
            return (int)(offset + 1);
        }
        return -1;
    }

    /// <summary>The yes/no answer the prompt asks for.</summary>
    public static bool Contains(int[] sortedList, int x)
    {
        return Compute(sortedList, x) != -1;
    }

    /// <summary>The yes/no answer over a read-only view (see the Compute overload taking a length and a reader).</summary>
    public static bool Contains(int length, Func<int, int> at, int x)
    {
        return Compute(length, at, x) != -1;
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

    private static bool LinearContains(int[] values, int x)
    {
        foreach (int v in values)
        {
            if (v == x)
            {
                return true;
            }
        }
        return false;
    }

    private static string Fmt(int[] xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] data = { 2, 3, 5, 8, 13, 21, 34, 55, 89 };
        Check(1, FibonacciSearch.Contains(data, 21), "present element | Expected: true");
        Check(2, !FibonacciSearch.Contains(data, 22), "absent element | Expected: false");
        Check(3, !FibonacciSearch.Contains(new int[0], 5), "empty list");
        Check(4, FibonacciSearch.Contains(new[] { 7 }, 7) && !FibonacciSearch.Contains(new[] { 7 }, 8),
            "single element");
        Check(5, FibonacciSearch.Contains(data, 2) && FibonacciSearch.Contains(data, 89)
                && !FibonacciSearch.Contains(data, 1) && !FibonacciSearch.Contains(data, 90),
            "both ends and values outside the range");

        bool ok = true;
        foreach (int v in data)
        {
            int index = FibonacciSearch.Compute(data, v);
            ok &= index >= 0 && data[index] == v;
        }
        Check(6, ok, "the returned index really holds the value");

        JavaRandom rng = new JavaRandom(98);
        int badCount = 0;
        string firstBad = "none";
        for (int n = 0; n < 60; n++)
        {
            for (int rep = 0; rep < 8; rep++)
            {
                int[] values = new int[n];
                for (int i = 0; i < n; i++)
                {
                    values[i] = rng.NextInt(2 * n + 1);                  // duplicates allowed
                }
                Array.Sort(values);
                for (int x = -2; x < 2 * n + 3; x++)
                {
                    int index = FibonacciSearch.Compute(values, x);
                    if ((index != -1) != LinearContains(values, x) || (index != -1 && values[index] != x))
                    {
                        if (badCount == 0)
                        {
                            firstBad = Fmt(values) + " x=" + x + " index=" + index;
                        }
                        badCount++;
                    }
                }
            }
        }
        Check(7, badCount == 0, "every size 0..59, random lists with duplicates, every query value: agrees with a "
            + "linear scan | Bad: " + badCount + " (first: " + firstBad + ")");

        int bigN = 100_000;
        int[] big = new int[bigN];
        for (int i = 0; i < bigN; i++)
        {
            big[i] = 3 * i;
        }
        int bitLength = 32 - BitOperations.LeadingZeroCount((uint)bigN);
        int limit = 2 * bitLength + 4;
        int worst = 0;
        int wrong = 0;
        int[] queries = new int[310];
        int[] fixedQueries = { 0, 3, 3 * (bigN - 1), 1, 3 * bigN, -5, 3 * (bigN / 2), 99_999, 150_000, 149_997 };
        Array.Copy(fixedQueries, 0, queries, 0, fixedQueries.Length);
        for (int i = fixedQueries.Length; i < queries.Length; i++)
        {
            queries[i] = -5 + rng.NextInt(3 * bigN + 10);
        }
        foreach (int x in queries)
        {
            int[] reads = { 0 };
            bool found = FibonacciSearch.Contains(bigN, idx =>
            {
                if (idx < 0 || idx >= bigN)
                {
                    throw new IndexOutOfRangeException("probe " + idx + " outside the list");
                }
                reads[0]++;
                return big[idx];
            }, x);
            worst = Math.Max(worst, reads[0]);
            if (found != (x % 3 == 0 && 0 <= x && x < 3 * bigN))
            {
                wrong++;
            }
        }
        Check(8, wrong == 0 && worst <= limit, "N = " + bigN + ": correct answers and at most " + worst
            + " reads (limit " + limit + ", log2 N = " + bitLength + ") | Wrong: " + wrong);

        // The Python test 9 inspects the function's AST for forbidden operators; C# has no equivalent in a
        // single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
        // int values (the Fibonacci window is tracked in longs, so nothing overflows) and for duplicate runs.
        int[] extreme = { int.MinValue, -5, 0, 7, int.MaxValue - 1, int.MaxValue };
        bool extremeOk = true;
        foreach (int v in extreme)
        {
            int index = FibonacciSearch.Compute(extreme, v);
            extremeOk &= index >= 0 && extreme[index] == v;
        }
        extremeOk &= !FibonacciSearch.Contains(extreme, 1) && !FibonacciSearch.Contains(extreme, int.MinValue + 1)
            && !FibonacciSearch.Contains(extreme, int.MaxValue - 2);
        Check(9, extremeOk, "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not");

        int[] runs = { 1, 1, 1, 4, 4, 4, 4, 9, 9 };
        bool runsOk = true;
        foreach (int v in new[] { 1, 4, 9 })
        {
            int index = FibonacciSearch.Compute(runs, v);
            runsOk &= index >= 0 && runs[index] == v;
        }
        runsOk &= !FibonacciSearch.Contains(runs, 0) && !FibonacciSearch.Contains(runs, 5)
            && !FibonacciSearch.Contains(runs, 10);
        Check(10, runsOk, "duplicate runs: any index holding the value is returned, absent values are rejected");

        return failures > 0 ? 1 : 0;
    }
}
