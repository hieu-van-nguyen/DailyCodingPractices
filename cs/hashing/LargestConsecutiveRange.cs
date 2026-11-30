/*
 * This problem was asked by Airbnb.
 *
 * Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
 *
 * For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
 *
 * (The range is returned as a long[]{low, high}; an empty array has no range and returns null.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_hashing_LargestConsecutiveRange;

public static class LargestConsecutiveRange
{
    /// <summary>
    /// Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
    /// start, walk upward while the next integer is present. Each number is visited a constant number of times
    /// (once as a possible start check, and at most once inside a walk, because walks only begin at range
    /// starts), so the whole thing is linear. Returns {low, high}, both inclusive. Ties between ranges of equal
    /// size go to the smaller range start. An empty array returns null; duplicates are fine. The values are
    /// kept as longs so that int.MaxValue and int.MinValue cause no overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long[]? LargestRange(int[] nums)
    {
        HashSet<long> present = new HashSet<long>();
        foreach (int num in nums)
        {
            present.Add((long)num);
        }
        long[]? best = null;
        foreach (long start in present)
        {
            if (present.Contains(start - 1))
            {
                continue;
            }
            long end = start;
            while (present.Contains(end + 1))
            {
                end++;
            }
            if (best == null || end - start > best[1] - best[0] || (end - start == best[1] - best[0] && start < best[0]))
            {
                best = new long[] { start, end };
            }
        }
        return best;
    }

    /// <summary>Independent oracle: sort the distinct values and scan for the longest run of consecutive integers.</summary>
    public static long[]? LargestRangeBySorting(int[] nums)
    {
        SortedSet<int> distinct = new SortedSet<int>();
        foreach (int num in nums)
        {
            distinct.Add(num);
        }
        if (distinct.Count == 0)
        {
            return null;
        }
        long[] values = new long[distinct.Count];
        int index = 0;
        foreach (int value in distinct)
        {
            values[index++] = value;
        }
        long best = values[0];
        long runStart = values[0];
        long bestEnd = values[0];
        for (int i = 1; i < values.Length; i++)
        {
            long previous = values[i - 1];
            long current = values[i];
            if (current != previous + 1)
            {
                runStart = current;
            }
            if (current - runStart > bestEnd - best)
            {
                best = runStart;
                bestEnd = current;
            }
        }
        return new long[] { best, bestEnd };
    }
}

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

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, nextInt(i)).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T temp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = temp;
        }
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

    private static string Show(long[]? range)
    {
        return range == null ? "null" : "(" + range[0] + ", " + range[1] + ")";
    }

    /// <summary>Java's Arrays.equals for long[] (null-safe).</summary>
    private static bool ArrEq(long[]? a, long[]? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    /// <summary>Java's Arrays.toString for int[].</summary>
    private static string FmtInts(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] prompt = { 9, 6, 1, 3, 8, 10, 12, 11 };
        long[]? result = LargestConsecutiveRange.LargestRange(prompt);
        Check(1, ArrEq(result, new long[] { 8, 12 }), "prompt example | Expected: (8, 12), Got: " + Show(result));

        int[][] inputs =
        {
            new int[] { }, new int[] { 5 }, new int[] { 1, 2, 3 }, new int[] { 3, 2, 1 }, new int[] { 1, 3, 5 },
            new int[] { 10, 10, 10 }, new int[] { -3, -2, -1, 0, 1 }, new int[] { 100, 4, 200, 1, 3, 2 },
            new int[] { 1, 2, 10, 11 }, new int[] { 0, 1, 5, 6, 7, 20 }
        };
        long[]?[] expecteds =
        {
            null, new long[] { 5, 5 }, new long[] { 1, 3 }, new long[] { 1, 3 }, new long[] { 1, 1 },
            new long[] { 10, 10 }, new long[] { -3, 1 }, new long[] { 1, 4 }, new long[] { 1, 2 }, new long[] { 5, 7 }
        };
        int number = 1;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            result = LargestConsecutiveRange.LargestRange(inputs[i]);
            Check(number, ArrEq(result, expecteds[i]) && ArrEq(result, LargestConsecutiveRange.LargestRangeBySorting(inputs[i])),
                    FmtInts(inputs[i]) + " | Expected: " + Show(expecteds[i]) + ", Got: " + Show(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(193);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            int[] nums = new int[rng.NextInt(21)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(31) - 15;
            }
            if (!ArrEq(LargestConsecutiveRange.LargestRange(nums), LargestConsecutiveRange.LargestRangeBySorting(nums)))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: " + bad);

        number++;
        int n = 300_000;
        List<int> shuffled = new List<int>();
        for (int i = 0; i < n; i += 2)
        {
            shuffled.Add(i);
        }
        for (int i = 1; i < n; i += 2)
        {
            shuffled.Add(i);
        }
        new JavaRandom(7).Shuffle(shuffled);
        int[] big = new int[n];
        for (int i = 0; i < n; i++)
        {
            big[i] = shuffled[i];
        }
        Check(number, ArrEq(LargestConsecutiveRange.LargestRange(big), new long[] { 0, n - 1 }),
                n + " shuffled numbers forming one range, in linear time");

        number++;
        Check(number, ArrEq(LargestConsecutiveRange.LargestRange(new int[] { int.MaxValue, int.MaxValue - 1, int.MinValue }),
                        new long[] { int.MaxValue - 1L, int.MaxValue })
                        && ArrEq(LargestConsecutiveRange.LargestRange(new int[] { int.MinValue, int.MinValue + 1 }),
                        new long[] { int.MinValue, int.MinValue + 1L }),
                "extreme int values do not overflow when probing n - 1 and n + 1");

        return failures > 0 ? 1 : 0;
    }
}
