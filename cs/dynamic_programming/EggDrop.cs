/*
 * This problem was asked by Goldman Sachs.
 *
 * You are given N identical eggs and access to a building with k floors.
 * Your task is to find the lowest floor that will cause an egg to break, if
 * dropped from that floor. Once an egg breaks, it cannot be dropped again.
 * If an egg breaks when dropped from the xth floor, you can assume it will
 * also break when dropped from any floor greater than x.
 *
 * Write an algorithm that finds the minimum number of trial drops it will
 * take, in the worst case, to identify this floor.
 *
 * For example, if N = 1 and k = 5, we will need to try dropping the egg at
 * every floor, beginning with the first, until we reach the fifth floor, so
 * our solution will be 5.
 */

#nullable enable

using System;
using System.Globalization;
using System.Text;

namespace Dcp_dynamic_programming_EggDrop;

public static class EggDrop
{
    /// <summary>
    /// Turn the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be that
    /// number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
    /// drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
    /// from is settled by this very drop:
    ///
    /// f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
    ///
    /// The answer is the smallest m with f(m, eggs) &gt;= floors. The count grows quickly, so m stays small: at most
    /// <c>floors</c>, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
    /// increasing m. (Having more eggs than floors never helps, so the row length is capped at <c>floors</c>;
    /// this only avoids allocating a huge array for absurd egg counts.)
    ///
    /// Returns 0 for 0 floors. Throws <see cref="ArgumentException"/> if eggs &lt; 1 or floors &lt; 0.
    ///
    /// Time Complexity: O(eggs * m) where m is the answer (m &lt;= floors)
    /// Space Complexity: O(eggs)
    /// </summary>
    public static int MinTrials(int eggs, int floors)
    {
        if (eggs < 1 || floors < 0)
        {
            throw new ArgumentException("need at least one egg and a non-negative number of floors");
        }

        int usable = Math.Max(1, Math.Min(eggs, floors));
        long[] covered = new long[usable + 1];  // covered[e] = floors resolvable with the current m drops and e eggs
        int drops = 0;
        while (covered[usable] < floors)
        {
            drops++;
            for (int e = usable; e > 0; e--)
            {
                covered[e] = covered[e - 1] + covered[e] + 1;
            }
        }
        return drops;
    }

    /// <summary>
    /// Independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop from and taking the
    /// worse of (egg breaks, egg survives).
    /// </summary>
    public static int MinTrialsClassic(int eggs, int floors)
    {
        int[][] table = new int[eggs + 1][];
        for (int row = 0; row <= eggs; row++)
        {
            table[row] = new int[floors + 1];
        }
        for (int f = 1; f <= floors; f++)
        {
            table[1][f] = f;
        }
        for (int e = 2; e <= eggs; e++)
        {
            for (int f = 1; f <= floors; f++)
            {
                int best = int.MaxValue;
                for (int x = 1; x <= f; x++)
                {
                    best = Math.Min(best, Math.Max(table[e - 1][x - 1], table[e][f - x]));
                }
                table[e][f] = 1 + best;
            }
        }
        return eggs >= 1 ? table[eggs][floors] : 0;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] cases =
        {
            new int[] { 1, 5, 5 },          // prompt example: linear search
            new int[] { 1, 1, 1 },
            new int[] { 1, 100, 100 },
            new int[] { 2, 36, 8 },         // 1 + 2 + ... + 8 = 36
            new int[] { 2, 100, 14 },       // the well-known answer
            new int[] { 3, 14, 4 },
            new int[] { 2, 1, 1 },
            new int[] { 5, 0, 0 },
            new int[] { 10, 100, 7 },       // enough eggs for plain binary search: ceil(log2(101)) = 7
            new int[] { 100, 1000, 10 },    // still binary search: ceil(log2(1001)) = 10
        };

        int number = 0;
        foreach (int[] c in cases)
        {
            number++;
            int caseResult = EggDrop.MinTrials(c[0], c[1]);
            Check(number, caseResult == c[2], $"eggs={c[0]}, floors={c[1]} | Expected: {c[2]}, Got: {caseResult}");
        }

        number++;
        StringBuilder bad = new StringBuilder();
        for (int e = 1; e <= 5; e++)
        {
            for (int f = 0; f <= 30; f++)
            {
                if (EggDrop.MinTrials(e, f) != EggDrop.MinTrialsClassic(e, f))
                {
                    bad.Append('(').Append(e).Append(", ").Append(f).Append(") ");
                }
            }
        }
        Check(number, bad.Length == 0, $"eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: {bad}");

        number++;
        long billionDrops = EggDrop.MinTrials(2, 1_000_000_000);
        bool billionOk = billionDrops * (billionDrops + 1) / 2 >= 1_000_000_000L
            && 1_000_000_000L > (billionDrops - 1) * billionDrops / 2;
        Check(number, billionOk, $"two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: {billionDrops}");

        int[][] invalid = { new int[] { 0, 5 }, new int[] { 2, -1 } };
        foreach (int[] bc in invalid)
        {
            number++;
            try
            {
                EggDrop.MinTrials(bc[0], bc[1]);
                Check(number, false, $"eggs={bc[0]}, floors={bc[1]} | Expected: ArgumentException");
            }
            catch (ArgumentException)
            {
                Check(number, true, $"eggs={bc[0]}, floors={bc[1]} raises ArgumentException");
            }
        }

        return failures > 0 ? 1 : 0;
    }
}
