/*
 * This problem was asked by Facebook.
 *
 * Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.
 *
 * For example, given the following list:
 *
 * ```python
 * [3, 5, 8, 0, 8]
 * ```
 *
 * Return the following 3 partitions:
 *
 * ```python
 * [[3, 5],
 *  [8, 0],
 *  [8]]
 * ```
 *
 * Which each add up to 8.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_PartitionIntoThreeEqualSums;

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

public static class PartitionIntoThreeEqualSums
{
    private static List<int> Slice(int[] nums, int from, int to)
    {
        List<int> output = new List<int>(to - from);
        for (int i = from; i < to; i++)
        {
            output.Add(nums[i]);
        }
        return output;
    }

    /// <summary>
    /// One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
    /// reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
    /// LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
    /// keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
    /// than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
    /// the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
    ///
    /// The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
    /// accepted (negative numbers throw ArgumentException). When the whole array sums to zero (all zeros) any
    /// three non-empty parts work; the first two elements and the rest are returned, if there are at least three
    /// elements. Otherwise returns null (the prompt's "null"), including arrays shorter than
    /// three, where three non-empty partitions cannot exist. The total is accumulated in a long.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the returned slices
    /// </summary>
    public static List<List<int>>? PartitionInThree(int[] nums)
    {
        foreach (int x in nums)
        {
            if (x < 0)
            {
                throw new ArgumentException("nums must be non-negative integers");
            }
        }
        int n = nums.Length;
        long total = 0;
        foreach (int x in nums)
        {
            total += x;
        }
        if (n < 3 || total % 3 != 0)
        {
            return null;
        }
        long target = total / 3;
        if (target == 0)
        {
            List<List<int>> zeroParts = new List<List<int>>();
            zeroParts.Add(Slice(nums, 0, 1));
            zeroParts.Add(Slice(nums, 1, 2));
            zeroParts.Add(Slice(nums, 2, n));
            return zeroParts;
        }
        int firstCut = -1;
        int secondCut = -1;
        long running = 0;
        for (int index = 0; index < n; index++)
        {
            running += nums[index];
            if (running == target)
            {
                firstCut = index;
            }
            else if (running == 2 * target)
            {
                secondCut = index;
            }
        }
        if (firstCut == -1 || secondCut == -1)
        {
            return null;
        }
        List<List<int>> parts = new List<List<int>>();
        parts.Add(Slice(nums, 0, firstCut + 1));
        parts.Add(Slice(nums, firstCut + 1, secondCut + 1));
        parts.Add(Slice(nums, secondCut + 1, n));
        return parts;
    }

    private static long Sum(int[] nums, int from, int to)
    {
        long s = 0;
        for (int i = from; i < to; i++)
        {
            s += nums[i];
        }
        return s;
    }

    /// <summary>Independent oracle: try every pair of cut points.</summary>
    public static bool CanPartitionByBruteForce(int[] nums)
    {
        int n = nums.Length;
        for (int i = 1; i < n; i++)
        {
            for (int j = i + 1; j < n; j++)
            {
                long a = Sum(nums, 0, i);
                if (a == Sum(nums, i, j) && a == Sum(nums, j, n))
                {
                    return true;
                }
            }
        }
        return false;
    }

    internal static List<int> SliceAll(int[] part)
    {
        return Slice(part, 0, part.Length);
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static string FmtNested(List<List<int>>? lists)
    {
        if (lists == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", lists.Select(part => Fmt(part))) + "]";
    }

    private static bool SameLists(List<List<int>>? a, List<List<int>>? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        if (a.Count != b.Count)
        {
            return false;
        }
        for (int k = 0; k < a.Count; k++)
        {
            if (!a[k].SequenceEqual(b[k]))
            {
                return false;
            }
        }
        return true;
    }

    private static List<List<int>> Lists(params int[][] parts)
    {
        List<List<int>> output = new List<List<int>>();
        foreach (int[] part in parts)
        {
            output.Add(PartitionIntoThreeEqualSums.SliceAll(part));
        }
        return output;
    }

    private static int[][] P(params int[][] parts)
    {
        return parts;
    }

    /// <summary>Null, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums.</summary>
    private static bool Valid(int[] nums, List<List<int>>? result)
    {
        if (result == null)
        {
            return true;
        }
        if (result.Count != 3)
        {
            return false;
        }
        List<int> joined = new List<int>();
        long[] sums = new long[3];
        for (int p = 0; p < 3; p++)
        {
            if (result[p].Count == 0)
            {
                return false;
            }
            foreach (int x in result[p])
            {
                sums[p] += x;
            }
            joined.AddRange(result[p]);
        }
        return sums[0] == sums[1] && sums[1] == sums[2] && joined.SequenceEqual(nums);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<int>>? result = PartitionIntoThreeEqualSums.PartitionInThree(new int[] { 3, 5, 8, 0, 8 });
        Check(1, result != null && SameLists(result, Lists(new int[] { 3, 5 }, new int[] { 8, 0 }, new int[] { 8 })),
            "prompt example | Got: " + FmtNested(result));

        int[][] inputs =
        {
            new int[] { 1, 1, 1 }, new int[] { 1, 2, 3 }, new int[] { 2, 2, 2, 2 }, new int[] { }, new int[] { 9 },
            new int[] { 3, 3 },
            new int[] { 1, 2, 1, 2, 1, 2 }, new int[] { 6, 3, 4, 5 }, new int[] { 6, 3, 3, 6 },
            new int[] { 4, 4, 4 }, new int[] { 1, 1, 2, 0, 2 },
            new int[] { 0, 0, 0 }, new int[] { 0, 0, 0, 0, 0 }, new int[] { 0, 5, 0, 5, 0, 5, 0 },
            new int[] { 5, 5, 5, 5, 5, 5, 5, 5, 5 },
        };
        int[][]?[] expected =
        {
            P(new[] { 1 }, new[] { 1 }, new[] { 1 }), null, null, null, null, null,
            P(new[] { 1, 2 }, new[] { 1, 2 }, new[] { 1, 2 }), null, P(new[] { 6 }, new[] { 3, 3 }, new[] { 6 }),
            P(new[] { 4 }, new[] { 4 }, new[] { 4 }), P(new[] { 1, 1 }, new[] { 2, 0 }, new[] { 2 }),
            P(new[] { 0 }, new[] { 0 }, new[] { 0 }), P(new[] { 0 }, new[] { 0 }, new[] { 0, 0, 0 }),
            P(new[] { 0, 5, 0 }, new[] { 5, 0 }, new[] { 5, 0 }),
            P(new[] { 5, 5, 5 }, new[] { 5, 5, 5 }, new[] { 5, 5, 5 }),
        };
        int number = 1;
        for (int c = 0; c < inputs.Length; c++)
        {
            number++;
            int[] nums = inputs[c];
            List<List<int>>? got = PartitionIntoThreeEqualSums.PartitionInThree(nums);
            int[][]? expectedParts = expected[c];
            List<List<int>>? want = expectedParts == null ? null : Lists(expectedParts);
            bool same = want == null ? got == null : SameLists(want, got);
            bool ok = same && Valid(nums, got) && (got != null) == PartitionIntoThreeEqualSums.CanPartitionByBruteForce(nums);
            Check(number, ok, Fmt(nums) + " | Expected: " + FmtNested(want) + ", Got: " + FmtNested(got));
        }

        number++;
        List<string> errors = new List<string>();
        // Python also rejects floats / bools / strings; those cannot be expressed in an int[], so only negatives remain.
        int[][] badInputs =
        {
            new int[] { 1, -1, 2 }, new int[] { -5, 1, 1 }, new int[] { 1, 1, -1 }, new int[] { 0, 0, int.MinValue },
        };
        foreach (int[] bad in badInputs)
        {
            try
            {
                PartitionIntoThreeEqualSums.PartitionInThree(bad);
                errors.Add(Fmt(bad));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0, "negative values raise IllegalArgumentException | Accepted: " + Fmt(errors));

        number++;
        JavaRandom rng = new JavaRandom(198);
        List<string> badLists = new List<string>();
        int found = 0;
        for (int round = 0; round < 3000; round++)
        {
            int[] nums = new int[rng.NextInt(12)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(5);
            }
            List<List<int>>? got = PartitionIntoThreeEqualSums.PartitionInThree(nums);
            if (got != null)
            {
                found++;
            }
            if (!Valid(nums, got) || (got != null) != PartitionIntoThreeEqualSums.CanPartitionByBruteForce(nums))
            {
                badLists.Add(Fmt(nums));
            }
        }
        Check(number, badLists.Count == 0 && found > 100, "3000 seeded random lists with zeros (" + found
            + " partitionable): possible/impossible matches brute force over all cut pairs and each answer is "
            + "three non-empty contiguous equal-sum parts | Bad: " + Fmt(badLists.Take(2)));

        number++;
        int[] big = new int[300_000];
        for (int i = 0; i < big.Length; i += 2)
        {
            big[i] = 1;
            big[i + 1] = 2;
        }
        List<List<int>>? bigResult = PartitionIntoThreeEqualSums.PartitionInThree(big);
        Check(number, bigResult != null && bigResult[0].Count == 100_000 && bigResult[1].Count == 100_000
            && bigResult[2].Count == 100_000, "300000 numbers in one pass");

        return failures > 0 ? 1 : 0;
    }
}
