/*
 * This problem was asked by Google.
 *
 * Given an array of elements, return the length of the longest subarray
 * where all its elements are distinct.
 *
 * For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
 * longest subarray of distinct elements is [5, 2, 3, 4, 1]
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_sliding_window_LongestDistinctSubarray;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }
}

public static class LongestDistinctSubarray
{
    /// <summary>
    /// Sliding window [left, right] that always holds distinct elements. <c>lastSeen</c> maps each value to the
    /// index where it most recently appeared. When nums[right] was seen at an index inside the current window,
    /// jump <c>left</c> just past that earlier occurrence; the window is distinct again without ever moving
    /// <c>left</c> backwards. Works for any element type with Equals/GetHashCode.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k), k = distinct values
    /// </summary>
    public static int Compute<T>(IList<T> nums) where T : notnull
    {
        Dictionary<T, int> lastSeen = new Dictionary<T, int>();
        int left = 0;
        int best = 0;
        for (int right = 0; right < nums.Count; right++)
        {
            T item = nums[right];
            if (lastSeen.TryGetValue(item, out int previous) && previous >= left)
            {
                left = previous + 1;
            }
            lastSeen[item] = right;
            best = Math.Max(best, right - left + 1);
        }
        return best;
    }

    /// <summary>Convenience overload for int arrays.</summary>
    public static int Compute(int[] nums)
    {
        List<int> boxed = new List<int>(nums.Length);
        foreach (int value in nums)
        {
            boxed.Add(value);
        }
        return Compute<int>(boxed);
    }

    /// <summary>Independent oracle: try every start and extend while elements stay distinct.</summary>
    public static int ComputeBruteForce<T>(IList<T> nums) where T : notnull
    {
        int best = 0;
        for (int start = 0; start < nums.Count; start++)
        {
            HashSet<T> seen = new HashSet<T>();
            for (int i = start; i < nums.Count; i++)
            {
                if (!seen.Add(nums[i]))
                {
                    break;
                }
            }
            best = Math.Max(best, seen.Count);
        }
        return best;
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

    /// <summary>Java's List.toString(): [a, b, c].</summary>
    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<object>> inputs = new List<List<object>>
        {
            new List<object> { 5, 1, 3, 5, 2, 3, 4, 1 },
            new List<object>(),
            new List<object> { 7 },
            new List<object> { 1, 1, 1, 1 },
            new List<object> { 1, 2, 3, 4 },                  // already all distinct
            new List<object> { 1, 2, 1, 3, 4, 2, 3 },         // [1, 3, 4, 2]
            new List<object> { 2, 1, 2, 1, 2 },
            new List<object> { 1, 2, 3, 1, 2, 3 },
            new List<object> { "a", "b", "a", "c" },          // not limited to numbers
        };
        int[] expecteds = { 5, 0, 1, 1, 4, 4, 2, 3, 3 };

        int number = 0;
        for (int i = 0; i < inputs.Count; i++)
        {
            number++;
            int result = LongestDistinctSubarray.Compute<object>(inputs[i]);
            Check(number, result == expecteds[i], "nums=" + Fmt(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        JavaRandom rng = new JavaRandom(9);
        List<List<int>> bad = new List<List<int>>();
        for (int round = 0; round < 500; round++)
        {
            List<int> nums = new List<int>();
            int length = rng.NextInt(15);
            for (int i = 0; i < length; i++)
            {
                nums.Add(rng.NextInt(6));
            }
            if (LongestDistinctSubarray.Compute<int>(nums) != LongestDistinctSubarray.ComputeBruteForce<int>(nums))
            {
                bad.Add(nums);
            }
        }
        string badText = "[" + string.Join(", ", bad.Take(Math.Min(2, bad.Count)).Select(x => Fmt(x))) + "]";
        Check(number, bad.Count == 0, "500 seeded random arrays match the oracle | Bad: " + badText);

        number++;
        Check(number, LongestDistinctSubarray.Compute(new int[] { 5, 1, 3, 5, 2, 3, 4, 1 }) == 5 && LongestDistinctSubarray.Compute(new int[0]) == 0,
            "the int[] overload agrees with the list version");

        return failures > 0 ? 1 : 0;
    }
}
