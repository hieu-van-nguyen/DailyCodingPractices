/*
 * This problem was asked by Sumo Logic.
 *
 * Given an unsorted array, in which all elements are distinct, find a "peak"
 * element in O(log N) time.
 *
 * An element is considered a peak if it is greater than both its left and
 * right neighbors. It is guaranteed that the first and last elements are
 * lower than all others
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_FindPeakElement;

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

public static class FindPeakElement
{
    /// <summary>
    /// Binary search on the slope. Look at the middle element:
    ///  - if it is greater than both neighbours, it is a peak;
    ///  - if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
    ///    lower than everything else, it must come back down somewhere to the right, so a peak exists in the right
    ///    half;
    ///  - otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
    ///    element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
    ///    half.
    /// Each step discards half of the candidates. The first and last elements are never candidates (they cannot
    /// exceed a neighbour they lack).
    ///
    /// Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
    /// (ArgumentException otherwise). If the promised guarantees do not hold and the search runs
    /// out of candidates, ArgumentException is thrown.
    ///
    /// Time Complexity: O(log N)
    /// Space Complexity: O(1)
    /// </summary>
    public static int FindPeakIndex(int[] values)
    {
        return FindPeakIndex(values.Length, i => values[i]);
    }

    /// <summary>
    /// Same search over a read-only view: at returns the element at an index in [0, length). It lets the
    /// tests count how many elements are read.
    /// </summary>
    public static int FindPeakIndex(int length, Func<int, int> at)
    {
        if (length < 3)
        {
            throw new ArgumentException("need at least three elements");
        }
        int low = 1;
        int high = length - 2;
        while (low <= high)
        {
            int mid = low + (high - low) / 2;
            int left = at(mid - 1);
            int middle = at(mid);
            int right = at(mid + 1);
            if (left < middle && middle > right)
            {
                return mid;
            }
            if (middle < right)
            {
                low = mid + 1;
            }
            else
            {
                high = mid - 1;
            }
        }
        throw new ArgumentException("no peak found: the array breaks the stated guarantees");
    }

    /// <summary>The peak element itself rather than its index.</summary>
    public static int FindPeak(int[] values)
    {
        return values[FindPeakIndex(values)];
    }

    /// <summary>Independent oracle: every index that beats both neighbours, by a plain scan.</summary>
    public static List<int> AllPeakIndices(int[] values)
    {
        List<int> peaks = new List<int>();
        for (int i = 1; i < values.Length - 1; i++)
        {
            if (values[i - 1] < values[i] && values[i] > values[i + 1])
            {
                peaks.Add(i);
            }
        }
        return peaks;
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

    private static bool ThrowsIllegalArgument(int[] values)
    {
        try
        {
            FindPeakElement.FindPeakIndex(values);
            return false;
        }
        catch (ArgumentException)
        {
            return true;
        }
    }

    private static int permutationBad = 0;
    private static int permutationChecked = 0;

    /// <summary>Fills middle[position..] with every ordering of the unused values from [2, n), testing each full array.</summary>
    private static void Permute(int[] values, bool[] used, int position, int n, int end0, int end1)
    {
        if (position == n - 1)
        {
            values[0] = end0;
            values[n - 1] = end1;
            permutationChecked++;
            if (!FindPeakElement.AllPeakIndices(values).Contains(FindPeakElement.FindPeakIndex(values)))
            {
                permutationBad++;
            }
            return;
        }
        for (int v = 2; v < n; v++)
        {
            if (!used[v])
            {
                used[v] = true;
                values[position] = v;
                Permute(values, used, position + 1, n, end0, end1);
                used[v] = false;
            }
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] values = { 1, 3, 5, 4, 2, 0 };
        int result = FindPeakElement.FindPeakIndex(values);
        Check(1, result == 2 && FindPeakElement.FindPeak(values) == 5,
            "a single mountain | Expected index 2 (value 5), Got: " + result);

        values = new[] { 0, 5, 2, 8, 3, 1 };
        result = FindPeakElement.FindPeakIndex(values);
        Check(2, result == 1 || result == 3, "two peaks: either is acceptable | Got index " + result + ", value "
            + values[result]);

        Check(3, FindPeakElement.FindPeakIndex(new[] { 0, 9, 1 }) == 1, "the smallest valid array");
        Check(4, FindPeakElement.FindPeak(new[] { 0, 1, 2, 3, 4, 5, 6, 2, 1 }) == 6, "strictly rising then falling");

        int accepted = 0;
        int[][] invalid = { new int[0], new[] { 1 }, new[] { 1, 2 }, new[] { 5, 4, 3, 2, 1 }, new[] { 1, 2, 3, 4, 5 } };
        foreach (int[] badInput in invalid)
        {
            if (!ThrowsIllegalArgument(badInput))
            {
                accepted++;
            }
        }
        Check(5, accepted == 0, "too short, or breaking the end-point guarantee (monotone), throws "
            + "IllegalArgumentException | Accepted: " + accepted);

        for (int n = 3; n < 8; n++)
        {
            Permute(new int[n], new bool[n], 1, n, 0, 1);
            Permute(new int[n], new bool[n], 1, n, 1, 0);
        }
        Check(6, permutationBad == 0, "every valid array of 3 to 7 elements (" + permutationChecked
            + " of them): the index returned really is a peak | Bad: " + permutationBad);

        JavaRandom rng = new JavaRandom(125);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            int roundN = 3 + rng.NextInt(58);
            HashSet<int> chosen = new HashSet<int>();
            int[] arr = new int[roundN];
            arr[0] = rng.NextInt(2);
            for (int i = 1; i < roundN - 1; i++)
            {
                int v;
                do
                {
                    v = 10 + rng.NextInt(5 * roundN);                       // distinct, values spread out
                } while (!chosen.Add(v));
                arr[i] = v;
            }
            arr[roundN - 1] = 1 - arr[0];
            if (!FindPeakElement.AllPeakIndices(arr).Contains(FindPeakElement.FindPeakIndex(arr)))
            {
                bad++;
            }
        }
        Check(7, bad == 0, "1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: " + bad);

        int bigN = 1_000_000;
        int[] big = new int[bigN];
        HashSet<int> bigChosen = new HashSet<int>();
        big[0] = 0;
        for (int i = 1; i < bigN - 1; i++)
        {
            int v;
            do
            {
                v = 2 + rng.NextInt(10 * bigN - 2);
            } while (!bigChosen.Add(v));
            big[i] = v;
        }
        big[bigN - 1] = 1;
        int[] reads = { 0 };
        int index = FindPeakElement.FindPeakIndex(bigN, pos =>
        {
            reads[0]++;
            return big[pos];
        });
        int limit = 3 * (int)Math.Ceiling(Math.Log(bigN) / Math.Log(2)) + 6;
        bool ok = FindPeakElement.AllPeakIndices(big).Contains(index) && reads[0] <= limit;
        Check(8, ok, "a random array of a million elements: only " + reads[0] + " reads (limit " + limit
            + ", a scan would need " + bigN + ")");

        return failures > 0 ? 1 : 0;
    }
}
