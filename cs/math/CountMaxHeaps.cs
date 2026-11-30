/*
 * This problem was asked by Microsoft.
 *
 * Write a program to determine how many distinct ways there are to create a
 * max heap from a list of N given integers.
 *
 * For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
 * shown below.
 *
 *   3      3
 *  / \    / \
 * 1   2  2   1
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_math_CountMaxHeaps;

public static class CountMaxHeaps
{
    /// <summary>
    /// A heap is a COMPLETE binary tree (all levels full except possibly the last, which fills from the left) in
    /// which every parent exceeds its children. Its shape is therefore fixed by n, and the number of ways to fill it
    /// with n distinct values depends only on n:
    /// - the largest value must be the root;
    /// - the other n - 1 values are split between the left subtree (which has L nodes, determined by the shape)
    ///   and the right subtree (R = n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;
    /// - each side is then a heap of its own: H(L) and H(R) ways.
    /// So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the heap height h = floor(log2 n):
    /// the last level holds n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.
    ///
    /// The N integers must be distinct for "distinct ways" to mean distinct trees; with repeated values the count
    /// would differ, so use CountMaxHeapsFor, which rejects duplicates. N = 0 has one (empty) heap.
    /// Results are exact big integers. (Named Compute because a member cannot share its class's name.)
    ///
    /// Time Complexity: O(n) (two sub-heaps per level are computed once each, with memoisation over the
    /// O(log n) distinct sizes)
    /// Space Complexity: O(log n)
    ///
    /// Throws ArgumentException if n is negative.
    /// </summary>
    public static BigInteger Compute(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must not be negative");
        }
        Dictionary<int, BigInteger> memo = new Dictionary<int, BigInteger>();
        memo[0] = BigInteger.One;
        memo[1] = BigInteger.One;
        return Heaps(n, memo);
    }

    private static int LeftSize(int size)
    {
        int height = 31 - BitOperations.LeadingZeroCount((uint)size);        // size.bit_length() - 1
        int lastLevel = size - ((1 << height) - 1);
        return (1 << (height - 1)) - 1 + Math.Min(lastLevel, 1 << (height - 1));
    }

    private static BigInteger Heaps(int size, Dictionary<int, BigInteger> memo)
    {
        if (memo.TryGetValue(size, out BigInteger cached))
        {
            return cached;
        }
        int left = LeftSize(size);
        int right = size - 1 - left;
        BigInteger result = Comb(size - 1, left) * Heaps(left, memo) * Heaps(right, memo);
        memo[size] = result;
        return result;
    }

    /// <summary>Exact binomial coefficient C(n, k) for 0 &lt;= k &lt;= n.</summary>
    private static BigInteger Comb(int n, int k)
    {
        int kk = Math.Min(k, n - k);
        BigInteger result = BigInteger.One;
        for (int i = 1; i <= kk; i++)
        {
            result = result * new BigInteger(n - kk + i) / new BigInteger(i);
        }
        return result;
    }

    /// <summary>
    /// The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct).
    ///
    /// Throws ArgumentException if the values contain a duplicate.
    /// </summary>
    public static BigInteger CountMaxHeapsFor<T>(List<T> values)
    {
        if (new HashSet<T>(values).Count != values.Count)
        {
            throw new ArgumentException("the integers must be distinct");
        }
        return Compute(values.Count);
    }

    /// <summary>
    /// Independent oracle: try every arrangement of the values in the array layout of a complete binary tree
    /// (children of index i at 2i+1 and 2i+2) and count those satisfying the max-heap property. Distinct
    /// arrangements are distinct trees (positions are counted, so the values are expected to be distinct).
    /// </summary>
    public static long CountMaxHeapsByPermutations(int[] values)
    {
        return Permute((int[])values.Clone(), 0);
    }

    private static long Permute(int[] arrangement, int index)
    {
        if (index == arrangement.Length)
        {
            for (int i = 1; i < arrangement.Length; i++)
            {
                if (arrangement[(i - 1) / 2] <= arrangement[i])
                {
                    return 0;
                }
            }
            return 1;
        }
        long total = 0;
        for (int i = index; i < arrangement.Length; i++)
        {
            Swap(arrangement, index, i);
            total += Permute(arrangement, index + 1);
            Swap(arrangement, index, i);
        }
        return total;
    }

    private static void Swap(int[] array, int i, int j)
    {
        int tmp = array[i];
        array[i] = array[j];
        array[j] = tmp;
    }
}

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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Check(1, CountMaxHeaps.CountMaxHeapsFor(new List<int> {1, 2, 3}).Equals(new BigInteger(2)), "prompt example [1, 2, 3]: two heaps");

        List<BigInteger> sequence = new List<BigInteger>();
        for (int n = 0; n <= 12; n++)
        {
            sequence.Add(CountMaxHeaps.Compute(n));
        }
        long[] expected = {1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200};    // N = 0..8 confirmed by the enumeration below
        bool same = sequence.Count == expected.Length;
        for (int i = 0; same && i < expected.Length; i++)
        {
            same = sequence[i].Equals(new BigInteger(expected[i]));
        }
        Check(2, same, "the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: " + Fmt(sequence));

        List<int> bad = new List<int>();
        for (int n = 0; n <= 8; n++)
        {
            int[] values = new int[n];
            for (int i = 0; i < n; i++)
            {
                values[i] = i;
            }
            if (!CountMaxHeaps.Compute(n).Equals(new BigInteger(CountMaxHeaps.CountMaxHeapsByPermutations(values))))
            {
                bad.Add(n);
            }
        }
        Check(3, bad.Count == 0, "N = 0..8 equals counting every valid arrangement of the array | Bad: " + Fmt(bad));

        Check(4, CountMaxHeaps.CountMaxHeapsFor(new List<int> {7, -3, 100, 5}).Equals(new BigInteger(3)),
            "the count depends only on how many (distinct) values there are");

        List<string> errors = new List<string>();
        try
        {
            CountMaxHeaps.CountMaxHeapsFor(new List<int> {1, 2, 2});
            errors.Add("accepted");
        }
        catch (ArgumentException)
        {
            // expected
        }
        try
        {
            CountMaxHeaps.Compute(-1);
            errors.Add("accepted");
        }
        catch (ArgumentException)
        {
            // expected
        }
        Check(5, errors.Count == 0, "duplicate values and negative N raise ArgumentException");

        BigInteger value = CountMaxHeaps.Compute(1000);
        Check(6, value.CompareTo(BigInteger.Pow(new BigInteger(10), 1000)) > 0,
            $"N = 1000 is an exact {value.ToString(CultureInfo.InvariantCulture).Length}-digit integer");

        return failures > 0 ? 1 : 0;
    }
}
