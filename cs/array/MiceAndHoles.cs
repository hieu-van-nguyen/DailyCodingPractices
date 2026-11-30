/*
 * This problem was asked by Amazon.
 *
 * Consider the following scenario: there are N mice and N holes placed at
 * integer points along a line. Given this, find a method that maps mice to
 * holes such that the largest number of steps any mouse takes is minimized.
 *
 * Each move consists of moving one mouse one unit to the left or right, and
 * only one mouse can fit inside each hole.
 *
 * For example, suppose the mice are positioned at [1, 4, 9, 15], and the
 * holes are located at [10, -5, 0, 16]. In this case, the best pairing would
 * require us to send the mouse at 1 to the hole at -5, so our function should
 * return 6
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_MiceAndHoles;

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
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

public static class MiceAndHoles
{
    /// <summary>
    /// Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
    /// Crossing pairs never help: if mouse a &lt; b were sent to holes y &gt; x (crossed), swapping to a-&gt;x and
    /// b-&gt;y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
    /// crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
    ///
    /// The arrays must have equal lengths (ArgumentException otherwise). With no mice the answer
    /// is 0. The inputs are not modified. Distances are returned as long so extreme int positions cannot
    /// overflow.
    ///
    /// Time Complexity: O(N log N)
    /// Space Complexity: O(N) for the sorted copies
    /// </summary>
    public static long MinLargestMove(int[] mice, int[] holes)
    {
        int[][] sorted = SortedPairs(mice, holes);
        long largest = 0;
        for (int i = 0; i < mice.Length; i++)
        {
            largest = Math.Max(largest, Math.Abs((long)sorted[0][i] - sorted[1][i]));
        }
        return largest;
    }

    private static int[][] SortedPairs(int[] mice, int[] holes)
    {
        if (mice.Length != holes.Length)
        {
            throw new ArgumentException("there must be as many holes as mice");
        }
        int[] sortedMice = (int[])mice.Clone();
        int[] sortedHoles = (int[])holes.Clone();
        Array.Sort(sortedMice);
        Array.Sort(sortedHoles);
        return new int[][] { sortedMice, sortedHoles };
    }

    /// <summary>
    /// The optimal pairing itself: an array of {mouse position, hole position} pairs, ordered left to
    /// right.
    /// </summary>
    public static int[][] AssignHoles(int[] mice, int[] holes)
    {
        int[][] sorted = SortedPairs(mice, holes);
        int[][] pairs = new int[mice.Length][];
        for (int i = 0; i < mice.Length; i++)
        {
            pairs[i] = new int[] { sorted[0][i], sorted[1][i] };
        }
        return pairs;
    }

    /// <summary>Independent oracle: try every one-to-one assignment of mice to holes.</summary>
    public static long MinLargestMoveByPermutations(int[] mice, int[] holes)
    {
        if (mice.Length != holes.Length)
        {
            throw new ArgumentException("there must be as many holes as mice");
        }
        if (mice.Length == 0)
        {
            return 0;
        }
        return TryAssignments(mice, holes, new bool[holes.Length], 0, 0);
    }

    private static long TryAssignments(int[] mice, int[] holes, bool[] taken, int mouse, long largestSoFar)
    {
        if (mouse == mice.Length)
        {
            return largestSoFar;
        }
        long best = long.MaxValue;
        for (int h = 0; h < holes.Length; h++)
        {
            if (taken[h])
            {
                continue;
            }
            taken[h] = true;
            long distance = Math.Abs((long)mice[mouse] - holes[h]);
            best = Math.Min(best, TryAssignments(mice, holes, taken, mouse + 1, Math.Max(largestSoFar, distance)));
            taken[h] = false;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string DeepFmt(int[][] pairs)
    {
        return "[" + string.Join(", ", pairs.Select(p => Fmt(p))) + "]";
    }

    private static bool DeepEquals(int[][] a, int[][] b)
    {
        if (a.Length != b.Length)
        {
            return false;
        }
        for (int i = 0; i < a.Length; i++)
        {
            if (!a[i].SequenceEqual(b[i]))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long result = MiceAndHoles.MinLargestMove(new int[] { 1, 4, 9, 15 }, new int[] { 10, -5, 0, 16 });
        Check(1, result == 6, $"prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: {result}");

        int[][] pairs = MiceAndHoles.AssignHoles(new int[] { 1, 4, 9, 15 }, new int[] { 10, -5, 0, 16 });
        Check(2, DeepEquals(pairs, new int[][]
            {
                new int[] { 1, -5 }, new int[] { 4, 0 }, new int[] { 9, 10 }, new int[] { 15, 16 },
            }),
            $"the pairing is sorted against sorted | Got: {DeepFmt(pairs)}");

        int[][][] layouts =
        {
            new int[][] { new int[0], new int[0] },
            new int[][] { new int[] { 5 }, new int[] { 5 } },
            new int[][] { new int[] { 5 }, new int[] { -3 } },
            new int[][] { new int[] { 1, 2 }, new int[] { 2, 1 } },
            new int[][] { new int[] { 0, 10 }, new int[] { 4, 6 } },
            new int[][] { new int[] { -3, -1, 7 }, new int[] { 8, -2, 0 } },
            new int[][] { new int[] { 3, 3, 3 }, new int[] { 1, 5, 3 } },
        };
        long[] expected = { 0, 0, 8, 0, 4, 1, 2 };
        int testNumber = 2;
        for (int i = 0; i < layouts.Length; i++)
        {
            testNumber++;
            int[] layoutMice = layouts[i][0];
            int[] layoutHoles = layouts[i][1];
            long got = MiceAndHoles.MinLargestMove(layoutMice, layoutHoles);
            long oracle = MiceAndHoles.MinLargestMoveByPermutations(layoutMice, layoutHoles);
            Check(testNumber, got == expected[i] && expected[i] == oracle,
                $"mice={Fmt(layoutMice)}, holes={Fmt(layoutHoles)} | Expected: "
                    + $"{expected[i]}, Got: {got}, all assignments: {oracle}");
        }

        testNumber++;
        try
        {
            MiceAndHoles.MinLargestMove(new int[] { 1, 2 }, new int[] { 1 });
            Check(testNumber, false, "different counts | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(testNumber, true, "different numbers of mice and holes raise IllegalArgumentException");
        }

        testNumber++;
        int[] mice = { 9, 1, 15, 4 };
        int[] holes = { 10, -5, 0, 16 };
        MiceAndHoles.MinLargestMove(mice, holes);
        Check(testNumber, mice.SequenceEqual(new int[] { 9, 1, 15, 4 }) && holes.SequenceEqual(new int[] { 10, -5, 0, 16 }),
            "the inputs are not reordered");

        testNumber++;
        JavaRandom rng = new JavaRandom(135);
        List<string> bad = new List<string>();
        for (int round = 0; round < 1500; round++)
        {
            int n = rng.NextInt(8);
            int[] randomMice = new int[n];
            int[] randomHoles = new int[n];
            for (int i = 0; i < n; i++)
            {
                randomMice[i] = rng.NextInt(41) - 20;
            }
            for (int i = 0; i < n; i++)
            {
                randomHoles[i] = rng.NextInt(41) - 20;
            }
            if (MiceAndHoles.MinLargestMove(randomMice, randomHoles) != MiceAndHoles.MinLargestMoveByPermutations(randomMice, randomHoles))
            {
                bad.Add(Fmt(randomMice) + " / " + Fmt(randomHoles));
            }
        }
        Check(testNumber, bad.Count == 0,
            "1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: "
                + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
