/*
 * This problem was asked by Microsoft.
 *
 * Given an unsorted array of integers, find the length of the longest
 * consecutive elements sequence.
 *
 * For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
 * element sequence is [1, 2, 3, 4]. Return its length: 4.
 *
 * Your algorithm should run in O(n) complexity.
 *
 * This problem was asked by Facebook.
 *
 * Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
 *
 * For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_hashing_LongestConsecutiveSequence;

public static class LongestConsecutiveSequence
{
    /// <summary>
    /// Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
    /// are the start of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
    /// run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
    /// fully consecutive input) despite looking like an O(n) algorithm. Values are kept as longs so the probes
    /// for num - 1 and num + 1 cannot overflow at the int limits.
    ///
    /// Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
    /// Space Complexity: O(n), for the set
    /// </summary>
    public static int LongestConsecutive(int[] nums)
    {
        HashSet<long> numSet = new HashSet<long>();
        foreach (int num in nums)
        {
            numSet.Add((long)num);
        }
        int longest = 0;
        foreach (long num in numSet)
        {
            if (!numSet.Contains(num - 1))
            {
                int length = 1;
                long current = num;
                while (numSet.Contains(current + 1))
                {
                    current++;
                    length++;
                }
                longest = Math.Max(longest, length);
            }
        }
        return longest;
    }

    /// <summary>Independent oracle: sort the distinct values and take the longest run of +1 steps.</summary>
    public static int LongestConsecutiveBySorting(int[] nums)
    {
        SortedSet<int> distinct = new SortedSet<int>();
        foreach (int num in nums)
        {
            distinct.Add(num);
        }
        int best = distinct.Count == 0 ? 0 : 1;
        int run = best;
        long? previous = null;
        foreach (int current in distinct)
        {
            if (previous != null)
            {
                run = current == previous.Value + 1 ? run + 1 : 1;
                best = Math.Max(best, run);
            }
            previous = (long)current;
        }
        return best;
    }
}

/// <summary>Exact java.util.Random 48-bit LCG so seeded tests reproduce Java's streams.</summary>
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    private static string Fmt(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 100, 4, 200, 1, 3, 2 },
            new int[] { },
            new int[] { 1 },
            new int[] { 1, 2, 0, 1 },                          // duplicates don't inflate the count
            new int[] { 9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6 },   // -1..1 is a 3-run; 3..9 is a 7-run
            new int[] { 5, 4, 3, 2, 1 },                       // already consecutive, unordered input
        };
        int[] expecteds = { 4, 0, 1, 3, 7, 5 };
        for (int i = 0; i < inputs.Length; i++)
        {
            int got = LongestConsecutiveSequence.LongestConsecutive(inputs[i]);
            Check(i + 1, got == expecteds[i], $"nums={Fmt(inputs[i])} | Expected: {expecteds[i]}, Got: {got}");
        }

        // --- second prompt: the same problem (p373) ---
        int result = LongestConsecutiveSequence.LongestConsecutive(new int[] { 5, 2, 99, 3, 4, 1, 100 });
        Check(7, result == 5, $"second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: {result}");

        JavaRandom rng = new JavaRandom(373);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            int[] nums = new int[rng.NextInt(19)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(25) - 12;
            }
            if (LongestConsecutiveSequence.LongestConsecutive(nums) != LongestConsecutiveSequence.LongestConsecutiveBySorting(nums))
            {
                bad++;
            }
        }
        Check(8, bad == 0, $"2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: {bad}");

        Check(9, LongestConsecutiveSequence.LongestConsecutive(new int[] { int.MaxValue, int.MinValue, int.MaxValue - 1 }) == 2
                        && LongestConsecutiveSequence.LongestConsecutive(new int[] { int.MinValue, int.MinValue + 1, int.MinValue + 2 }) == 3,
                "extreme int values do not overflow when probing num - 1 and num + 1");

        return failures > 0 ? 1 : 0;
    }
}
