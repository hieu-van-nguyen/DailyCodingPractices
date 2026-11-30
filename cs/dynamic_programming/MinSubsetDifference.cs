/*
 * This problem was asked by Microsoft.
 *
 * Given an array of positive integers, divide the array into two subsets
 * such that the difference between the sum of the subsets is as small as
 * possible.
 *
 * For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
 * {5, 15, 20}, which has a difference of 5, which is the smallest possible
 * difference.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_MinSubsetDifference;

/// <summary>The two subsets (each in the original order) and the difference of their sums.</summary>
public record Split(List<int> Smaller, List<int> Larger, long Difference);

public static class MinSubsetDifference
{
    /// <summary>
    /// Subset-sum DP. If one subset has sum s, the other has total - s, and
    /// the difference is total - 2s; so find the reachable s &lt;= total / 2
    /// that is largest. <c>how[s]</c> stores the index of the item whose
    /// processing first made sum s reachable; the previous sum s - nums[i]
    /// was reachable <em>before</em> item i, so walking back through <c>how</c>
    /// uses each item at most once and recovers an actual subset.
    /// <para>Returns (smaller subset, larger subset, difference), each subset
    /// listed in the original order. The split is one optimal answer; when
    /// several exist, which one is returned is not specified. Elements must
    /// be positive integers, otherwise <c>ArgumentException</c>. Sums are held in longs.</para>
    /// <para>Time Complexity: O(n * total)</para>
    /// <para>Space Complexity: O(total)</para>
    /// </summary>
    public static Split Compute(int[] nums)
    {
        foreach (int x in nums)
        {
            if (x <= 0)
            {
                throw new ArgumentException("all elements must be positive integers");
            }
        }

        long total = 0;
        foreach (int x in nums)
        {
            total += x;
        }
        long half = total / 2;
        Dictionary<long, int> how = new Dictionary<long, int>();
        how[0L] = -1;
        for (int i = 0; i < nums.Length; i++)
        {
            List<long> snapshot = new List<long>(how.Keys);   // sums reachable before item i
            foreach (long s in snapshot)
            {
                long newSum = s + nums[i];
                if (newSum <= half && !how.ContainsKey(newSum))
                {
                    how[newSum] = i;
                }
            }
        }

        long best = 0;
        foreach (long s in how.Keys)
        {
            best = Math.Max(best, s);
        }
        bool[] chosen = new bool[nums.Length];
        long cursor = best;
        while (cursor > 0)
        {
            int idx = how[cursor];
            chosen[idx] = true;
            cursor -= nums[idx];
        }

        List<int> smaller = new List<int>();
        List<int> larger = new List<int>();
        for (int i = 0; i < nums.Length; i++)
        {
            (chosen[i] ? smaller : larger).Add(nums[i]);
        }
        return new Split(smaller, larger, total - 2 * best);
    }

    /// <summary>Independent oracle: try every subset.</summary>
    public static long MinSubsetDifferenceBruteForce(int[] nums)
    {
        long total = 0;
        foreach (int x in nums)
        {
            total += x;
        }
        long best = long.MaxValue;
        for (int mask = 0; mask < (1 << nums.Length); mask++)
        {
            long sum = 0;
            for (int k = 0; k < nums.Length; k++)
            {
                if (((mask >> k) & 1) == 1)
                {
                    sum += nums[k];
                }
            }
            best = Math.Min(best, Math.Abs(total - 2 * sum));
        }
        return best;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
internal sealed class JavaRandom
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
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

    private static long SumList(List<int> list)
    {
        long total = 0;
        foreach (int x in list)
        {
            total += x;
        }
        return total;
    }

    private static bool IsPartition(int[] nums, List<int> a, List<int> b)
    {
        List<int> all = new List<int>(a);
        all.AddRange(b);
        int[] merged = all.ToArray();
        Array.Sort(merged);
        int[] expected = (int[])nums.Clone();
        Array.Sort(expected);
        return merged.SequenceEqual(expected);
    }

    private static string Show(Split r)
    {
        return Fmt(r.Smaller) + ", " + Fmt(r.Larger) + ", " + r.Difference;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] nums = { 5, 10, 15, 20, 25 };
        Split r = MinSubsetDifference.Compute(nums);
        long sa = SumList(r.Smaller);
        long sb = SumList(r.Larger);
        bool ok = r.Difference == 5 && IsPartition(nums, r.Smaller, r.Larger)
            && Math.Min(sa, sb) == 35 && Math.Max(sa, sb) == 40 && sb - sa == r.Difference;
        Check(1, ok, $"prompt example: sums 35 and 40, difference 5 | Got: {Show(r)}");

        r = MinSubsetDifference.Compute(new int[0]);
        Check(2, r.Smaller.Count == 0 && r.Larger.Count == 0 && r.Difference == 0, $"empty array | Got: {Show(r)}");

        r = MinSubsetDifference.Compute(new int[] { 7 });
        Check(3, r.Smaller.Count == 0 && r.Larger.SequenceEqual(new List<int> { 7 }) && r.Difference == 7,
            $"single element | Got: {Show(r)}");

        r = MinSubsetDifference.Compute(new int[] { 4, 4 });
        Check(4, r.Difference == 0 && r.Smaller.SequenceEqual(new List<int> { 4 }) && r.Larger.SequenceEqual(new List<int> { 4 }),
            $"perfect split | Got: {Show(r)}");

        nums = new int[] { 1, 2, 3, 9 };
        r = MinSubsetDifference.Compute(nums);
        ok = r.Difference == 3 && IsPartition(nums, r.Smaller, r.Larger) && r.Larger.SequenceEqual(new List<int> { 9 });
        Check(5, ok, $"one huge element dominates | Got: {Show(r)}");

        nums = new int[] { 3, 1, 4, 2, 2 };
        r = MinSubsetDifference.Compute(nums);
        ok = r.Difference == 0 && IsPartition(nums, r.Smaller, r.Larger) && SumList(r.Smaller) == 6 && SumList(r.Larger) == 6;
        Check(6, ok, $"duplicates, perfect split to 6 and 6 | Got: {Show(r)}");

        int[][] invalid = { new[] { 1, -2 }, new[] { 0, 3 } };
        for (int i = 0; i < invalid.Length; i++)
        {
            bool raised = false;
            try
            {
                MinSubsetDifference.Compute(invalid[i]);
            }
            catch (ArgumentException)
            {
                raised = true;
            }
            Check(7 + i, raised, $"non-positive element {Fmt(invalid[i])} raises ArgumentException");
        }

        JavaRandom rng = new JavaRandom(6);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[] arr = new int[rng.NextInt(10)];
            for (int i = 0; i < arr.Length; i++)
            {
                arr[i] = 1 + rng.NextInt(12);
            }
            Split s = MinSubsetDifference.Compute(arr);
            if (s.Difference != MinSubsetDifference.MinSubsetDifferenceBruteForce(arr) || !IsPartition(arr, s.Smaller, s.Larger)
                || SumList(s.Larger) - SumList(s.Smaller) != s.Difference || s.Difference < 0)
            {
                bad.Add(Fmt(arr));
            }
        }
        Check(9, bad.Count == 0, "300 seeded random arrays: optimal difference, valid partition | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
