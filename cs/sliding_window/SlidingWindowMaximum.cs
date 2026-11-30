/*
 * This problem was asked by Google.
 *
 * Given an array of integers and a number k, where 1 <= k <= length of the
 * array, compute the maximum values of each subarray of length k.
 *
 * For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
 * [10, 7, 8, 8], since:
 *
 * 10 = max(10, 5, 2)
 * 7 = max(5, 2, 7)
 * 8 = max(2, 7, 8)
 * 8 = max(7, 8, 7)
 *
 * Do this in O(n) time and O(k) space. You can modify the input array
 * in-place and you do not need to store the results. You can simply print
 * them out as you compute them.
 */

#nullable enable

using System;
using System.Globalization;
using System.Linq;

namespace Dcp_sliding_window_SlidingWindowMaximum;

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
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class SlidingWindowMaximum
{
    /// <summary>
    /// Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
    /// whose values are &lt;= the current value (they can never be the max again while the current value is in
    /// the window). Pop from the front any index that has fallen out of the window (done before the push, so at
    /// most k indices are ever held). The front of the deque is always the max for the current window. The deque
    /// is a small circular buffer of capacity k, so the working space really is O(k).
    ///
    /// Returns an empty array for an empty input, k &lt;= 0, or k larger than the array.
    ///
    /// Time Complexity: O(n) - each index is pushed and popped at most once
    /// Space Complexity: O(k) working space (the deque holds at most k indices); the returned array is
    /// O(n-k+1) and not counted toward the problem's O(k) bound
    /// </summary>
    public static int[] Compute(int[] nums, int k)
    {
        if (nums.Length == 0 || k <= 0 || k > nums.Length)
        {
            return new int[0];
        }

        int[] window = new int[k];              // circular buffer of indices, values in decreasing order
        int head = 0;
        int size = 0;
        int[] result = new int[nums.Length - k + 1];

        for (int i = 0; i < nums.Length; i++)
        {
            if (size > 0 && window[head] <= i - k)          // front index has fallen out of the window
            {
                head = (head + 1) % k;
                size--;
            }
            while (size > 0 && nums[window[(head + size - 1) % k]] <= nums[i])
            {
                size--;
            }
            window[(head + size) % k] = i;
            size++;

            if (i >= k - 1)
            {
                result[i - k + 1] = nums[window[head]];
            }
        }

        return result;
    }

    /// <summary>Independent oracle: scan every window.</summary>
    public static int[] SlidingWindowMaximumBruteForce(int[] nums, int k)
    {
        if (nums.Length == 0 || k <= 0 || k > nums.Length)
        {
            return new int[0];
        }
        int[] result = new int[nums.Length - k + 1];
        for (int start = 0; start < result.Length; start++)
        {
            int max = nums[start];
            for (int i = start + 1; i < start + k; i++)
            {
                max = Math.Max(max, nums[i]);
            }
            result[start] = max;
        }
        return result;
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

    private static string FmtArray(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    private static int[] CopyOfRange(int[] source, int from, int to)
    {
        int[] copy = new int[to - from];
        Array.Copy(source, from, copy, 0, to - from);
        return copy;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 10, 5, 2, 7, 8, 7 },
            new int[] { 1, 2, 3, 4, 5 },
            new int[] { 5, 4, 3, 2, 1 },
            new int[] { 9 },
            new int[] { 4, 4, 4, 4 },
            new int[] { 1, 3, -1, -3, 5, 3, 6, 7 },
        };
        int[] ks = { 3, 1, 5, 1, 2, 3 };
        int[][] expecteds =
        {
            new int[] { 10, 7, 8, 8 },
            new int[] { 1, 2, 3, 4, 5 },
            new int[] { 5 },
            new int[] { 9 },
            new int[] { 4, 4, 4 },
            new int[] { 3, 3, 5, 5, 6, 7 },
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int[] result = SlidingWindowMaximum.Compute((int[])inputs[i].Clone(), ks[i]);
            Check(number, result.SequenceEqual(expecteds[i]), "Input: " + FmtArray(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + FmtArray(expecteds[i]) + ", Got: " + FmtArray(result));
        }

        // Extra (Java): degenerate arguments return an empty array.
        number++;
        Check(number, SlidingWindowMaximum.Compute(new int[0], 3).Length == 0
                && SlidingWindowMaximum.Compute(new int[] { 1, 2 }, 0).Length == 0
                && SlidingWindowMaximum.Compute(new int[] { 1, 2 }, 3).Length == 0,
                "empty input, k <= 0 and k > n give an empty result");

        // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
        number++;
        JavaRandom rng = new JavaRandom(71);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            int[] nums = new int[1 + rng.NextInt(20)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(9) - 4;
            }
            if (round % 50 == 0)
            {
                nums[0] = int.MinValue;
                nums[nums.Length - 1] = int.MaxValue;
            }
            int k = 1 + rng.NextInt(nums.Length);
            if (!SlidingWindowMaximum.Compute(nums, k).SequenceEqual(SlidingWindowMaximum.SlidingWindowMaximumBruteForce(nums, k)))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 seeded random arrays match the brute-force oracle | Bad: " + bad);

        // Extra (Java): large input runs in linear time.
        number++;
        int n = 1_000_000;
        int[] big = new int[n];
        for (int i = 0; i < n; i++)
        {
            big[i] = (int)(((long)i * 7919) % 10007);
        }
        int[] maxima = SlidingWindowMaximum.Compute(big, 1000);
        int[] firstWindow = SlidingWindowMaximum.SlidingWindowMaximumBruteForce(CopyOfRange(big, 0, 1000), 1000);
        int[] lastWindow = SlidingWindowMaximum.SlidingWindowMaximumBruteForce(CopyOfRange(big, n - 1000, n), 1000);
        Check(number, maxima.Length == n - 999 && maxima[0] == firstWindow[0] && maxima[maxima.Length - 1] == lastWindow[0],
                n + " elements with a window of 1000 (first and last windows checked)");

        return failures > 0 ? 1 : 0;
    }
}
