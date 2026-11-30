/*
 * This problem was asked by Walmart Labs.
 *
 * There are M people sitting in a row of N seats, where M < N. Your task is
 * to redistribute people such that there are no gaps between any of them,
 * while keeping overall movement to a minimum.
 *
 * For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
 * 1], where 0 represents an empty seat and 1 represents a person. In this
 * case, one solution would be to place the person on the right in the fourth
 * seat. We can consider the cost of a solution to be the sum of the absolute
 * distance each person must move, so that the cost here would be five.
 *
 * Given an input such as the one above, return the lowest possible cost of
 * moving people to remove all gaps.
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_array_CompactSeatsMinCost;

public static class CompactSeatsMinCost
{
    /// <summary>
    /// Returns the lowest total distance people must move so that nobody has a gap between them.
    ///
    /// The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
    /// other never helps (swapping two people who cross can only shorten the total distance), so the i-th
    /// person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
    /// q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
    /// classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
    /// which keeps the block inside the row.
    ///
    /// seats holds 0s and 1s (ArgumentException otherwise). With nobody seated the cost is 0.
    /// The cost is returned as a long.
    ///
    /// Time Complexity: O(N)
    /// Space Complexity: O(M)
    /// </summary>
    public static long MinMoveCost(int[] seats)
    {
        int[] shifted = ShiftedPositions(seats);
        if (shifted.Length == 0)
        {
            return 0;
        }
        int median = shifted[shifted.Length / 2];                    // the q_i are already sorted
        long cost = 0;
        foreach (int q in shifted)
        {
            cost += Math.Abs((long)q - median);
        }
        return cost;
    }

    /// <summary>
    /// One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
    /// </summary>
    public static int[] CompactedArrangement(int[] seats)
    {
        int[] shifted = ShiftedPositions(seats);
        if (shifted.Length == 0)
        {
            return (int[])seats.Clone();
        }
        int start = shifted[shifted.Length / 2];
        int[] arrangement = new int[seats.Length];
        for (int index = 0; index < shifted.Length; index++)
        {
            arrangement[start + index] = 1;
        }
        return arrangement;
    }

    /// <summary>The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row.</summary>
    private static int[] ShiftedPositions(int[] seats)
    {
        int people = 0;
        foreach (int seat in seats)
        {
            if (seat != 0 && seat != 1)
            {
                throw new ArgumentException("seats must be 0 or 1");
            }
            people += seat;
        }
        int[] shifted = new int[people];
        int index = 0;
        for (int position = 0; position < seats.Length; position++)
        {
            if (seats[position] == 1)
            {
                shifted[index] = position - index;
                index++;
            }
        }
        return shifted;
    }

    /// <summary>
    /// Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
    /// block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
    /// </summary>
    public static long MinMoveCostByAssignment(int[] seats)
    {
        int m = 0;
        foreach (int seat in seats)
        {
            m += seat;
        }
        int n = seats.Length;
        if (m == 0)
        {
            return 0;
        }
        int[] people = new int[m];
        int index = 0;
        for (int i = 0; i < n; i++)
        {
            if (seats[i] == 1)
            {
                people[index++] = i;
            }
        }
        long best = long.MaxValue;
        for (int start = 0; start <= n - m; start++)
        {
            best = Math.Min(best, CheapestAssignment(people, start, 0, new bool[m]));
        }
        return best;
    }

    /// <summary>Cheapest way to send people[index..] to the still-unused slots of the block that starts at start.</summary>
    private static long CheapestAssignment(int[] people, int start, int index, bool[] used)
    {
        if (index == people.Length)
        {
            return 0;
        }
        long best = long.MaxValue;
        for (int slot = 0; slot < people.Length; slot++)
        {
            if (!used[slot])
            {
                used[slot] = true;
                long rest = CheapestAssignment(people, start, index + 1, used);
                used[slot] = false;
                best = Math.Min(best, Math.Abs(people[index] - (start + slot)) + rest);
            }
        }
        return best;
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

    private static int[] Occupied(int[] row)
    {
        return Enumerable.Range(0, row.Length).Where(i => row[i] == 1).ToArray();
    }

    private static bool GapFree(int[] spots)
    {
        return spots.Length == 0 || spots[spots.Length - 1] - spots[0] == spots.Length - 1;
    }

    private static long TotalMovement(int[] people, int[] spots)
    {
        long moved = 0;
        for (int i = 0; i < Math.Min(people.Length, spots.Length); i++)
        {
            moved += Math.Abs(people[i] - spots[i]);
        }
        return moved;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] seats = { 0, 1, 1, 0, 1, 0, 0, 0, 1 };
        long result = CompactSeatsMinCost.MinMoveCost(seats);
        Check(1, result == 5, $"prompt example | Expected: 5, Got: {result}");

        int[] arrangement = CompactSeatsMinCost.CompactedArrangement(seats);
        int[] positions = Occupied(arrangement);
        long moved = TotalMovement(Occupied(seats), positions);
        Check(2, GapFree(positions) && positions.Length == 4 && moved == 5,
                $"the arrangement returned is gap-free, has everyone, and costs 5 | Got: {Fmt.Arr(arrangement)}");

        int[][] rows =
        {
            new int[0], new int[] { 0, 0, 0 }, new int[] { 1, 0, 0 }, new int[] { 1, 1, 1, 0 },                  // already together
            new int[] { 0, 1, 1, 0 }, new int[] { 1, 0, 1 }, new int[] { 1, 0, 0, 1 }, new int[] { 1, 0, 0, 0, 0, 1 },
            new int[] { 1, 0, 1, 0, 1, 0, 1 }, new int[] { 1, 0, 0, 1, 0, 0, 1 }
        };
        long[] expectedCosts = { 0, 0, 0, 0, 0, 1, 2, 4, 4, 4 };
        int testNumber = 2;
        for (int i = 0; i < rows.Length; i++)
        {
            testNumber++;
            long got = CompactSeatsMinCost.MinMoveCost(rows[i]);
            long oracle = CompactSeatsMinCost.MinMoveCostByAssignment(rows[i]);
            Check(testNumber, got == expectedCosts[i] && expectedCosts[i] == oracle, $"seats={Fmt.Arr(rows[i])}"
                    + $" | Expected: {expectedCosts[i]}, Got: {got}, exhaustive: {oracle}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(124);
        int bad = 0;
        string firstBad = "[]";
        for (int round = 0; round < 800; round++)
        {
            int[] row = new int[rng.NextInt(10)];
            for (int i = 0; i < row.Length; i++)
            {
                row[i] = rng.NextInt(2);
            }
            long cost = CompactSeatsMinCost.MinMoveCost(row);
            int[] people = Occupied(row);
            int[] spots = Occupied(CompactSeatsMinCost.CompactedArrangement(row));
            if (cost != CompactSeatsMinCost.MinMoveCostByAssignment(row) || spots.Length != people.Length || !GapFree(spots)
                    || TotalMovement(people, spots) != cost)
            {
                if (bad == 0)
                {
                    firstBad = Fmt.Arr(row);
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0, "800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: "
                + (bad == 0 ? "[]" : firstBad));

        testNumber++;
        try
        {
            CompactSeatsMinCost.MinMoveCost(new int[] { 1, 2, 0 });
            Check(testNumber, false, "seat value 2 | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(testNumber, true, "values other than 0 and 1 raise ArgumentException");
        }

        testNumber++;
        int[] big = new int[100_000];
        for (int i = 0; i < big.Length; i += 2)
        {
            big[i] = 1;
        }
        long expectedBig = 0;                                              // the q_i are 0, 1, 2, ..., 49999 here
        for (int q = 0; q < 50_000; q++)
        {
            expectedBig += Math.Abs(q - 25_000);
        }
        long bigCost = CompactSeatsMinCost.MinMoveCost(big);
        Check(testNumber, bigCost == expectedBig, $"100000 seats are handled in linear time (cost {bigCost})");

        return failures > 0 ? 1 : 0;
    }
}
