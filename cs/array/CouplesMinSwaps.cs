/*
 * This problem was asked by Spotify.
 *
 * There are N couples sitting in a row of length 2 * N. They are currently
 * ordered randomly, but would like to rearrange themselves so that each
 * couple's partners can sit side by side.
 *
 * What is the minimum number of swaps necessary for this to happen?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_CouplesMinSwaps;

public static class CouplesMinSwaps
{
    /// <summary>
    /// Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
    ///
    /// People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is person ^ 1.
    /// Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
    /// into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
    /// waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
    /// fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
    /// cycles.
    ///
    /// Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
    /// (ArgumentException otherwise). The input is not modified.
    ///
    /// Time Complexity: O(N)
    /// Space Complexity: O(N)
    /// </summary>
    public static int MinSwapsForCouples(int[] row)
    {
        int n = row.Length;
        if (n % 2 != 0 || !IsPermutation(row))
        {
            throw new ArgumentException("row must be a permutation of 0..2N-1");
        }

        int[] seats = (int[])row.Clone();
        int[] whereIs = new int[n];
        for (int seat = 0; seat < n; seat++)
        {
            whereIs[seats[seat]] = seat;
        }
        int swaps = 0;
        for (int i = 0; i < n; i += 2)
        {
            int partner = seats[i] ^ 1;
            if (seats[i + 1] != partner)
            {
                int j = whereIs[partner];
                int displaced = seats[i + 1];
                seats[i + 1] = partner;
                seats[j] = displaced;
                whereIs[partner] = i + 1;
                whereIs[displaced] = j;
                swaps++;
            }
        }
        return swaps;
    }

    private static bool IsPermutation(int[] row)
    {
        bool[] seen = new bool[row.Length];
        foreach (int person in row)
        {
            if (person < 0 || person >= row.Length || seen[person])
            {
                return false;
            }
            seen[person] = true;
        }
        return true;
    }

    /// <summary>
    /// Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
    /// Returns -1 if no arrangement is solved (cannot happen for a valid row).
    /// </summary>
    public static int MinSwapsBruteForce(int[] row)
    {
        int[] start = (int[])row.Clone();
        HashSet<string> seen = new HashSet<string>();
        seen.Add(Fmt.Arr(start));
        Queue<int[]> queue = new Queue<int[]>();
        Queue<int> depths = new Queue<int>();
        queue.Enqueue(start);
        depths.Enqueue(0);
        while (queue.Count > 0)
        {
            int[] state = queue.Dequeue();
            int steps = depths.Dequeue();
            if (Solved(state))
            {
                return steps;
            }
            for (int i = 0; i < state.Length; i++)
            {
                for (int j = i + 1; j < state.Length; j++)
                {
                    int[] swapped = (int[])state.Clone();
                    swapped[i] = state[j];
                    swapped[j] = state[i];
                    if (seen.Add(Fmt.Arr(swapped)))
                    {
                        queue.Enqueue(swapped);
                        depths.Enqueue(steps + 1);
                    }
                }
            }
        }
        return -1;
    }

    private static bool Solved(int[] state)
    {
        for (int i = 0; i < state.Length; i += 2)
        {
            if ((state[i] ^ 1) != state[i + 1])
            {
                return false;
            }
        }
        return true;
    }
}

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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

    public static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

public static class Fmt
{
    public static string Arr(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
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

    private static void Permutations(int[] items, int k, List<int[]> output)
    {
        if (k == items.Length)
        {
            output.Add((int[])items.Clone());
            return;
        }
        for (int i = k; i < items.Length; i++)
        {
            int tmp = items[k];
            items[k] = items[i];
            items[i] = tmp;
            Permutations(items, k + 1, output);
            tmp = items[k];
            items[k] = items[i];
            items[i] = tmp;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] rows =
        {
            new int[] { 0, 2, 1, 3 },
            new int[] { 3, 2, 0, 1 },                 // both couples already adjacent
            new int[0],
            new int[] { 1, 0 },
            new int[] { 0, 2, 4, 6, 7, 1, 3, 5 },     // a single cycle through all four couples: 4 - 1 swaps
            new int[] { 5, 4, 2, 6, 3, 1, 0, 7 },
            new int[] { 0, 4, 2, 6, 1, 5, 3, 7 },
            new int[] { 1, 3, 0, 2 },
        };
        int[] expected = { 1, 0, 0, 0, 3, 2, 2, 1 };

        int testNumber = 0;
        for (int i = 0; i < rows.Length; i++)
        {
            testNumber++;
            int[] snapshot = (int[])rows[i].Clone();
            int result = CouplesMinSwaps.MinSwapsForCouples(rows[i]);
            Check(testNumber, result == expected[i] && rows[i].SequenceEqual(snapshot), $"row={Fmt.Arr(rows[i])}"
                    + $" | Expected: {expected[i]}, Got: {result}");
        }

        testNumber++;
        int bad = 0;
        string firstBad = "[]";
        foreach (int people in new int[] { 2, 4, 6 })
        {
            int[] baseValue = new int[people];
            for (int i = 0; i < people; i++)
            {
                baseValue[i] = i;
            }
            List<int[]> all = new List<int[]>();
            Permutations(baseValue, 0, all);
            foreach (int[] arrangement in all)
            {
                if (CouplesMinSwaps.MinSwapsForCouples(arrangement) != CouplesMinSwaps.MinSwapsBruteForce(arrangement))
                {
                    if (bad == 0)
                    {
                        firstBad = Fmt.Arr(arrangement);
                    }
                    bad++;
                }
            }
        }
        Check(testNumber, bad == 0, "every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: " + firstBad);

        testNumber++;
        JavaRandom rng = new JavaRandom(58);
        bad = 0;
        firstBad = "[]";
        for (int round = 0; round < 60; round++)
        {
            List<int> shuffled = new List<int>();
            for (int i = 0; i < 8; i++)
            {
                shuffled.Add(i);
            }
            JavaRandom.Shuffle(shuffled, rng);
            int[] arrangement = shuffled.ToArray();
            if (CouplesMinSwaps.MinSwapsForCouples(arrangement) != CouplesMinSwaps.MinSwapsBruteForce(arrangement))
            {
                if (bad == 0)
                {
                    firstBad = Fmt.Arr(arrangement);
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0, "60 random arrangements of 4 couples match the breadth-first minimum | Bad: " + firstBad);

        int[][] badRows = { new int[] { 0, 1, 2 }, new int[] { 0, 0, 1, 1 } };
        foreach (int[] badRow in badRows)
        {
            testNumber++;
            try
            {
                CouplesMinSwaps.MinSwapsForCouples(badRow);
                Check(testNumber, false, Fmt.Arr(badRow) + " | Expected: ArgumentException");
            }
            catch (ArgumentException)
            {
                Check(testNumber, true, Fmt.Arr(badRow) + " raises ArgumentException");
            }
        }

        return failures > 0 ? 1 : 0;
    }
}
