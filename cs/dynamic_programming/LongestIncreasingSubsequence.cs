/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers, find the length of the longest increasing
 * subsequence in the array. The subsequence does not necessarily have to
 * be contiguous.
 *
 * For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
 * 11, 7, 15], the longest increasing subsequence has length 6: it is
 * 0, 2, 6, 9, 11, 15.
 *
 * This problem was asked by Facebook.
 *
 * Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_LongestIncreasingSubsequence;

public static class LongestIncreasingSubsequence
{
    /// <summary>First index in tails[0..size) whose value is &gt;= num (Python's bisect_left), or size if there is none.</summary>
    private static int BisectLeft(int[] tails, int size, int num)
    {
        int low = 0;
        int high = size;
        while (low < high)
        {
            int mid = (low + high) >>> 1;
            if (tails[mid] < num)
            {
                low = mid + 1;
            }
            else
            {
                high = mid;
            }
        }
        return low;
    }

    /// <summary>
    /// Patience-sorting approach: maintain <c>tails</c>, where tails[k] is the smallest possible tail value of any
    /// increasing subsequence of length k + 1 found so far. For each new number, binary search for the first tail
    /// &gt;= num and overwrite it (extending that subsequence length's best tail downward, which keeps future
    /// extensions easier); if num is larger than every tail, it extends the longest subsequence found so far by
    /// one. The final length of <c>tails</c> is the answer.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int Compute(int[] nums)
    {
        int[] tails = new int[nums.Length];
        int size = 0;
        foreach (int num in nums)
        {
            int index = BisectLeft(tails, size, num);
            tails[index] = num;
            if (index == size)
            {
                size++;
            }
        }
        return size;
    }

    /// <summary>
    /// The O(n log n) algorithm above, extended to return an actual longest strictly increasing subsequence rather
    /// than only its length. Besides <c>tails</c> (the smallest tail value for each length) it keeps
    /// tailIndex[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
    /// previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
    /// (-1 when there is none).
    /// Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
    /// predecessor is the tail of the next shorter length. Following the previous links back from the last tail
    /// yields the subsequence.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int[] LongestIncreasingSubsequenceItems(int[] nums)
    {
        int n = nums.Length;
        int[] tails = new int[n];
        int[] tailIndex = new int[n];
        int[] previous = new int[n];
        int size = 0;
        for (int i = 0; i < n; i++)
        {
            int k = BisectLeft(tails, size, nums[i]);
            tails[k] = nums[i];
            tailIndex[k] = i;
            if (k == size)
            {
                size++;
            }
            previous[i] = k > 0 ? tailIndex[k - 1] : -1;
        }
        int[] result = new int[size];
        int at = size > 0 ? tailIndex[size - 1] : -1;
        for (int pos = size - 1; pos >= 0; pos--)
        {
            result[pos] = nums[at];
            at = previous[at];
        }
        return result;
    }

    /// <summary>Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position).</summary>
    public static int LongestIncreasingSubsequenceQuadratic(int[] nums)
    {
        int[] best = new int[nums.Length];
        Array.Fill(best, 1);
        int answer = 0;
        for (int i = 0; i < nums.Length; i++)
        {
            for (int j = 0; j < i; j++)
            {
                if (nums[j] < nums[i])
                {
                    best[i] = Math.Max(best[i], best[j] + 1);
                }
            }
            answer = Math.Max(answer, best[i]);
        }
        return answer;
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

    private static string Fmt(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static bool StrictlyIncreasing(int[] items)
    {
        for (int i = 1; i < items.Length; i++)
        {
            if (items[i - 1] >= items[i])
            {
                return false;
            }
        }
        return true;
    }

    private static bool IsSubsequence(int[] items, int[] nums)
    {
        int pos = 0;
        foreach (int num in nums)
        {
            if (pos < items.Length && items[pos] == num)
            {
                pos++;
            }
        }
        return pos == items.Length;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15 },
            new int[] { },
            new int[] { 5 },
            new int[] { 5, 4, 3, 2, 1 },          // strictly decreasing
            new int[] { 1, 2, 3, 4, 5 },          // strictly increasing
            new int[] { 10, 9, 2, 5, 3, 7, 101, 18 },  // classic example -> [2,3,7,101] or [2,3,7,18]
        };
        int[] expecteds = { 6, 0, 1, 1, 5, 4 };
        for (int i = 0; i < inputs.Length; i++)
        {
            int result = LongestIncreasingSubsequence.Compute(inputs[i]);
            Check(i + 1, result == expecteds[i], "nums=" + Fmt(inputs[i]) + " | Expected: " + expecteds[i]
                + ", Got: " + result);
        }

        // --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
        int[] sequence = { 0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15 };
        int[] items = LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(sequence);
        bool ok = items.Length == 6 && StrictlyIncreasing(items) && IsSubsequence(items, sequence);
        Check(7, ok, "second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: "
            + Fmt(items));

        int[] decreasing = LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(new int[] { 3, 2, 1 });
        ok = LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(new int[] { }).Length == 0
            && LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(new int[] { 7 }).SequenceEqual(new int[] { 7 })
            && (decreasing.SequenceEqual(new int[] { 3 }) || decreasing.SequenceEqual(new int[] { 2 })
                || decreasing.SequenceEqual(new int[] { 1 }))
            && LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(new int[] { 2, 2, 2 }).SequenceEqual(new int[] { 2 })
            && LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(new int[] { 1, 2, 3 }).SequenceEqual(new int[] { 1, 2, 3 });
        Check(8, ok, "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)");

        JavaRandom rng = new JavaRandom(364);
        int bad = 0;
        string firstBad = "[]";
        for (int round = 0; round < 2000; round++)
        {
            int[] nums = new int[rng.NextInt(15)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(17) - 8;
            }
            int[] found = LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(nums);
            int expected = LongestIncreasingSubsequence.LongestIncreasingSubsequenceQuadratic(nums);
            if (found.Length != expected || found.Length != LongestIncreasingSubsequence.Compute(nums)
                || !StrictlyIncreasing(found) || !IsSubsequence(found, nums))
            {
                if (bad == 0)
                {
                    firstBad = Fmt(nums);
                }
                bad++;
            }
        }
        Check(9, bad == 0, "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the "
            + "array, and has the optimal length from the O(n^2) oracle | Bad: " + firstBad);

        int[] big = new int[200_000];
        for (int i = 0; i < big.Length; i++)
        {
            big[i] = (int)((i * 7919L) % 100_003);
        }
        items = LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(big);
        Check(10, items.Length == LongestIncreasingSubsequence.Compute(big) && StrictlyIncreasing(items)
            && IsSubsequence(items, big), "200000 elements in O(n log n) | Length " + items.Length);

        // Extreme values must order correctly (no subtraction-based comparison that could overflow).
        int[] extremes = { int.MaxValue, int.MinValue, 0, int.MaxValue, int.MinValue };
        Check(11, LongestIncreasingSubsequence.Compute(extremes) == 3
            && LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(extremes)
                .SequenceEqual(new int[] { int.MinValue, 0, int.MaxValue }),
            "extreme int values compare correctly | Got: " + Fmt(LongestIncreasingSubsequence.LongestIncreasingSubsequenceItems(extremes)));

        return failures > 0 ? 1 : 0;
    }
}
