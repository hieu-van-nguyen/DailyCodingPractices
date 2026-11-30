/*
 * This problem was asked by Spotify.
 *
 * You are the technical director of WSPT radio, serving listeners nationwide.
 * For simplicity's sake we can consider each listener to live along a
 * horizontal line stretching from 0 (west) to 1000 (east).
 *
 * Given a list of N listeners, and a list of M radio towers, each placed at
 * various locations along this line, determine what the minimum broadcast
 * range would have to be in order for each listener's home to be covered.
 *
 * For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
 * this case the minimum range would be 5, since that would be required for
 * the tower at position 15 to reach the listener at position 20
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_binary_search_MinimumBroadcastRange;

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
        return (int)(seed >>> (48 - bits));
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

public static class MinimumBroadcastRange
{
    /// <summary>Java's Math.abs for long (long.MinValue stays long.MinValue instead of throwing).</summary>
    private static long Abs(long value)
    {
        return value < 0 ? unchecked(-value) : value;
    }

    /// <summary>
    /// Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
    /// The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
    /// listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
    /// them (the nearest tower must be one of those two).
    ///
    /// No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
    /// ArgumentException. The inputs are not modified. Positions may be integers (this overload)
    /// or doubles (see the double[] overload of MinimumRange); the 0..1000 limit in the prompt is not
    /// enforced.
    ///
    /// Time Complexity: O((N + M) log M)
    /// Space Complexity: O(M)
    /// </summary>
    public static long MinimumRange(long[] listeners, long[] towers)
    {
        if (listeners.Length == 0)
        {
            return 0;
        }
        if (towers.Length == 0)
        {
            throw new ArgumentException("there are no towers to cover the listeners");
        }
        long[] ordered = (long[])towers.Clone();
        Array.Sort(ordered);
        long farthest = 0;
        foreach (long listener in listeners)
        {
            int index = BisectLeft(ordered, listener);
            long nearest = long.MaxValue;
            for (int j = index - 1; j <= index; j++)
            {
                if (0 <= j && j < ordered.Length)
                {
                    nearest = Math.Min(nearest, Abs(listener - ordered[j]));
                }
            }
            farthest = Math.Max(farthest, nearest);
        }
        return farthest;
    }

    /// <summary>Same algorithm for floating-point positions.</summary>
    public static double MinimumRange(double[] listeners, double[] towers)
    {
        if (listeners.Length == 0)
        {
            return 0;
        }
        if (towers.Length == 0)
        {
            throw new ArgumentException("there are no towers to cover the listeners");
        }
        double[] ordered = (double[])towers.Clone();
        Array.Sort(ordered);
        double farthest = 0;
        foreach (double listener in listeners)
        {
            int low = 0;
            int high = ordered.Length;
            while (low < high)
            {
                int mid = low + (high - low) / 2;
                if (ordered[mid] < listener)
                {
                    low = mid + 1;
                }
                else
                {
                    high = mid;
                }
            }
            double nearest = double.PositiveInfinity;
            for (int j = low - 1; j <= low; j++)
            {
                if (0 <= j && j < ordered.Length)
                {
                    nearest = Math.Min(nearest, Math.Abs(listener - ordered[j]));
                }
            }
            farthest = Math.Max(farthest, nearest);
        }
        return farthest;
    }

    /// <summary>Index of the first element of the sorted array that is not less than value (the array length if none).</summary>
    internal static int BisectLeft(long[] ordered, long value)
    {
        int low = 0;
        int high = ordered.Length;
        while (low < high)
        {
            int mid = low + (high - low) / 2;
            if (ordered[mid] < value)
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
    /// Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
    /// small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
    /// only; the towers must not be empty unless there are no listeners.)
    /// </summary>
    public static long MinimumRangeBySearchOnAnswer(long[] listeners, long[] towers)
    {
        if (listeners.Length == 0)
        {
            return 0;
        }
        long maxPosition = long.MinValue;
        long minPosition = long.MaxValue;
        foreach (long v in listeners)
        {
            maxPosition = Math.Max(maxPosition, v);
            minPosition = Math.Min(minPosition, v);
        }
        foreach (long v in towers)
        {
            maxPosition = Math.Max(maxPosition, v);
            minPosition = Math.Min(minPosition, v);
        }
        long low = 0;
        long high = maxPosition - minPosition;
        while (low < high)
        {
            long mid = low + (high - low) / 2;
            if (Covered(listeners, towers, mid))
            {
                high = mid;
            }
            else
            {
                low = mid + 1;
            }
        }
        return low;
    }

    private static bool Covered(long[] listeners, long[] towers, long radius)
    {
        foreach (long listener in listeners)
        {
            bool any = false;
            foreach (long tower in towers)
            {
                if (Abs(listener - tower) <= radius)
                {
                    any = true;
                    break;
                }
            }
            if (!any)
            {
                return false;
            }
        }
        return true;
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

    /// <summary>Arrays.toString(long[]).</summary>
    private static string Fmt(long[] xs)
    {
        List<string> parts = new List<string>();
        foreach (long x in xs)
        {
            parts.Add(x.ToString(CultureInfo.InvariantCulture));
        }
        return "[" + string.Join(", ", parts) + "]";
    }

    /// <summary>Java's Double.toString for the values used here (integral values print as 1.0).</summary>
    private static string JavaDouble(double d)
    {
        if (d == Math.Floor(d) && Math.Abs(d) < 1e7)
        {
            return d.ToString("0.0", CultureInfo.InvariantCulture);
        }
        return d.ToString("R", CultureInfo.InvariantCulture);
    }

    /// <summary>Arrays.toString(double[]).</summary>
    private static string Fmt(double[] xs)
    {
        List<string> parts = new List<string>();
        foreach (double x in xs)
        {
            parts.Add(JavaDouble(x));
        }
        return "[" + string.Join(", ", parts) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long result = MinimumBroadcastRange.MinimumRange(new long[] { 1, 5, 11, 20 }, new long[] { 4, 8, 15 });
        Check(1, result == 5, "prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: " + result);

        long[][][] inputs =
        {
            new long[][] { new long[] { }, new long[] { 4 } },
            new long[][] { new long[] { 7 }, new long[] { 7 } },
            new long[][] { new long[] { 7 }, new long[] { 3, 100 } },
            new long[][] { new long[] { 0, 1000 }, new long[] { 500 } },
            new long[][] { new long[] { 10 }, new long[] { 4, 12 } },
            new long[][] { new long[] { 1, 2, 3 }, new long[] { 2 } },
            new long[][] { new long[] { 5, 5, 5 }, new long[] { 1, 9 } },
            new long[][] { new long[] { 0, 10, 20, 30 }, new long[] { 0, 10, 20, 30 } },
        };
        long[] expecteds = { 0, 0, 4, 500, 2, 1, 4, 0 };
        int testNumber = 1;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            long r = MinimumBroadcastRange.MinimumRange(inputs[i][0], inputs[i][1]);
            Check(testNumber, r == expecteds[i], "listeners=" + Fmt(inputs[i][0]) + ", towers="
                    + Fmt(inputs[i][1]) + " | Expected: " + expecteds[i] + ", Got: " + r);
        }

        testNumber++;
        double[] floatListeners = { 2.5 };
        double[] floatTowers = { 1, 4 };
        double floatResult = MinimumBroadcastRange.MinimumRange(floatListeners, floatTowers);
        Check(testNumber, floatResult == 1.5, "listeners=" + Fmt(floatListeners) + ", towers="
                + Fmt(floatTowers) + " (floating-point positions) | Expected: 1.5, Got: " + JavaDouble(floatResult));

        testNumber++;
        bool threw;
        try
        {
            MinimumBroadcastRange.MinimumRange(new long[] { 1, 2 }, new long[] { });
            threw = false;
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(testNumber, threw, "listeners but no towers throws ArgumentException");

        testNumber++;
        long[] listeners = { 11, 1, 20, 5 };
        long[] towers = { 15, 4, 8 };
        MinimumBroadcastRange.MinimumRange(listeners, towers);
        Check(testNumber, listeners.SequenceEqual(new long[] { 11, 1, 20, 5 }) && towers.SequenceEqual(new long[] { 15, 4, 8 }),
                "the input arrays are not reordered");

        testNumber++;
        JavaRandom rng = new JavaRandom(127);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            long[] ls = new long[rng.NextInt(13)];
            for (int i = 0; i < ls.Length; i++)
            {
                ls[i] = rng.NextInt(1001);
            }
            long[] ts = new long[1 + rng.NextInt(6)];
            for (int i = 0; i < ts.Length; i++)
            {
                ts[i] = rng.NextInt(1001);
            }
            long brute = 0;
            foreach (long l in ls)
            {
                long nearest = long.MaxValue;
                foreach (long t in ts)
                {
                    nearest = Math.Min(nearest, Math.Abs(l - t));
                }
                brute = Math.Max(brute, nearest);
            }
            long r = MinimumBroadcastRange.MinimumRange(ls, ts);
            if (r != brute || r != MinimumBroadcastRange.MinimumRangeBySearchOnAnswer(ls, ts))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0, "1000 seeded random layouts match both the brute-force nearest tower and a "
                + "binary search on the range | Bad: " + bad);

        testNumber++;
        long[] bigListeners = new long[100_000];
        for (int i = 0; i < bigListeners.Length; i++)
        {
            bigListeners[i] = rng.NextInt(1_000_000_001);
        }
        long[] bigTowers = new long[50_000];
        for (int i = 0; i < bigTowers.Length; i++)
        {
            bigTowers[i] = rng.NextInt(1_000_000_001);
        }
        long bigResult = MinimumBroadcastRange.MinimumRange(bigListeners, bigTowers);
        // Every listener must be covered by the returned range, and some listener must need exactly it.
        long[] sortedTowers = (long[])bigTowers.Clone();
        Array.Sort(sortedTowers);
        long maxDistance = 0;
        int needingExactly = 0;
        long[] distances = new long[bigListeners.Length];
        for (int i = 0; i < bigListeners.Length; i++)
        {
            int at = MinimumBroadcastRange.BisectLeft(sortedTowers, bigListeners[i]);
            long below = Math.Abs(bigListeners[i] - sortedTowers[Math.Max(0, at - 1)]);
            long above = Math.Abs(bigListeners[i] - sortedTowers[Math.Min(sortedTowers.Length - 1, at)]);
            distances[i] = Math.Min(below, above);
            maxDistance = Math.Max(maxDistance, distances[i]);
        }
        foreach (long d in distances)
        {
            if (d == bigResult)
            {
                needingExactly++;
            }
        }
        Check(testNumber, bigResult == maxDistance && needingExactly >= 1,
                "100000 listeners and 50000 towers (range " + bigResult + ")");

        return failures > 0 ? 1 : 0;
    }
}
