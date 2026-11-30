/*
 * This problem was asked by Google.
 *
 * Given a set of distinct positive integers, find the largest subset such
 * that every pair of elements in the subset (i, j) satisfies either
 * i % j = 0 or j % i = 0.
 *
 * For example, given the set [3, 5, 10, 20, 21], you should return
 * [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_LargestDivisibleSubset;

public static class LargestDivisibleSubset
{
    /// <summary>
    /// Sort ascending. If a &lt; b &lt; c with a | b and b | c then a | c, so divisibility is transitive along a
    /// sorted chain, and it is enough to check each new element only against the last one chosen. That makes
    /// this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
    /// j &lt; i with sorted[i] % sorted[j] == 0, with <c>parent</c> links to rebuild the subset.
    ///
    /// Returns the subset in ascending order; if several subsets are tied for largest, one of them is
    /// returned. An empty input gives an empty list. Elements must be distinct positive integers
    /// (<see cref="ArgumentException"/> if any element is not positive). The input array is not modified.
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(n)
    /// </summary>
    public static List<int> Compute(int[] nums)
    {
        foreach (int x in nums)
        {
            if (x <= 0)
            {
                throw new ArgumentException("all elements must be positive integers");
            }
        }

        int[] ordered = (int[])nums.Clone();
        Array.Sort(ordered);
        int n = ordered.Length;
        if (n == 0)
        {
            return new List<int>();
        }

        int[] size = new int[n];
        int[] parent = new int[n];
        Array.Fill(size, 1);
        Array.Fill(parent, -1);
        for (int i = 0; i < n; i++)
        {
            for (int j = 0; j < i; j++)
            {
                if (ordered[i] % ordered[j] == 0 && size[j] + 1 > size[i])
                {
                    size[i] = size[j] + 1;
                    parent[i] = j;
                }
            }
        }

        int end = 0;
        for (int i = 1; i < n; i++)
        {
            if (size[i] > size[end])
            {
                end = i;
            }
        }
        List<int> subset = new List<int>();
        while (end != -1)
        {
            subset.Add(ordered[end]);
            end = parent[end];
        }
        subset.Reverse();
        return subset;
    }

    /// <summary>Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another.</summary>
    public static int LargestDivisibleSubsetSizeBruteForce(int[] nums)
    {
        int n = nums.Length;
        int best = 0;
        for (int mask = 0; mask < (1 << n); mask++)
        {
            List<int> chosen = new List<int>();
            for (int i = 0; i < n; i++)
            {
                if ((mask >> i & 1) == 1)
                {
                    chosen.Add(nums[i]);
                }
            }
            if (PairwiseDivisible(chosen))
            {
                best = Math.Max(best, chosen.Count);
            }
        }
        return best;
    }

    internal static bool PairwiseDivisible(List<int> values)
    {
        for (int i = 0; i < values.Count; i++)
        {
            for (int j = i + 1; j < values.Count; j++)
            {
                int a = values[i];
                int b = values[j];
                if (a % b != 0 && b % a != 0)
                {
                    return false;
                }
            }
        }
        return true;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), limited to what the tests use.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            r = unchecked((int)((bound * (long)r) >> 31));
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

    private static bool Valid(List<int> subset, int[] nums)
    {
        HashSet<int> source = new HashSet<int>();
        foreach (int x in nums)
        {
            source.Add(x);
        }
        return source.IsSupersetOf(subset) && new HashSet<int>(subset).Count == subset.Count
            && LargestDivisibleSubset.PairwiseDivisible(subset);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> result = LargestDivisibleSubset.Compute(new int[] { 3, 5, 10, 20, 21 });
        Check(1, result.SequenceEqual(new int[] { 5, 10, 20 }), "prompt example | Expected: [5, 10, 20], Got: " + Fmt(result));

        result = LargestDivisibleSubset.Compute(new int[] { 1, 3, 6, 24 });
        Check(2, result.SequenceEqual(new int[] { 1, 3, 6, 24 }), "prompt example, every element | Expected: [1, 3, 6, 24], Got: " + Fmt(result));

        Check(3, LargestDivisibleSubset.Compute(new int[] { }).Count == 0, "empty input");
        Check(4, LargestDivisibleSubset.Compute(new int[] { 7 }).SequenceEqual(new int[] { 7 }), "single element");

        result = LargestDivisibleSubset.Compute(new int[] { 24, 6, 1, 3 });
        Check(5, result.SequenceEqual(new int[] { 1, 3, 6, 24 }), "unsorted input | Got: " + Fmt(result));

        result = LargestDivisibleSubset.Compute(new int[] { 4, 6, 9, 14 });
        Check(6, result.Count == 1 && new int[] { 4, 6, 9, 14 }.Contains(result[0]),
            "no pair divides: any single element | Got: " + Fmt(result));

        result = LargestDivisibleSubset.Compute(new int[] { 2, 3, 4, 8, 9, 27 });
        Check(7, (result.SequenceEqual(new int[] { 2, 4, 8 }) || result.SequenceEqual(new int[] { 3, 9, 27 })) && result.Count == 3,
            "two tied chains: one of them | Got: " + Fmt(result));

        try
        {
            LargestDivisibleSubset.Compute(new int[] { 0, 2 });
            Check(8, false, "zero | Expected: ArgumentException, Got: no exception");
        }
        catch (ArgumentException)
        {
            Check(8, true, "non-positive element raises ArgumentException");
        }

        JavaRandom rng = new JavaRandom(24);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            List<int> pool = new List<int>();
            for (int v = 1; v <= 30; v++)
            {
                pool.Add(v);
            }
            // Collections.shuffle(pool, rng)
            for (int s = pool.Count; s > 1; s--)
            {
                int swapWith = rng.NextInt(s);
                int tmp = pool[s - 1];
                pool[s - 1] = pool[swapWith];
                pool[swapWith] = tmp;
            }
            int[] nums = new int[rng.NextInt(10)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = pool[i];
            }
            List<int> subset = LargestDivisibleSubset.Compute(nums);
            if (!Valid(subset, nums) || subset.Count != LargestDivisibleSubset.LargestDivisibleSubsetSizeBruteForce(nums))
            {
                bad.Add(Fmt(nums) + " -> " + Fmt(subset));
            }
        }
        Check(9, bad.Count == 0, "300 seeded random sets: valid subset of the maximum size | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        int[] unchanged = { 24, 6, 1, 3 };
        LargestDivisibleSubset.Compute(unchanged);
        Check(10, unchanged.SequenceEqual(new int[] { 24, 6, 1, 3 }), "the input array is not modified");

        return failures > 0 ? 1 : 0;
    }
}
